import type { PluginTimelineItemProps } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { TodoBoxData } from "../shared/todo";
import { isBoxAutoOpen, progressLabel } from "./labels";
import { TodoList } from "./todo-list";

/** One bordered box per turn in the agent timeline, updated in place. */
export function TodoBox({ item, theme }: PluginTimelineItemProps<TodoBoxData>) {
  const { todos, active } = item.data;
  const auto = isBoxAutoOpen(item.data);
  // A manual toggle holds until the automatic rule changes its mind.
  const [choice, setChoice] = useState<{ auto: boolean; open: boolean } | null>(null);
  const open = choice?.auto === auto ? choice.open : auto;
  if (todos.length === 0) return null;

  const count = progressLabel(todos);
  const muted = theme.colors.foregroundMuted;
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 8,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={count}
        onPress={() => setChoice({ auto, open: !open })}
        style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
      >
        <Icon name="ListTodo" size={16} color={muted} />
        <Text style={{ color: muted }}>{count}</Text>
        <Icon name={open ? "ChevronDown" : "ChevronRight"} size={14} color={muted} />
      </Pressable>
      {open ? <TodoList todos={todos} theme={theme} animate={active} /> : null}
    </View>
  );
}
