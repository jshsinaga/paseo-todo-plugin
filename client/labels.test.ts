import { describe, expect, it } from "vitest";
import type { TodoItem } from "../shared/todo";
import { isBoxAutoOpen, progressLabel } from "./labels";

const item = (status: TodoItem["status"]): TodoItem => ({
  content: "a",
  status,
});

describe("progressLabel", () => {
  it("shows completed over total", () => {
    expect(progressLabel([item("completed"), item("in_progress")])).toBe("1/2 tasks");
    expect(progressLabel([item("completed"), item("completed")])).toBe("2/2 tasks");
  });
});

describe("isBoxAutoOpen", () => {
  it("is open while the turn runs and work is left", () => {
    expect(isBoxAutoOpen({ active: true, todos: [item("completed"), item("in_progress")] })).toBe(
      true,
    );
    expect(isBoxAutoOpen({ active: true, todos: [item("completed"), item("pending")] })).toBe(true);
  });

  it("closes once every task is completed", () => {
    expect(isBoxAutoOpen({ active: true, todos: [item("completed")] })).toBe(false);
  });

  it("closes when the turn ends with work left", () => {
    expect(isBoxAutoOpen({ active: false, todos: [item("in_progress")] })).toBe(false);
  });
});
