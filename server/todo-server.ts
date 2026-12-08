import {
  defineAgentTool,
  type AgentToolContext,
  type AgentToolDefinition,
  type PluginSessionOpenRequest,
} from "@getpaseo/plugin/server";
import { z } from "zod";
import {
  MAX_LIST_BYTES,
  TODO_ROW_KIND,
  isOwnedTodoToolName,
  summarizeTodos,
  todoListSchema,
  validateTodoList,
  type TodoBoxData,
  type TodoItem,
} from "../shared/todo";
import { TODO_SYSTEM_PROMPT, TOOL_DESCRIPTION } from "./prompt";

interface AgentTodos {
  todos: TodoItem[];
  /** The timeline box of the current turn; null until the turn writes its first list. */
  rowId: string | null;
}

export function createTodoServer() {
  const agents = new Map<string, AgentTodos>();
  const attached = new Set<string>();
  let sequence = 0;

  /** Appending an existing id replaces that row, so one box follows the whole turn. */
  async function writeRow(
    paseo: AgentToolContext["paseo"],
    agentId: string,
    id: string,
    data: TodoBoxData,
  ) {
    await paseo.agents
      .ref(agentId)
      .timeline.append({ type: "plugin", id, kind: TODO_ROW_KIND, version: 2, data });
  }

  const newRowId = () => `todo-${Date.now().toString(36)}-${++sequence}`;

  const tool: AgentToolDefinition = defineAgentTool({
    name: "todo_write",
    title: "Todo list",
    description: TOOL_DESCRIPTION,
    input: z.object({ todos: todoListSchema }),
    async execute({ todos }, { agent, paseo }) {
      const validation = validateTodoList(todos);
      if (!validation.ok) return { isError: true, text: validation.reason };

      const bytes = Buffer.byteLength(JSON.stringify(todos), "utf8");
      if (bytes > MAX_LIST_BYTES) {
        return {
          isError: true,
          text: `The todo list is too large (${bytes} bytes, limit ${MAX_LIST_BYTES}). Use fewer or shorter items.`,
        };
      }

      let rowId = agents.get(agent.id)?.rowId ?? null;
      if (todos.length > 0) rowId ??= newRowId();
      if (rowId) {
        try {
          await writeRow(paseo, agent.id, rowId, { todos, active: true });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          return { isError: true, text: `Could not show the todo list in Paseo: ${message}` };
        }
      }
      agents.set(agent.id, { todos, rowId });
      if (todos.length === 0) return { text: "Todo list cleared." };
      const { completed, total } = summarizeTodos(todos);
      return { text: `Todo list saved: ${completed}/${total} completed.` };
    },
  });

  return {
    tool,

    attach(request: PluginSessionOpenRequest): PluginSessionOpenRequest | undefined {
      if (request.purpose === "history" || request.background) return undefined;
      attached.add(request.agentId);
      return {
        ...request,
        tools: [...request.tools, tool],
        appendSystemPrompt: [...(request.appendSystemPrompt ?? []), TODO_SYSTEM_PROMPT],
      };
    },

    /**
     * User-approved: only this plugin's tool, only on agents this plugin attached it to,
     * and only where the name proves the tool belongs to Paseo's own server.
     */
    shouldAutoAllow(agentId: string, request: { kind: string; name: string }): boolean {
      return attached.has(agentId) && request.kind === "tool" && isOwnedTodoToolName(request.name);
    },

    /** A new turn gets its own box. */
    startTurn(agentId: string) {
      agents.delete(agentId);
    },

    /**
     * Paseo folds everything before a finished turn's last reply, so the box of an ended turn
     * (completed, failed, or canceled) moves below it: a new row, then the live one is emptied.
     */
    async endTurn(agentId: string, paseo: AgentToolContext["paseo"]) {
      const state = agents.get(agentId);
      if (!state?.rowId || state.todos.length === 0) return;
      const { rowId, todos } = state;
      agents.set(agentId, { ...state, rowId: null });
      await writeRow(paseo, agentId, newRowId(), { todos, active: false });
      await writeRow(paseo, agentId, rowId, { todos: [], active: false });
    },
  };
}
