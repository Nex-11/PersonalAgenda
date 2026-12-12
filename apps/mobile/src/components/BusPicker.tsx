import { useState } from "react";
import { View } from "react-native";
import { useBuses } from "@/lib/hooks";
import { saveBus } from "@/lib/repo";
import { ComboBox } from "./ComboBox";
import { colors, space } from "./theme";
import { Button, Card, Field, Label, notify } from "./ui";

/** Nas etiquetas mostra-se só o número de frota; a matrícula fica nos formulários. */
export const busLabel = (b: { fleetNumber: string }) => b.fleetNumber;

/** Escolher autocarro por nº de frota ou matrícula; criar um novo pede os dois campos. */
export function BusPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const buses = useBuses();
  const [draft, setDraft] = useState<{ fleetNumber: string; plate: string } | null>(null);

  if (draft) {
    return (
      <Card style={{ borderWidth: 1.5, borderColor: colors.primary }}>
        <Label>Novo autocarro</Label>
        <Field
          label="Número de frota"
          value={draft.fleetNumber}
          onChangeText={(t) => setDraft({ ...draft, fleetNumber: t })}
          inputMode="numeric"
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
          <Button
            title="Guardar"
            style={{ flex: 1 }}
            onPress={async () => {
              const fleet = draft.fleetNumber.trim();
              const plate = draft.plate.trim().toUpperCase();
              if (!fleet || !plate) return notify("Preenche o número de frota e a matrícula.");
              if (buses.some((b) => b.fleetNumber === fleet))
                return notify(`Já existe o autocarro de frota ${fleet}.`);
              if (buses.some((b) => b.plate === plate))
                return notify(`Já existe um autocarro com a matrícula ${plate}.`);
              const b = await saveBus({ fleetNumber: fleet, plate });
              onChange(b.id);
              setDraft(null);
            }}
          />
        </View>
      </Card>
    );
  }

  return (
    <ComboBox
      label={label}
      placeholder="Nº de frota ou matrícula"
      options={buses.map((b) => ({
        id: b.id,
        label: busLabel(b),
        search: `${b.fleetNumber} ${b.plate}`,
      }))}
      value={value}
      onChange={onChange}
      createLabel={(t) => `+ Novo autocarro "${t}"`}
      onCreate={async (text) => {
        const looksLikePlate = /[a-z]/i.test(text);
        setDraft(
          looksLikePlate ? { fleetNumber: "", plate: text } : { fleetNumber: text, plate: "" },
        );
        return null;
      }}
    />
  );
}
