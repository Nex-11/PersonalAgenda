import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useBuses } from "@/lib/hooks";
import { deleteBus, saveBus } from "@/lib/repo";
import { colors, font, radius, space, touch } from "./theme";
import { Button, Card, confirmAction, Empty, Field, Icon, notify, Title } from "./ui";

type Draft = { id?: string; fleetNumber: string; plate: string };

/** Lista de autocarros com adicionar, editar e apagar (Configurações › Autocarros). */
export function BusManager() {
  const buses = useBuses();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [query, setQuery] = useState("");
  const shown = buses.filter((b) =>
    `${b.fleetNumber} ${b.plate}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function save() {
    if (!draft) return;
    const fleet = draft.fleetNumber.trim();
    const plate = draft.plate.trim().toUpperCase();
    if (!fleet || !plate) return notify("Preenche o número de frota e a matrícula.");
    const others = buses.filter((b) => b.id !== draft.id);
    if (others.some((b) => b.fleetNumber === fleet))
      return notify(`Já existe o autocarro de frota ${fleet}.`);
    if (others.some((b) => b.plate === plate))
      return notify(`Já existe um autocarro com a matrícula ${plate}.`);
    await saveBus({ id: draft.id, fleetNumber: fleet, plate });
    setDraft(null);
  }

  return (
    <View>
      {draft ? (
        <Card>
          <Title style={{ marginBottom: space.md }}>
            {draft.id ? "Editar autocarro" : "Novo autocarro"}
          </Title>
          <Field
            label="Número de frota"
            value={draft.fleetNumber}
            onChangeText={(t) => setDraft({ ...draft, fleetNumber: t })}
            inputMode="numeric"
            autoFocus
          />
          <Field
            label="Matrícula"
            value={draft.plate}
            onChangeText={(t) => setDraft({ ...draft, plate: t })}
            autoCapitalize="characters"
          />
          <View style={{ flexDirection: "row", gap: space.sm }}>
            <Button
              title="Cancelar"
              variant="ghost"
              onPress={() => setDraft(null)}
              style={{ flex: 1 }}
            />
            <Button title="Guardar" onPress={save} style={{ flex: 1 }} />
          </View>
          {draft.id && (
            <Button
              title="Apagar autocarro"
              variant="dangerGhost"
              icon="trash-outline"
              style={{ marginTop: space.md }}
              onPress={async () => {
                if (
                  await confirmAction(
                    "Apagar este autocarro? Os serviços antigos continuam guardados.",
                    {
                      confirmLabel: "Apagar",
                      danger: true,
                    },
                  )
                ) {
                  await deleteBus(draft.id!);
                  setDraft(null);
                }
              }}
            />
          )}
        </Card>
      ) : (
        <Button
          icon="add"
          title="Adicionar autocarro"
          onPress={() => setDraft({ fleetNumber: "", plate: "" })}
          style={{ marginBottom: space.md }}
        />
      )}

      {buses.length > 5 && (
        <Field
          label="Procurar"
          value={query}
          onChangeText={setQuery}
          placeholder="Nº de frota ou matrícula"
        />
      )}
      {buses.length === 0 && (
        <Empty
          icon="bus-outline"
          text="Ainda não tens autocarros. Também os podes adicionar ao registar um serviço."
        />
      )}
      {shown.length > 0 && (
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: radius.lg,
            overflow: "hidden",
          }}
        >
          {shown.map((b, i) => (
            <Pressable
              key={b.id}
              accessibilityRole="button"
              accessibilityLabel={`Autocarro ${b.fleetNumber}, matrícula ${b.plate}`}
              onPress={() => setDraft({ id: b.id, fleetNumber: b.fleetNumber, plate: b.plate })}
              style={({ pressed }) => ({
                minHeight: touch + 12,
                paddingHorizontal: space.md,
                flexDirection: "row",
                alignItems: "center",
                gap: space.md,
                backgroundColor: pressed ? colors.bg : colors.card,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: colors.border,
              })}
            >
              <Icon name="bus-outline" size={26} color={colors.muted} />
              <Text
                style={{
                  flex: 1,
                  fontSize: font.large,
                  fontWeight: "800",
                  color: colors.text,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {b.fleetNumber}
              </Text>
              <Icon name="chevron-forward" size={22} color={colors.inputBorder} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
