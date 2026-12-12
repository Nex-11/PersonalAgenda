import { Pressable, Text, View } from "react-native";
import { SettingsScreen } from "@/components/settings";
import { colors, font, radius, space } from "@/components/theme";
import { applyTheme, currentTheme, THEMES } from "@/components/themes";
import { Body, Icon } from "@/components/ui";

export default function Themes() {
  const current = currentTheme().id;
  return (
    <SettingsScreen>
      <Body muted style={{ marginBottom: space.md }}>
        Toca num tema para o aplicar.
      </Body>
      {THEMES.map((t) => {
        const active = t.id === current;
        return (
          <Pressable
            key={t.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t.name}
            onPress={() => !active && applyTheme(t.id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.md,
              minHeight: 80,
              padding: space.md,
              marginBottom: space.sm + 2,
              borderRadius: radius.lg,
              borderWidth: 2,
              borderColor: active ? colors.primary : colors.card,
              backgroundColor: colors.card,
            }}
          >
            <View style={{ flexDirection: "row" }}>
              {[t.primary, t.secondary, t.accent].map((color, i) => (
                <View
                  // biome-ignore lint/suspicious/noArrayIndexKey: sempre três cores
                  key={i}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    marginLeft: i === 0 ? 0 : -8,
                    backgroundColor: color,
                    borderWidth: 2,
                    borderColor: colors.inputBorder,
                  }}
                />
              ))}
            </View>
            <Text style={{ flex: 1, fontSize: font.body, fontWeight: "700", color: colors.text }}>
              {t.name}
            </Text>
            {active && <Icon name="checkmark-circle" size={30} color={colors.primary} />}
          </Pressable>
        );
      })}
    </SettingsScreen>
  );
}
