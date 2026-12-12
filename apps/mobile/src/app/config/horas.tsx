import { formatDuration, isoWeekday } from "@pa/shared";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { monthDays, shortHours, yearDays } from "@/components/hours";
import { IconButton, SettingsScreen } from "@/components/settings";
import { colors, font, radius, space } from "@/components/theme";
import { addDays } from "@/components/time";
import { Body, Card, Chip } from "@/components/ui";
import { todayLocal, useHours, useScheduleBlocks } from "@/lib/hooks";

type Period = "semana" | "mes" | "ano";
type Bar = { label: string; name: string; normal: number; extra: number };

/** Cores das duas séries: validadas para daltonismo e contraste sobre branco. */
const NORMAL = "#2A6FA8";
// Fixas, não seguem o tema: um realce claro (amarelo) não se lia sobre branco
const EXTRA = "#EB2F33";
const CHART_HEIGHT = 180;

const PERIODS: { id: Period; label: string }[] = [
  { id: "semana", label: "Semana" },
  { id: "mes", label: "Mês" },
  { id: "ano", label: "Ano" },
];
const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

const monday = (date: string) => addDays(date, 1 - isoWeekday(date));
const dayMonth = (date: string) => `${Number(date.slice(8))}/${Number(date.slice(5, 7))}`;

function datesOf(period: Period, anchor: string): string[] {
  if (period === "ano") return yearDays(anchor);
  if (period === "mes") return monthDays(anchor);
  return Array.from({ length: 7 }, (_, i) => addDays(monday(anchor), i));
}

function shift(period: Period, anchor: string, delta: number): string {
  if (period === "semana") return addDays(anchor, 7 * delta);
  const year = Number(anchor.slice(0, 4));
  const month = Number(anchor.slice(5, 7)) - 1;
  const next =
    period === "ano" ? Date.UTC(year + delta, month, 1) : Date.UTC(year, month + delta, 1);
  return new Date(next).toISOString().slice(0, 10);
}

