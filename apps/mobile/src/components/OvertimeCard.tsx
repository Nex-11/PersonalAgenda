import { formatDuration } from "@pa/shared";
import { Text, View } from "react-native";
import { useOvertime } from "@/lib/hooks";
import { colors, font, space } from "./theme";
import { Card } from "./ui";

/** Horas extra do dia, semana e mês. Só aparece quando há horário definido. */
export function OvertimeCard({ date, dayLabel }: { date: string; dayLabel: string }) {
  const overtime = useOvertime(date);
  if (!overtime) return null;

  const columns = [
    { label: dayLabel, ms: overtime.day },
    { label: "Semana", ms: overtime.week },
    { label: "Mês", ms: overtime.month },
  ];
  return (
    <Card>
      <Text
        style={{
          fontSize: font.small,
          fontWeight: "600",
          color: colors.muted,
          marginBottom: space.sm,
        }}
      >
        Horas extra
      </Text>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        {columns.map((c) => (
          <View
            key={c.label}
            accessible
            accessibilityLabel={`Horas extra, ${c.label}: ${formatDuration(c.ms)}`}
            style={{ flex: 1 }}
          >
            <Text
              style={{
                fontSize: font.large,
                fontWeight: "800",
                color: c.ms > 0 ? colors.primary : colors.text,
                fontVariant: ["tabular-nums"],
              }}
            >
              {formatDuration(c.ms)}
            </Text>
            <Text style={{ fontSize: font.small, color: colors.muted }}>{c.label}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}
