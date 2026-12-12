import {
  type EventType,
  findOverlap,
  localTime,
  localToUtcIso,
  serviceOf,
  toLocalDate,
  toLocalTime,
  validateEventFields,
} from "@pa/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { BusPicker } from "@/components/BusPicker";
import { ComboBox } from "@/components/ComboBox";
import { colors, font, radius, serviceColor, space } from "@/components/theme";
import { formatTimeInput } from "@/components/time";
import { Button, Chip, confirmAction, Icon, Label, notify, styles as ui } from "@/components/ui";
import { db } from "@/lib/db";
import { todayLocal, useColleagues, useOngoingEvent, useRoutes, useServices } from "@/lib/hooks";
import { nowIso } from "@/lib/ids";
import { deleteEvent, finishEvent, saveColleague, saveEvent, saveRoute } from "@/lib/repo";

type Form = {
  type: EventType | null;
  serviceTypeId: string | null;
  date: string;
  start: string;
  end: string;
  busId: string | null;
  swapBusId: string | null;
  routeId: string | null;
  colleagueId: string | null;
  location: string;
  notes: string;
};

/**
 * Criar / editar um serviço.
 *  - id = "novo" sem "past": começa AGORA (fica em curso até carregar em Terminar)
 *  - id = "novo" com past=1: serviço já feito, com horas escritas à mão
 */
