import { DAY_OFF_LABELS } from "@pa/shared";
import { Text, View } from "react-native";
import { useDayShift } from "@/lib/hooks";
import { colors, font, radius, space } from "./theme";
import { Icon } from "./ui";

/** Mostra o turno fixo do dia (aparece sozinho) ou a folga. */
export function ShiftCard({ date }: { date: string }) {
  const { blocks, dayOff } = useDayShift(date);
  let label = "Turno";
  let text: string;
  if (dayOff) {
    label = "Dia livre";
    text = `${DAY_OFF_LABELS[dayOff.reason]}${dayOff.note ? ` · ${dayOff.note}` : ""}`;
  } else if (blocks.length === 0) text = "Sem turno neste dia";
  else {
    label = "Turno · Garagem";
    text = blocks.map((b) => `${b.startTime}–${b.endTime}`).join("  ·  ");
  }

  const accent = dayOff ? colors.warning : colors.primary;
  const soft = dayOff ? colors.warningSoft : colors.primarySoft;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        padding: space.md,
        marginBottom: space.md,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: radius.md,
          backgroundColor: soft,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={dayOff ? "sunny-outline" : "time-outline"} size={26} color={accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: font.small, color: colors.muted, fontWeight: "600" }}>
          {label}
        </Text>
        <Text
          style={{
            fontSize: font.large,
            fontWeight: "800",
            color: colors.text,
            fontVariant: ["tabular-nums"],
          }}
        >
          {text}
        </Text>
      </View>
    </View>
  );
}
