import { summarizeTodos, type TodoBoxData, type TodoItem } from "../shared/todo";

export function progressLabel(todos: TodoItem[]): string {
  const { completed, total } = summarizeTodos(todos);
  return `${completed}/${total} tasks`;
}

/** The timeline box opens itself while its turn runs and work is left. */
export function isBoxAutoOpen({ todos, active }: TodoBoxData): boolean {
  const { completed, total } = summarizeTodos(todos);
  return active && completed < total;
}
