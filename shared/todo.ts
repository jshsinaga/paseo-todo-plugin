import { z } from "zod";

export const TODO_ROW_KIND = "todo-list";
export const MAX_LIST_BYTES = 60 * 1024;

export const todoItemSchema = z.object({
  content: z.string().min(1).max(200).describe("What needs to be done, e.g. 'Run the tests'"),
  status: z.enum(["pending", "in_progress", "completed"]),
});
export type TodoItem = z.infer<typeof todoItemSchema>;

export const todoListSchema = z.array(todoItemSchema).max(50);

export type TodoActivity =
  | { type: "created"; count: number }
  | { type: "started" | "completed" | "added"; task: string };

export const todoActivitySchema = z.union([
  z.object({ type: z.literal("created"), count: z.number() }),
  z.object({ type: z.enum(["started", "completed", "added"]), task: z.string() }),
]);

/** The timeline box (row version 2). `active` is true while the turn that wrote it still runs. */
export const todoBoxSchema = z.object({ todos: todoListSchema, active: z.boolean() });
export type TodoBoxData = z.infer<typeof todoBoxSchema>;

/** Shape of the version 1 rows written by earlier plugin versions. */
export const todoRowSchema = z.object({
  todos: todoListSchema,
  activity: todoActivitySchema,
  updatedAt: z.number(),
});
export type TodoRow = z.infer<typeof todoRowSchema>;

export function validateTodoList(
  items: TodoItem[],
): { ok: true } | { ok: false; reason: string } {
  const running = items.filter((item) => item.status === "in_progress").length;
  if (running > 1) {
    return {
      ok: false,
      reason: `Only one item can be in_progress at a time, but ${running} are. Keep one in_progress and set the others to pending or completed.`,
    };
  }
  return { ok: true };
}

export function summarizeTodos(items: TodoItem[]): { completed: number; total: number } {
  return {
    completed: items.filter((item) => item.status === "completed").length,
    total: items.length,
  };
}

function normalizeToolName(name: string): string {
  return name
    .trim()
    .replace(/[.\s-]+/g, "_")
    .toLowerCase();
}

/** The plugin tool as providers report it (`paseo_todo_write`, `mcp__paseo__todo_write`, `paseo.todo_write`). */
export function isPluginTodoToolName(name: string): boolean {
  const normalized = normalizeToolName(name);
  return normalized !== "todo_write" && normalized.endsWith("_todo_write");
}
