import type { AgentToolContext, PluginSessionOpenRequest } from "@getpaseo/plugin/server";
import { describe, expect, it } from "vitest";
import type { TodoItem } from "../shared/todo";
import { TODO_SYSTEM_PROMPT } from "./prompt";
import { createTodoServer } from "./todo-server";

const item = (content: string, status: TodoItem["status"] = "pending"): TodoItem => ({
  content,
  status,
});

function setup() {
  const todo = createTodoServer();
  const rows: Array<{ type: string; id: string; kind: string; version: number; data: unknown }> = [];
  const timeline = { fail: false };
  const paseo = {
    agents: {
      ref: () => ({
        timeline: {
          append: async (row: (typeof rows)[number]) => {
            if (timeline.fail) throw new Error("daemon refused");
            rows.push(row);
          },
        },
      }),
    },
  } as unknown as AgentToolContext["paseo"];
  const context = {
    agent: { id: "agent-1", workspaceId: "ws-1" },
    paseo,
  } as unknown as AgentToolContext;
  const call = (todos: TodoItem[]) => todo.tool.execute({ todos }, context);
  const endTurn = () => todo.endTurn("agent-1", paseo);
  return { todo, call, rows, timeline, endTurn };
}

describe("todo_write", () => {
  it("answers with the progress", async () => {
    const { call } = setup();
    const result = await call([item("a"), item("b")]);
    expect(result.isError).toBeUndefined();
    expect(result.text).toContain("0/2");
  });

  it("rejects two in_progress items without writing", async () => {
    const { rows, call } = setup();
    await call([item("a"), item("b")]);
    const result = await call([item("a", "in_progress"), item("b", "in_progress")]);
    expect(result.isError).toBe(true);
    expect(result.text).toContain("2");
    expect(rows).toHaveLength(1);
  });

  it("rejects lists over the size limit", async () => {
    const { rows, call } = setup();
    // Control characters take 6 bytes each once serialized.
    const big = Array.from({ length: 50 }, () => ({
      content: "".repeat(200),
      status: "pending" as const,
    }));
    const result = await call(big);
    expect(result.isError).toBe(true);
    expect(rows).toHaveLength(0);
  });
});

describe("timeline box", () => {
  it("writes one active row and updates it in place within a turn", async () => {
    const { rows, call } = setup();
    await call([item("a", "in_progress"), item("b")]);
    await call([item("a", "completed"), item("b", "in_progress")]);
    expect(rows).toHaveLength(2);
    expect(rows[1]?.id).toBe(rows[0]?.id);
    expect(rows[1]).toMatchObject({
      type: "plugin",
      kind: "todo-list",
      version: 2,
      data: { active: true, todos: [item("a", "completed"), item("b", "in_progress")] },
    });
  });

  it("starts a new row in the next turn", async () => {
    const { todo, rows, call } = setup();
    await call([item("a", "in_progress")]);
    todo.startTurn("agent-1");
    await call([item("b", "in_progress")]);
    expect(rows[1]?.id).not.toBe(rows[0]?.id);
  });

  it("moves the box below the reply when the turn ends", async () => {
    // Paseo folds everything before a finished turn's last reply, so the final box is a new row.
    const { rows, call, endTurn } = setup();
    await call([item("a", "in_progress")]);
    await endTurn();
    const [live, final, hidden] = rows;
    expect(final?.id).not.toBe(live?.id);
    expect(final?.data).toEqual({ todos: [item("a", "in_progress")], active: false });
    expect(hidden).toMatchObject({ id: live?.id, data: { todos: [] } });
    expect(rows).toHaveLength(3);
  });

  it("moves the box only once per turn", async () => {
    const { rows, call, endTurn } = setup();
    await call([item("a", "completed")]);
    await endTurn();
    await endTurn();
    expect(rows).toHaveLength(3);
  });

  it("writes nothing when a turn ends without a todo list", async () => {
    const { todo, rows, call, endTurn } = setup();
    await endTurn();
    await call([item("a")]);
    todo.startTurn("agent-1");
    await endTurn();
    expect(rows).toHaveLength(1);
  });

  it("empties the row when the agent clears its list", async () => {
    const { rows, call } = setup();
    await call([item("a")]);
    await call([]);
    expect(rows.at(-1)).toMatchObject({ id: rows[0]?.id, data: { todos: [] } });
  });

  it("reports a failed write to the agent and keeps the old list", async () => {
    const { rows, call, timeline, endTurn } = setup();
    await call([item("a")]);
    timeline.fail = true;
    const result = await call([item("a", "completed")]);
    expect(result.isError).toBe(true);
    expect(result.text).toContain("daemon refused");
    timeline.fail = false;
    await endTurn();
    expect(rows[1]?.data).toEqual({ todos: [item("a")], active: false });
  });
});

describe("attach", () => {
  const request = (overrides: Partial<PluginSessionOpenRequest> = {}): PluginSessionOpenRequest =>
    ({
      agentId: "agent-1",
      workspaceId: "ws-1",
      provider: "claude",
      cwd: "/tmp",
      reason: "create",
      purpose: "interactive",
      title: null,
      background: false,
      labels: {},
      metadata: {},
      tools: [],
      mcpServers: {},
      env: {},
      ...overrides,
    }) as PluginSessionOpenRequest;

  it("adds the tool and system prompt to interactive agents", () => {
    const { todo } = setup();
    const result = todo.attach(request({ appendSystemPrompt: ["existing"] }));
    expect(result?.tools.map((tool) => tool.name)).toEqual(["todo_write"]);
    expect(result?.appendSystemPrompt).toEqual(["existing", TODO_SYSTEM_PROMPT]);
  });

  it("skips history and background agents", () => {
    const { todo } = setup();
    expect(todo.attach(request({ purpose: "history" }))).toBeUndefined();
    expect(todo.attach(request({ background: true }))).toBeUndefined();
  });

  it("auto-allows only this tool on attached agents", () => {
    const { todo } = setup();
    todo.attach(request());
    expect(todo.shouldAutoAllow("agent-1", { kind: "tool", name: "mcp__paseo__todo_write" })).toBe(
      true,
    );
    expect(todo.shouldAutoAllow("agent-1", { kind: "tool", name: "paseo.todo_write" })).toBe(true);
    expect(todo.shouldAutoAllow("agent-1", { kind: "tool", name: "Write" })).toBe(false);
    expect(todo.shouldAutoAllow("agent-1", { kind: "tool", name: "mcp__other__todo_write" })).toBe(
      false,
    );
    expect(todo.shouldAutoAllow("agent-1", { kind: "tool", name: "paseo_todo_write" })).toBe(false);
    expect(todo.shouldAutoAllow("agent-1", { kind: "plan", name: "mcp__paseo__todo_write" })).toBe(
      false,
    );
    expect(todo.shouldAutoAllow("agent-2", { kind: "tool", name: "mcp__paseo__todo_write" })).toBe(
      false,
    );
  });
});
