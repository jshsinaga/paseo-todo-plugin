import type { PluginTheme } from "@getpaseo/plugin";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, Text, View } from "react-native";
import type { TodoItem } from "../shared/todo";

const ICON_SIZE = 16;
/** Paseo's extra-muted step is not in PluginTheme; muted at reduced opacity stands in for it. */
const EXTRA_MUTED_OPACITY = 0.7;

function Spinner({ color }: { color: string }) {
  const rotation = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [rotation]);
  const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <Animated.View style={{ width: ICON_SIZE, height: ICON_SIZE, transform: [{ rotate }] }}>
      <Icon name="LoaderCircle" size={ICON_SIZE} color={color} />
    </Animated.View>
  );
}

function TodoRow({ item, theme, animate }: { item: TodoItem; theme: PluginTheme; animate: boolean }) {
  const running = item.status === "in_progress";
  const done = item.status === "completed";
  const muted = theme.colors.foregroundMuted;
  const icon: "CircleCheck" | "CircleDot" | "Circle" = done
    ? "CircleCheck"
    : running
      ? "CircleDot"
      : "Circle";
  const iconColor = running ? theme.colors.accent : muted;
  return (
    <View accessibilityLabel={item.content} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ opacity: running ? 1 : EXTRA_MUTED_OPACITY }}>
        {running && animate ? (
          <Spinner color={iconColor} />
        ) : (
          <Icon name={icon} size={ICON_SIZE} color={iconColor} />
        )}
      </View>
      <Text
        numberOfLines={1}
        style={{
          flexGrow: 1,
          flexShrink: 1,
          flexBasis: "auto",
          minWidth: 0,
          color: running ? theme.colors.foreground : muted,
          opacity: done ? EXTRA_MUTED_OPACITY : 1,
        }}
      >
        {item.content}
      </Text>
    </View>
  );
}

/** The bare task list; its container owns the border and padding. `animate` spins running tasks. */
export function TodoList({
  todos,
  theme,
  animate,
}: {
  todos: TodoItem[];
  theme: PluginTheme;
  animate: boolean;
}) {
  return (
    <View style={{ gap: 4 }}>
      {todos.map((item, index) => (
        <TodoRow key={`${index}:${item.content}`} item={item} theme={theme} animate={animate} />
      ))}
    </View>
  );
}
