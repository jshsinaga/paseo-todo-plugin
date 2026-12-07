import type { PluginClientContext } from "@getpaseo/plugin/client";
import { TODO_ROW_KIND, isPluginTodoToolName, todoBoxSchema, todoRowSchema } from "./shared/todo";
import { LegacyTodoRow } from "./client/legacy-row";
import { TodoBox } from "./client/todo-box";

export default function contribute(client: PluginClientContext) {
  const removeLegacyRenderer = client.addTimelineRenderer({
    kind: TODO_ROW_KIND,
    version: 1,
    schema: todoRowSchema,
    Component: LegacyTodoRow,
  });
  const removeBoxRenderer = client.addTimelineRenderer({
    kind: TODO_ROW_KIND,
    version: 2,
    schema: todoBoxSchema,
    Component: TodoBox,
  });
  // The box replaces the raw tool call, so hide the call itself.
  const removeTransformer = client.addTimelineTransformer({
    id: "hide-todo-tool-call",
    query: { itemType: "tool_call" },
    transform({ item }) {
      if (item.type === "tool_call" && isPluginTodoToolName(item.name)) return { items: [] };
      return undefined;
    },
  });
  return () => {
    removeTransformer();
    removeBoxRenderer();
    removeLegacyRenderer();
  };
}
