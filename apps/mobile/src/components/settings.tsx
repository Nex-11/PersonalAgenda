import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, space, touch } from "./theme";
import { Body, Button, Card, confirmAction, Field, Icon, type IconName, notify } from "./ui";

/** Ecrã dedicado a uma configuração. */
export function SettingsScreen({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={{ padding: space.md, paddingBottom: bottom + space.xl }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: touch,
        height: touch,
        borderRadius: radius.sm,
        borderWidth: 1.5,
        borderColor: colors.dangerSoft,
        backgroundColor: pressed ? colors.dangerSoft : colors.card,
        alignItems: "center",
        justifyContent: "center",
      })}
    >
      <Icon name={icon} size={24} color={colors.danger} />
    </Pressable>
  );
}

/** Lista de nomes (carreiras, colegas) com campo para adicionar e botão para apagar. */
export function NamedList({
  icon,
  items,
  fieldLabel,
  placeholder,
  addLabel,
  duplicate,
  empty,
  maxLength,
  capitalize = "words",
  onAdd,
  onDelete,
}: {
  icon: IconName;
  items: { id: string; text: string }[];
  fieldLabel: string;
  placeholder: string;
  addLabel: string;
  duplicate: (text: string) => string;
  empty: string;
  maxLength: number;
  capitalize?: "words" | "characters";
  onAdd: (text: string) => Promise<unknown>;
  onDelete: (id: string) => void;
}) {
  const [text, setText] = useState("");
  const sorted = [...items].sort((a, b) => a.text.localeCompare(b.text, "pt", { numeric: true }));

  async function add() {
    const value = text.trim();
    if (!value) return;
    if (items.some((i) => i.text.toLocaleLowerCase("pt") === value.toLocaleLowerCase("pt")))
      return notify(duplicate(value));
    setText("");
    await onAdd(value);
  }

  return (
    <>
      <Card>
        <Field
          label={fieldLabel}
          value={text}
          onChangeText={setText}
          onSubmitEditing={add}
          placeholder={placeholder}
          maxLength={maxLength}
          autoCapitalize={capitalize}
        />
        <Button icon="add" title={addLabel} onPress={add} disabled={!text.trim()} />
      </Card>
      <Card style={{ paddingVertical: sorted.length ? space.xs : undefined }}>
        {sorted.length === 0 && <Body muted>{empty}</Body>}
        {sorted.map((it, i) => (
          <View
            key={it.id}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.md,
              paddingVertical: space.sm,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: colors.border,
            }}
          >
            <Icon name={icon} size={24} color={colors.muted} />
            <Body style={{ flex: 1, fontWeight: "600" }}>{it.text}</Body>
            <IconButton
              icon="trash-outline"
              label={`Apagar ${it.text}`}
              onPress={async () => {
                const ok = await confirmAction(`Apagar "${it.text}"?`, {
                  confirmLabel: "Apagar",
                  danger: true,
                });
                if (ok) onDelete(it.id);
              }}
            />
          </View>
        ))}
      </Card>
    </>
  );
}
