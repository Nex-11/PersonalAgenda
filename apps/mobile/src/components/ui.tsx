import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewStyle,
} from "react-native";
import { colors, font, radius, space, touch } from "./theme";

export { confirmAction, notify } from "@/lib/dialog";

export type IconName = keyof typeof Ionicons.glyphMap;

export function Screen({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: colors.bg }}>{children}</View>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Título de secção dentro de um ecrã. */
export function Title({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}

/** Cabeçalho de secção com uma ação opcional à direita (ex.: contador). */
export function SectionHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.title}>{title}</Text>
      {right}
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Body({
  children,
  muted,
  style,
}: {
  children: ReactNode;
  muted?: boolean;
  style?: object;
}) {
  return <Text style={[styles.body, muted && { color: colors.muted }, style]}>{children}</Text>;
}

/** Ícone com o tamanho e a cor certos para o texto ao lado. */
export function Icon({
  name,
  size = 24,
  color = colors.text,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return <Ionicons name={name} size={size} color={color} />;
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "success" | "ghost" | "dangerGhost" | "onDark";
  big?: boolean;
  icon?: IconName;
  disabled?: boolean;
  style?: ViewStyle;
};

const BUTTON_COLORS = {
  primary: {
    bg: colors.primary,
    fg: colors.onPrimary,
    border: colors.primary,
    icon: colors.onPrimaryIcon,
  },
  secondary: { bg: colors.secondary, fg: colors.primaryDark, border: colors.secondary },
  danger: { bg: colors.danger, fg: "#fff", border: colors.danger },
  success: { bg: colors.success, fg: "#fff", border: colors.success },
  ghost: { bg: colors.card, fg: colors.primary, border: colors.card },
  dangerGhost: { bg: colors.card, fg: colors.danger, border: colors.card },
  onDark: { bg: "rgba(255,255,255,0.12)", fg: "#fff", border: "rgba(255,255,255,0.12)" },
};

export function Button({
  title,
  onPress,
  variant = "primary",
  big,
  icon,
  disabled,
  style,
}: ButtonProps) {
  const c = BUTTON_COLORS[variant];
  const size = big ? font.large + 3 : font.body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: c.bg,
          borderColor: c.border,
          minHeight: big ? 80 : touch,
          // Nos botões grandes o ícone precisa de mais ar
          gap: big ? space.md - 2 : space.sm,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={size + 6} color={"icon" in c ? c.icon : c.fg} />}
      <Text
        style={{
          color: c.fg,
          fontSize: size,
          // Altura de linha igual à do ícone, para ficarem alinhados ao centro
          lineHeight: size + 6,
          fontWeight: "700",
          textAlign: "center",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/** Opção que se escolhe com um toque (tipo de serviço, motivo de folga). */
export function Chip({
  label,
  active,
  onPress,
  color = colors.primary,
  compact,
  style,
}: {
  compact?: boolean;
  label: string;
  active: boolean;
  onPress: () => void;
  color?: string;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? color : colors.card,
          borderColor: active ? color : colors.border,
          opacity: pressed ? 0.85 : 1,
        },
        compact && { paddingHorizontal: space.sm + 4, gap: space.sm },
        style,
      ]}
    >
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: active ? "#fff" : color,
        }}
      />
      <Text
        style={{
          flexShrink: 1,
          fontSize: compact ? font.small + 1 : font.body,
          fontWeight: "700",
          color: active ? "#fff" : colors.text,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, style, ...rest } = props;
  return (
    <View style={{ marginBottom: space.md }}>
      <Label>{label}</Label>
      <TextInput placeholderTextColor={colors.muted} style={[styles.input, style]} {...rest} />
    </View>
  );
}

/** Texto discreto para listas vazias. */
export function Empty({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={32} color={colors.muted} />
      <Text style={{ fontSize: font.body, color: colors.muted, textAlign: "center" }}>{text}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.md + 2,
    marginBottom: space.md,
  },
  title: {
    fontSize: font.large,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: -0.3,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: space.lg,
    marginBottom: space.sm + 4,
  },
  label: {
    fontSize: font.small,
    fontWeight: "600",
    color: colors.muted,
    marginBottom: space.xs + 2,
  },
  body: { fontSize: font.body, color: colors.text, lineHeight: font.body * 1.35 },
  button: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: space.sm,
    paddingHorizontal: space.md,
  },
  chip: {
    minHeight: touch + 8,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: space.md,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm + 2,
  },
  input: {
    minHeight: touch,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    fontSize: font.body,
    backgroundColor: colors.card,
    color: colors.text,
  },
  empty: {
    alignItems: "center",
    gap: space.sm,
    paddingVertical: space.lg,
    paddingHorizontal: space.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.inputBorder,
  },
});