export default function EventScreen() {
  const params = useLocalSearchParams<{ id: string; past?: string; date?: string }>();
  const isNew = params.id === "novo";
  const isLive = isNew && !params.past;
  const ongoing = useOngoingEvent();
  const routes = useRoutes();
  const colleagues = useColleagues();

  const [form, setForm] = useState<Form>(() => ({
    type: null,
    serviceTypeId: null,
    date: params.date ?? todayLocal(),
    start: isLive ? toLocalTime(new Date()) : "",
    end: "",
    busId: null,
    swapBusId: null,
    routeId: null,
    colleagueId: null,
    location: "",
    notes: "",
  }));
  const [existingEnded, setExistingEnded] = useState<boolean>(true);

  useEffect(() => {
    if (isNew) return;
    void db.events.get(params.id).then((e) => {
      if (!e) return;
      setExistingEnded(e.endedAt !== null);
      setForm({
        type: e.type,
        serviceTypeId: e.serviceTypeId ?? null,
        date: toLocalDate(e.startedAt),
        start: toLocalTime(e.startedAt),
        end: e.endedAt ? toLocalTime(e.endedAt) : "",
        busId: e.busId,
        swapBusId: e.swapBusId,
        routeId: e.routeId,
        colleagueId: e.colleagueId,
        location: e.location ?? "",
        notes: e.notes ?? "",
      });
    });
  }, [isNew, params.id]);

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const services = useServices();
  const meta = form.type
    ? serviceOf(services, { type: form.type, serviceTypeId: form.serviceTypeId })
    : null;
  // Um serviço antigo pode ser de um tipo entretanto removido: continua visível ao editar
  const options = services.filter((s) => !s.removed || s.key === meta?.key);

  /** Avisa e devolve true se as horas chocarem com outro serviço. */
  async function overlaps(candidate: { id?: string; startedAt: string; endedAt: string | null }) {
    const other = findOverlap(await db.events.toArray(), candidate, Date.now());
    if (!other) return false;
    const day = toLocalDate(other.startedAt).split("-").reverse().slice(0, 2).join("/");
    const hours = `${toLocalTime(other.startedAt)}–${other.endedAt ? toLocalTime(other.endedAt) : "em curso"}`;
    notify(
      `Estas horas sobrepõem-se a "${serviceOf(services, other).label}" (${day}, ${hours}). Só pode haver um serviço de cada vez.`,
    );
    return true;
  }

  async function save() {
    if (!form.type) return notify("Escolhe o tipo de serviço.");
    const fields = {
      type: form.type,
      busId: form.busId,
      swapBusId: form.swapBusId,
      routeId: form.routeId,
      colleagueId: form.colleagueId,
    };
    const errors = validateEventFields(fields, meta ?? undefined);
    if (errors.length) return notify(errors.join("\n"));

    let startedAt: string;
    let endedAt: string | null = null;
    if (isLive) {
      startedAt = nowIso();
      // O serviço em curso termina agora, por isso não conta
      if (await overlaps({ id: ongoing?.id, startedAt, endedAt: null })) return;
      if (ongoing) {
        const ok = await confirmAction(
          "Ainda tens um serviço em curso. Terminá-lo agora e começar este?",
          { confirmLabel: "Terminar e começar" },
        );
        if (!ok) return;
        await finishEvent(ongoing.id, startedAt);
      }
    } else {
      if (!localTime.safeParse(form.start).success)
        return notify("Hora de início inválida (HH:MM).");
      startedAt = localToUtcIso(form.date, form.start);
      const needsEnd = isNew || existingEnded;
      if (form.end) {
        if (!localTime.safeParse(form.end).success) return notify("Hora de fim inválida (HH:MM).");
        endedAt = localToUtcIso(form.date, form.end);
        // Fim antes do início = passou da meia-noite
        if (endedAt < startedAt)
          endedAt = new Date(new Date(endedAt).getTime() + 24 * 3600_000).toISOString();
      } else if (needsEnd) {
        return notify("Indica a hora de fim.");
      }
      if (!endedAt && ongoing && ongoing.id !== params.id)
        return notify("Já tens outro serviço em curso.");
      if (await overlaps({ id: isNew ? undefined : params.id, startedAt, endedAt })) return;
    }

    await saveEvent({
      id: isNew ? undefined : params.id,
      type: form.type,
      serviceTypeId: form.serviceTypeId,
      startedAt,
      endedAt,
      busId: form.busId,
      swapBusId: meta?.swapBus ? form.swapBusId : null,
      routeId: meta?.route ? form.routeId : null,
      colleagueId: meta?.colleague ? form.colleagueId : null,
      location: meta?.location && form.location.trim() ? form.location.trim() : null,
      notes: form.notes.trim() || null,
    });
    router.back();
  }

  const title = isLive ? "Começar serviço" : isNew ? "Registar serviço" : "Editar serviço";
  const timeInput = [
    ui.input,
    {
      fontSize: font.large,
      fontWeight: "700" as const,
      textAlign: "center" as const,
      fontVariant: ["tabular-nums" as const],
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title }} />
      <ScrollView
        contentContainerStyle={{ padding: space.md, paddingTop: space.sm, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        {isLive && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm + 4,
              backgroundColor: colors.primarySoft,
              borderRadius: radius.md,
              padding: space.md,
              marginBottom: space.lg,
            }}
          >
            <Icon name="time-outline" size={26} color={colors.primaryDark} />
            <Text style={{ flex: 1, fontSize: font.body, color: colors.primaryDark }}>
              Começa agora, às <Text style={{ fontWeight: "800" }}>{form.start}</Text>. Carregas em
              "Terminar" quando acabares.
            </Text>
          </View>
        )}

        <Label>Tipo de serviço</Label>
        <View
          accessibilityRole="radiogroup"
          style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm, marginBottom: space.lg }}
        >
          {options.map((s) => (
            <Chip
              key={s.key}
              label={s.label}
              active={meta?.key === s.key}
              color={serviceColor(s.key)}
              compact
              onPress={() => set({ type: s.type, serviceTypeId: s.serviceTypeId })}
              style={{ flexBasis: "47%", flexGrow: 1 }}
            />
          ))}
        </View>

        {meta && (
          <>
            {meta.route && (
              <ComboBox
                label="Carreira"
                placeholder="Número da carreira"
                options={routes.map((r) => ({
                  id: r.id,
                  label: `Carreira ${r.code}`,
                  search: r.code,
                }))}
                value={form.routeId}
                onChange={(routeId) => set({ routeId })}
                onCreate={async (code) => (await saveRoute({ code })).id}
                createLabel={(t) => `+ Nova carreira "${t}"`}
              />
            )}
            {meta.colleague && (
              <ComboBox
                label="Colega substituído"
                placeholder="Nome do colega"
                options={colleagues.map((c) => ({ id: c.id, label: c.name, search: c.name }))}
                value={form.colleagueId}
                onChange={(colleagueId) => set({ colleagueId })}
                onCreate={async (name) => (await saveColleague({ name })).id}
                createLabel={(t) => `+ Novo colega "${t}"`}
              />
            )}
            {meta.swapBus && (
              <BusPicker
                label="Autocarro que entregas"
                value={form.swapBusId}
                onChange={(swapBusId) => set({ swapBusId })}
              />
            )}
            <BusPicker
              label={
                meta.swapBus
                  ? "Autocarro que recebes"
                  : meta.bus === "required"
                    ? "Autocarro"
                    : "Autocarro (opcional)"
              }
              value={form.busId}
              onChange={(busId) => set({ busId })}
            />
            {meta.location && (
              <View style={{ marginBottom: space.md }}>
                <Label>Local (opcional)</Label>
                <TextInput
                  style={ui.input}
                  value={form.location}
                  onChangeText={(location) => set({ location })}
                  placeholder="Ex.: Estação de Pontinha"
                  placeholderTextColor={colors.muted}
                />
              </View>
            )}
          </>
        )}

        {!isLive && (
          <View style={{ flexDirection: "row", gap: space.sm, marginBottom: space.md }}>
            <View style={{ flex: 1 }}>
              <Label>Início</Label>
              <TextInput
                style={timeInput}
                value={form.start}
                onChangeText={(t) => set({ start: formatTimeInput(t) })}
                placeholder="HH:MM"
                placeholderTextColor={colors.muted}
                inputMode="numeric"
                maxLength={5}
              />
            </View>
            <View style={{ justifyContent: "flex-end", paddingBottom: 14 }}>
              <Icon name="arrow-forward" size={22} color={colors.muted} />
            </View>
            <View style={{ flex: 1 }}>
              <Label>Fim</Label>
              <TextInput
                style={timeInput}
                value={form.end}
                onChangeText={(t) => set({ end: formatTimeInput(t) })}
                placeholder={existingEnded || isNew ? "HH:MM" : "em curso"}
                placeholderTextColor={colors.muted}
                inputMode="numeric"
                maxLength={5}
              />
            </View>
          </View>
        )}

        <Label>Notas</Label>
        <TextInput
          style={[ui.input, { minHeight: 120, paddingTop: space.sm + 4, textAlignVertical: "top" }]}
          value={form.notes}
          onChangeText={(notes) => set({ notes })}
          multiline
          placeholder="O que aconteceu neste serviço"
          placeholderTextColor={colors.muted}
        />

        {!isNew && (
          <Button
            title="Apagar serviço"
            variant="dangerGhost"
            icon="trash-outline"
            style={{ marginTop: space.xl }}
            onPress={async () => {
              if (
                await confirmAction("Apagar este serviço?", {
                  confirmLabel: "Apagar",
                  danger: true,
                })
              ) {
                await deleteEvent(params.id);
                router.back();
              }
            }}
          />
        )}
      </ScrollView>

      {/* Ação principal sempre à vista, mesmo com o formulário comprido */}
      <View
        style={{
          padding: space.md,
          paddingBottom: space.md + 4,
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        }}
      >
        <Button
          big
          icon={isLive ? "play-circle-outline" : "checkmark"}
          title={isLive ? "Começar" : "Guardar"}
          onPress={save}
        />
      </View>
    </View>
  );
}
