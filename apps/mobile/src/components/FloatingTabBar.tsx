import { Ionicons } from "@expo/vector-icons";
import type { Tabs } from "expo-router";
import { type ComponentProps, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { TAB_BAR_HEIGHT, useTabBar } from "./tabbar";
import { colors, radius, space } from "./theme";

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

const INSET = 4;

// Transição CSS (a app só corre na web): o deslizamento continua fluido enquanto o ecrã seguinte desenha
const slide = {
  transitionProperty: "transform",
  transitionDuration: "280ms",
  transitionTimingFunction: "cubic-bezier(0.33, 1, 0.68, 1)",
} as object;

/** Barra de tabs flutuante: um destaque vermelho, da altura da barra, desliza até à tab ativa. */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: Props) {
  const { offset } = useTabBar();
  const [width, setWidth] = useState(0);
  const itemWidth = width ? (width - INSET * 2) / state.routes.length : 0;

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        position: "absolute",
        left: space.md,
        right: space.md,
        bottom: offset,
        height: TAB_BAR_HEIGHT,
        padding: INSET,
        flexDirection: "row",
        borderRadius: radius.pill,
        backgroundColor: colors.card,
        boxShadow: "0 8px 28px rgba(0, 0, 0, 0.14)",
      }}
    >
      {itemWidth > 0 && (
        <View
          style={[
            {
              position: "absolute",
              top: INSET,
              bottom: INSET,
              left: INSET,
              width: itemWidth,
              borderRadius: radius.pill,
              backgroundColor: colors.accent,
              transform: [{ translateX: state.index * itemWidth }],
            },
            slide,
          ]}
        />
      )}
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key]!;
        const focused = state.index === index;
        const color = focused ? colors.onAccent : colors.muted;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={options.title}
            aria-selected={focused}
            onPress={() => {
              const event = emitter.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 2 }}
          >
            {options.tabBarIcon?.({ focused, color, size: 28 })}
            <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: "700", color }}>
              {options.title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Ícone de uma tab: passa a preenchido quando está ativa. */
export const tabIcon =
  (outline: keyof typeof Ionicons.glyphMap, filled: keyof typeof Ionicons.glyphMap) =>
  ({ color, focused }: { color: unknown; focused: boolean }) => (
    <Ionicons name={focused ? filled : outline} color={color as string} size={28} />
  );
