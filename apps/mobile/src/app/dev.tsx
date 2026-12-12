import { Redirect } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { SettingsScreen } from "@/components/settings";
import { colors, font, space, touch } from "@/components/theme";
import { addDays } from "@/components/time";
import { Body, Button, Card, confirmAction, Title } from "@/components/ui";
import { wipeLocalData } from "@/lib/db";
import { todayLocal, useDevTools, useEventsOfDay } from "@/lib/hooks";
import { deleteAllRecords, deleteEvent } from "@/lib/repo";
import { syncNow } from "@/lib/sync";

/** Ferramentas de teste. Só abre depois de ativadas (7 toques no título "Configurações"). */
export default function Dev() {
  const [busy, setBusy] = useState(false);
  const devTools = useDevTools();
  if (!devTools) return <Redirect href="/" />;

  async function run(question: string, action: () => Promise<unknown>) {
    if (!(await confirmAction(question, { confirmLabel: "Apagar", danger: true }))) return;
    setBusy(true);
    await action();
    // Recarrega a app para nenhum ecrã ficar com dados antigos
    window.location.assign("/");
  }

  return (
    <SettingsScreen>
      <DeleteDay />
      <Card>
        <Title style={{ marginBottom: space.sm }}>Este telemóvel</Title>
        <Body muted style={{ marginBottom: space.md }}>
          Limpa a base de dados local, incluindo o que está por enviar. O que já está no servidor
          volta na sincronização seguinte.
        </Body>
        <Button
          variant="secondary"
          icon="phone-portrait-outline"
          title="Apagar dados locais"
          disabled={busy}
          onPress={() => run("Apagar os dados guardados neste telemóvel?", wipeLocalData)}
        />
      </Card>
      <Card>
        <Title style={{ marginBottom: space.sm }}>Começar do zero</Title>
        <Body muted style={{ marginBottom: space.md }}>
          Apaga serviços, autocarros, carreiras, colegas, horários e folgas, aqui e no servidor.
        </Body>
        <Button
          variant="danger"
          icon="trash-outline"
          title="Apagar todos os registos"
          disabled={busy}
          onPress={() =>
            run("Apagar TODOS os registos, também no servidor?", async () => {
              await deleteAllRecords();
              await syncNow();
            })
          }
        />
      </Card>
    </SettingsScreen>
  );
}

/** Apaga os serviços de um só dia (soft delete, sincroniza com o servidor). */
function DeleteDay() {
  const [date, setDate] = useState(todayLocal());
  const events = useEventsOfDay(date);
  const [busy, setBusy] = useState(false);
  const label = new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-PT", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const count = `${events.length} ${events.length === 1 ? "serviço" : "serviços"}`;

  async function remove() {
    const ok = await confirmAction(`Apagar ${count} de ${label}?`, {
      confirmLabel: "Apagar",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    for (const e of events) await deleteEvent(e.id);
    setBusy(false);
  }

  return (
    <Card>
      <Title style={{ marginBottom: space.md }}>Serviços de um dia</Title>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        <Button
          variant="secondary"
          big
          title="‹"
          style={{ minHeight: touch, minWidth: touch }}
          onPress={() => setDate(addDays(date, -1))}
        />
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ fontSize: font.body, fontWeight: "800", color: colors.text }}>
            {label}
          </Text>
          <Text style={{ fontSize: font.small, color: colors.muted }}>{count}</Text>
        </View>
        <Button
          variant="secondary"
          big
          title="›"
          style={{ minHeight: touch, minWidth: touch }}
          onPress={() => setDate(addDays(date, 1))}
        />
      </View>
      <Button
        variant="danger"
        icon="calendar-clear-outline"
        title="Apagar serviços deste dia"
        disabled={busy || events.length === 0}
        onPress={remove}
        style={{ marginTop: space.md }}
      />
    </Card>
  );
}
