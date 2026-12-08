import { describe, expect, it } from "vitest";
import {
  isOwnedTodoToolName,
  isPluginTodoToolName,
  summarizeTodos,
  todoListSchema,
  todoRowSchema,
  validateTodoList,
  type TodoItem,
} from "./todo";

const item = (content: string, status: TodoItem["status"] = "pending"): TodoItem => ({
  content,
  status,
});

describe("todoListSchema", () => {
  it("rejects more than 50 items", () => {
    const todos = Array.from({ length: 51 }, (_, index) => item(`task ${index}`));
    expect(todoListSchema.safeParse(todos).success).toBe(false);
  });

  it("rejects empty and over-long text", () => {
    expect(todoListSchema.safeParse([item("")]).success).toBe(false);
    expect(todoListSchema.safeParse([item("x".repeat(201))]).success).toBe(false);
    const longest = { content: "x".repeat(200), status: "pending" };
    expect(todoListSchema.safeParse([longest]).success).toBe(true);
  });

  it("asks for one text per task and drops a second one", () => {
    const sent = [{ content: "a", activeForm: "Doing a", status: "in_progress" }];
    expect(todoListSchema.parse(sent)).toEqual([{ content: "a", status: "in_progress" }]);
  });
});

describe("validateTodoList", () => {
  it("rejects more than one in_progress item and names the count", () => {
    const result = validateTodoList([item("a", "in_progress"), item("b", "in_progress")]);
    expect(result).toEqual({ ok: false, reason: expect.stringContaining("2") });
  });

  it("accepts zero or one in_progress item", () => {
    expect(validateTodoList([item("a"), item("b")])).toEqual({ ok: true });
    expect(validateTodoList([item("a", "in_progress"), item("b")])).toEqual({ ok: true });
  });
});

describe("summarizeTodos", () => {
  it("counts completed items", () => {
    expect(summarizeTodos([item("a", "completed"), item("b"), item("c", "in_progress")])).toEqual({
      completed: 1,
      total: 3,
    });
    expect(summarizeTodos([])).toEqual({ completed: 0, total: 0 });
  });
});

describe("todoRowSchema", () => {
  it("still parses timeline rows written by older versions", () => {
    const row = {
      todos: [item("a"), item("b", "completed")],
      activity: { type: "created", count: 2 },
      updatedAt: 1000,
    };
    expect(todoRowSchema.safeParse(row).success).toBe(true);
  });
});

describe("isPluginTodoToolName", () => {
  it("matches the plugin tool as providers name it", () => {
    expect(isPluginTodoToolName("mcp__paseo__todo_write")).toBe(true);
    expect(isPluginTodoToolName("paseo.todo_write")).toBe(true);
    expect(isPluginTodoToolName("paseo_todo_write")).toBe(true);
  });

  it("does not match provider todo tools or other names", () => {
    expect(isPluginTodoToolName("todo_write")).toBe(false);
    expect(isPluginTodoToolName("TodoWrite")).toBe(false);
    expect(isPluginTodoToolName("todowrite")).toBe(false);
    expect(isPluginTodoToolName("update_plan")).toBe(false);
    expect(isPluginTodoToolName("my_todo_writer")).toBe(false);
  });

  it("does not match a todo_write that belongs to someone else", () => {
    expect(isPluginTodoToolName("mcp__other__todo_write")).toBe(false);
    expect(isPluginTodoToolName("mcp__not_paseo__todo_write")).toBe(false);
    expect(isPluginTodoToolName("other_todo_write")).toBe(false);
    expect(isPluginTodoToolName("my_paseo_todo_write")).toBe(false);
    expect(isPluginTodoToolName("other.todo_write")).toBe(false);
    expect(isPluginTodoToolName("paseo-todo-write")).toBe(false);
  });
});

describe("isOwnedTodoToolName", () => {
  it("matches names that carry Paseo's own server", () => {
    expect(isOwnedTodoToolName("mcp__paseo__todo_write")).toBe(true);
    expect(isOwnedTodoToolName("paseo.todo_write")).toBe(true);
  });

  it("does not match a name that cannot prove which server owns the tool", () => {
    expect(isOwnedTodoToolName("paseo_todo_write")).toBe(false);
    expect(isOwnedTodoToolName("todo_write")).toBe(false);
    expect(isOwnedTodoToolName("other_todo_write")).toBe(false);
  });
});
