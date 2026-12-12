import { useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { colors, font, radius, space, touch } from "./theme";
import { styles as ui } from "./ui";

export type Option = { id: string; label: string; search: string };

type Props = {
  label: string;
  placeholder?: string;
  options: Option[];
  value: string | null;
  onChange: (id: string | null) => void;
  /** Chamado com o texto escrito quando não existe; devolve o id criado. */
  onCreate?: (text: string) => Promise<string | null>;
  createLabel?: (text: string) => string;
};

/**
 * "Dropdown" com pesquisa: escreve-se uma vez, depois aparece sempre na lista.
 * Mostra os mais recentes/primeiros quando o campo está vazio.
 */
export function ComboBox({
  label,
  placeholder,
  options,
  value,
  onChange,
  onCreate,
  createLabel,
}: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.id === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (q ? options.filter((o) => o.search.toLowerCase().includes(q)) : options).slice(0, 6);
  }, [options, query]);
  const exact = options.some((o) =>
    o.search.toLowerCase().split(" ").includes(query.trim().toLowerCase()),
  );

  if (selected && !open) {
    return (
      <View style={{ marginBottom: space.md }}>
        <Text style={ui.label}>{label}</Text>
        <Pressable
          onPress={() => setOpen(true)}
          style={[
            ui.input,
            {
              justifyContent: "center",
              borderColor: colors.primary,
              backgroundColor: colors.primarySoft,
              paddingVertical: space.sm,
            },
          ]}
        >
          <Text style={{ fontSize: font.body, fontWeight: "700", color: colors.text }}>
            {selected.label}
          </Text>
          <Text style={{ fontSize: font.small, color: colors.primaryDark }}>Tocar para mudar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ marginBottom: space.md }}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        value={query}
        onChangeText={(t) => {
          setQuery(t);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder ?? "Escreve para procurar"}
        placeholderTextColor={colors.muted}
        style={ui.input}
      />
      {open && (
        <View
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            marginTop: space.xs,
            backgroundColor: colors.card,
            overflow: "hidden",
            boxShadow: "0 6px 20px rgba(21, 24, 28, 0.10)",
          }}
        >
          {filtered.map((o) => (
            <Row
              key={o.id}
              text={o.label}
              onPress={() => {
                onChange(o.id);
                setQuery("");
                setOpen(false);
              }}
            />
          ))}
          {onCreate && query.trim() !== "" && !exact && (
            <Row
              text={createLabel ? createLabel(query.trim()) : `+ Adicionar "${query.trim()}"`}
              accent
              onPress={async () => {
                const id = await onCreate(query.trim());
                if (id) {
                  onChange(id);
                  setQuery("");
                  setOpen(false);
                }
              }}
            />
          )}
          {filtered.length === 0 && !query && (
            <Row text="Ainda não há nenhum. Escreve para adicionar." muted onPress={() => {}} />
          )}
          {value && (
            <Row text="Limpar escolha" muted onPress={() => (onChange(null), setOpen(false))} />
          )}
        </View>
      )}
    </View>
  );
}

function Row({
  text,
  onPress,
  accent,
  muted,
}: {
  text: string;
  onPress: () => void;
  accent?: boolean;
  muted?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: touch,
        justifyContent: "center",
        paddingHorizontal: space.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: pressed ? colors.bg : colors.card,
      })}
    >
      <Text
        style={{
          fontSize: font.body,
          color: accent ? colors.primary : muted ? colors.muted : colors.text,
          fontWeight: accent ? "700" : "400",
        }}
      >
        {text}
      </Text>
    </Pressable>
  );
}
