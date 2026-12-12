import { localTime } from "@pa/shared";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { IconButton, SettingsScreen } from "@/components/settings";
import { colors, font, space } from "@/components/theme";
import { formatTimeInput } from "@/components/time";
import { Body, Button, Card, confirmAction, Label, notify, styles as ui } from "@/components/ui";
import { useScheduleBlocks } from "@/lib/hooks";
import { deleteScheduleBlock, saveScheduleBlock } from "@/lib/repo";

const WEEKDAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

export default function Schedule() {
  const blocks = useScheduleBlocks();

  return (
    <SettingsScreen>
      <Body muted style={{ marginBottom: space.md }}>
        O turno de cada dia aparece sozinho na agenda. Podes ter mais do que um bloco por dia.
      </Body>
      {WEEKDAYS.map((name, i) => {
        const weekday = i + 1;
        const dayBlocks = blocks.filter((b) => b.weekday === weekday);
        return (
          <Card key={weekday} style={{ marginBottom: space.sm + 2 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: dayBlocks.length ? space.sm : 0,
              }}
            >
              <Text style={{ fontSize: font.body, fontWeight: "800", color: colors.text }}>
                {name}
              </Text>
              {dayBlocks.length === 0 && (
                <Text style={{ fontSize: font.small, fontWeight: "700", color: colors.warning }}>
                  Folga
                </Text>
              )}
            </View>
            {dayBlocks.map((b) => (
              <BlockRow key={b.id} block={b} />
            ))}
            <Button
              variant="secondary"
              icon="add"
              title="Adicionar horas"
              style={{ marginTop: space.sm }}
              onPress={() => saveScheduleBlock({ weekday, startTime: "08:00", endTime: "16:00" })}
            />
          </Card>
        );
      })}
    </SettingsScreen>
  );
}

function BlockRow({
  block,
}: {
  block: { id: string; weekday: number; startTime: string; endTime: string };
}) {
  const [start, setStart] = useState(block.startTime);
  const [end, setEnd] = useState(block.endTime);

  async function commit(s: string, e: string) {
    if (!localTime.safeParse(s).success || !localTime.safeParse(e).success)
      return notify("Usa o formato HH:MM, por exemplo 07:30.");
    if (s !== block.startTime || e !== block.endTime)
      await saveScheduleBlock({ id: block.id, weekday: block.weekday, startTime: s, endTime: e });
  }

  const timeInput = [
    ui.input,
    { fontWeight: "700" as const, fontVariant: ["tabular-nums" as const] },
  ];

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        gap: space.sm,
        marginBottom: space.sm,
      }}
    >
      <View style={{ flex: 1 }}>
        <Label>Entrada</Label>
        <TextInput
          style={timeInput}
          value={start}
          onChangeText={(t) => setStart(formatTimeInput(t))}
          onBlur={() => commit(start, end)}
          inputMode="numeric"
          maxLength={5}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Label>Saída</Label>
        <TextInput
          style={timeInput}
          value={end}
          onChangeText={(t) => setEnd(formatTimeInput(t))}
          onBlur={() => commit(start, end)}
          inputMode="numeric"
          maxLength={5}
        />
      </View>
      <IconButton
        icon="close"
        label="Remover bloco de horas"
        onPress={async () => {
          const ok = await confirmAction("Remover este bloco de horas?", {
            confirmLabel: "Remover",
            danger: true,
          });
          if (ok) await deleteScheduleBlock(block.id);
        }}
      />
    </View>
  );
}
