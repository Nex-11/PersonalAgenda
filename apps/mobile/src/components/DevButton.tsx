import { router } from "expo-router";
import { Pressable, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, font, radius, space } from "./theme";

/** Atalho flutuante para o ecrã de testes. Só é montado com as ferramentas de teste ativadas. */
export function DevButton() {
  const { top } = useSafeAreaInsets();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Ferramentas de desenvolvimento"
      onPress={() => router.push("/dev")}
      style={({ pressed }) => ({
        position: "absolute",
        top: top + space.sm,
        right: space.md,
        minWidth: 52,
        minHeight: 44,
        borderRadius: radius.pill,
        backgroundColor: colors.accent,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.7 : 1,
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.2)",
      })}
    >
      <Text style={{ fontSize: font.small, fontWeight: "800", color: colors.onAccent }}>DEV</Text>
    </Pressable>
  );
}