function title(period: Period, anchor: string): string {
  if (period === "ano") return anchor.slice(0, 4);
  if (period === "semana")
    return `${dayMonth(monday(anchor))} a ${dayMonth(addDays(monday(anchor), 6))}`;
  const s = new Date(`${anchor}T12:00:00Z`).toLocaleDateString("pt-PT", {
    month: "long",
    year: "numeric",
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Uma barra por dia (semana), por semana (mês) ou por mês (ano). */
function group(period: Period, days: { date: string; normal: number; extra: number }[]): Bar[] {
  const bars = new Map<string, Bar>();
  for (const d of days) {
    const key =
      period === "semana" ? d.date : period === "mes" ? monday(d.date) : d.date.slice(0, 7);
    let bar = bars.get(key);
    if (!bar) {
      const weekday = WEEKDAYS[isoWeekday(d.date) - 1]!;
      const month = MONTHS[Number(d.date.slice(5, 7)) - 1]!;
      bar = {
        // No mês, as semanas numeram-se por ordem: 1ª, 2ª…
        label: period === "semana" ? weekday : period === "ano" ? month : `${bars.size + 1}ª`,
        name:
          period === "semana"
            ? `${weekday} ${dayMonth(d.date)}`
            : period === "ano"
              ? month
              : `${bars.size + 1}ª semana, desde ${dayMonth(d.date)}`,
        normal: 0,
        extra: 0,
      };
      bars.set(key, bar);
    }
    bar.normal += d.normal;
    bar.extra += d.extra;
  }
  return [...bars.values()];
}

export default function Hours() {
  const [period, setPeriod] = useState<Period>("semana");
  const [anchor, setAnchor] = useState(todayLocal());
  const [selected, setSelected] = useState<number | null>(null);
  const hasSchedule = useScheduleBlocks().length > 0;
  const bars = group(period, useHours(datesOf(period, anchor)));

  const normal = bars.reduce((t, b) => t + b.normal, 0);
  const extra = bars.reduce((t, b) => t + b.extra, 0);
  const max = Math.max(3_600_000, ...bars.map((b) => b.normal + b.extra));
  const chosen = selected === null ? null : bars[selected];
  const move = (delta: number) => {
    setAnchor(shift(period, anchor, delta));
    setSelected(null);
  };

  return (
    <SettingsScreen>
      <View style={{ flexDirection: "row", gap: space.sm, marginBottom: space.md }}>
        {PERIODS.map((p) => (
          <Chip
            key={p.id}
            compact
            label={p.label}
            active={period === p.id}
            onPress={() => {
              setPeriod(p.id);
              setSelected(null);
            }}
            style={{ flex: 1, justifyContent: "center" }}
          />
        ))}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: space.md }}>
        <IconButton icon="chevron-back" label="Anterior" onPress={() => move(-1)} />
        <Text
          style={{
            flex: 1,
            textAlign: "center",
            fontSize: font.large,
            fontWeight: "800",
            color: colors.text,
          }}
        >
          {title(period, anchor)}
        </Text>
        <IconButton icon="chevron-forward" label="Seguinte" onPress={() => move(1)} />
      </View>

      <Card>
        <Text style={{ fontSize: font.small, color: colors.muted, fontWeight: "600" }}>
          Total trabalhado
        </Text>
        <Text style={{ fontSize: font.huge, fontWeight: "800", color: colors.text }}>
          {formatDuration(normal + extra)}
        </Text>
        <View style={{ flexDirection: "row", gap: space.md, marginTop: space.sm }}>
          <Total color={NORMAL} label="Normais" ms={normal} />
          <Total color={EXTRA} label="Extra" ms={extra} />
        </View>
      </Card>

      <Card>
        <Text style={{ fontSize: font.small, color: colors.muted, marginBottom: space.sm }}>
          {chosen
            ? `${chosen.name}: ${shortHours(chosen.normal)} normais + ${shortHours(chosen.extra)} extra`
            : "Toca numa barra para ver o detalhe"}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            borderBottomWidth: 1,
            borderBottomColor: colors.inputBorder,
          }}
        >
          {bars.map((b, i) => {
            const total = b.normal + b.extra;
            const height = (ms: number) => Math.round((ms / max) * CHART_HEIGHT);
            return (
              <Pressable
                key={b.name}
                accessibilityRole="button"
                accessibilityLabel={`${b.name}: ${formatDuration(b.normal)} normais, ${formatDuration(b.extra)} extra`}
                onPress={() => setSelected(i)}
                style={{
                  flex: 1,
                  height: CHART_HEIGHT + 24,
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 2,
                  borderRadius: radius.sm,
                  backgroundColor: selected === i ? colors.primarySoft : "transparent",
                }}
              >
                {period !== "ano" && total > 0 && (
                  <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
                    {shortHours(total)}
                  </Text>
                )}
                {b.extra > 0 && (
                  <View
                    style={{
                      width: "65%",
                      maxWidth: 32,
                      height: Math.max(3, height(b.extra)),
                      backgroundColor: EXTRA,
                      borderTopLeftRadius: 4,
                      borderTopRightRadius: 4,
                    }}
                  />
                )}
                {b.normal > 0 && (
                  <View
                    style={{
                      width: "65%",
                      maxWidth: 32,
                      height: Math.max(3, height(b.normal)),
                      backgroundColor: NORMAL,
                      borderTopLeftRadius: b.extra > 0 ? 0 : 4,
                      borderTopRightRadius: b.extra > 0 ? 0 : 4,
                    }}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: "row", marginTop: space.xs }}>
          {bars.map((b) => (
            <Text
              key={b.name}
              numberOfLines={1}
              style={{
                flex: 1,
                textAlign: "center",
                fontSize: period === "ano" ? 10 : 13,
                color: colors.muted,
                fontWeight: "600",
              }}
            >
              {b.label}
            </Text>
          ))}
        </View>
      </Card>

      {!hasSchedule && (
        <Body muted>
          Define o horário em Configurações › Horários para as horas serem contadas.
        </Body>
      )}
    </SettingsScreen>
  );
}

function Total({ color, label, ms }: { color: string; label: string; ms: number }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs + 2 }}>
        <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: color }} />
        <Text style={{ fontSize: font.small, color: colors.muted, fontWeight: "600" }}>
          {label}
        </Text>
      </View>
      <Text style={{ fontSize: font.large, fontWeight: "800", color: colors.text }}>
        {formatDuration(ms)}
      </Text>
    </View>
  );
}
