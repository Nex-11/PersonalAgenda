import { isoWeekday, toLocalDate } from "@pa/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { db } from "@/lib/db";
import { todayLocal } from "@/lib/hooks";
import { colors, font, radius, space } from "./theme";
import { Button, Icon, type IconName } from "./ui";

const WEEKDAYS = ["S", "T", "Q", "Q", "S", "S", "D"];
const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

const iso = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);

/**
 * Escolher um dia sem andar de seta em seta: grelha do mês, e um toque no título para saltar de mês ou ano.
 * Um ponto marca os dias com serviços; os dias de folga ficam com fundo laranja claro.
 */
export function CalendarModal({
  selected,
  onSelect,
  onClose,
}: {
  selected: string;
  onSelect: (date: string) => void;
  onClose: () => void;
}) {
  const [year, setYear] = useState(Number(selected.slice(0, 4)));
  const [month, setMonth] = useState(Number(selected.slice(5, 7)) - 1);
  const [choosingMonth, setChoosingMonth] = useState(false);
  const today = todayLocal();

  const marks = useLiveQuery(async () => ({
    services: new Set(
      (await db.events.toArray()).filter((e) => !e.deletedAt).map((e) => toLocalDate(e.startedAt)),
    ),
    daysOff: new Set((await db.dayOffs.toArray()).filter((d) => !d.deletedAt).map((d) => d.date)),
  }));

  const first = iso(year, month, 1);
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = [
    ...Array<null>(isoWeekday(first) - 1).fill(null),
    ...Array.from({ length }, (_, i) => iso(year, month, i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  const step = (delta: number) => {
    if (choosingMonth) return setYear(year + delta);
    const next = new Date(Date.UTC(year, month + delta, 1));
    setYear(next.getUTCFullYear());
    setMonth(next.getUTCMonth());
  };
  const monthName = new Date(`${first}T12:00:00Z`).toLocaleDateString("pt-PT", { month: "long" });

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: space.sm + 4,
          backgroundColor: "rgba(3, 32, 61, 0.5)",
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 380,
            backgroundColor: colors.card,
            borderRadius: radius.lg,
            padding: space.sm + 4,
            gap: space.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
            <Arrow
              icon="chevron-back"
              label={choosingMonth ? "Ano anterior" : "Mês anterior"}
              onPress={() => step(-1)}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={choosingMonth ? "Voltar aos dias" : "Escolher mês e ano"}
              onPress={() => setChoosingMonth(!choosingMonth)}
              style={{
                flex: 1,
                minHeight: 48,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: space.xs,
              }}
            >
              <Text style={{ fontSize: font.body, fontWeight: "800", color: colors.text }}>
                {choosingMonth
                  ? year
                  : `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${year}`}
              </Text>
              <Icon name={choosingMonth ? "chevron-up" : "chevron-down"} size={20} />
            </Pressable>
            <Arrow
              icon="chevron-forward"
              label={choosingMonth ? "Ano seguinte" : "Mês seguinte"}
              onPress={() => step(1)}
            />
          </View>

          {choosingMonth ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
              {MONTHS.map((name, i) => (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  onPress={() => (setMonth(i), setChoosingMonth(false))}
                  style={{
                    flexGrow: 1,
                    flexBasis: "30%",
                    minHeight: 56,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: radius.md,
                    backgroundColor: i === month ? colors.primary : colors.bg,
                  }}
                >
                  <Text
                    style={{
                      fontSize: font.body,
                      fontWeight: "700",
                      color: i === month ? colors.onPrimary : colors.text,
                    }}
                  >
                    {name}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View>
              <View style={{ flexDirection: "row" }}>
                {WEEKDAYS.map((d, i) => (
                  <Text
                    // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa com letras repetidas
                    key={i}
                    style={{
                      flex: 1,
                      textAlign: "center",
                      fontSize: font.small,
                      fontWeight: "600",
                      color: colors.muted,
                    }}
                  >
                    {d}
                  </Text>
                ))}
              </View>
              {weeks.map((week, w) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: as semanas não se reordenam
                <View key={w} style={{ flexDirection: "row" }}>
                  {week.map((date, i) =>
                    date ? (
                      <Pressable
                        key={date}
                        accessibilityRole="button"
                        accessibilityLabel={`${Number(date.slice(8))} de ${monthName}`}
                        onPress={() => onSelect(date)}
                        style={{ flex: 1, height: 48, padding: 2 }}
                      >
                        <View
                          style={{
                            flex: 1,
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: radius.sm,
                            borderWidth: date === today ? 2 : 0,
                            borderColor: colors.accent,
                            backgroundColor:
                              date === selected
                                ? colors.primary
                                : marks?.daysOff.has(date)
                                  ? colors.warningSoft
                                  : "transparent",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: font.body,
                              fontWeight: "700",
                              color: date === selected ? colors.onPrimary : colors.text,
                            }}
                          >
                            {Number(date.slice(8))}
                          </Text>
                          <View
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: marks?.services.has(date)
                                ? date === selected
                                  ? colors.onPrimary
                                  : colors.accent
                                : "transparent",
                            }}
                          />
                        </View>
                      </Pressable>
                    ) : (
                      // biome-ignore lint/suspicious/noArrayIndexKey: espaços vazios antes e depois do mês
                      // O mesmo padding dos dias, para as colunas ficarem alinhadas
                      <View key={i} style={{ flex: 1, padding: 2 }} />
                    ),
                  )}
                </View>
              ))}
            </View>
          )}

          <Button variant="secondary" title="Ir para hoje" onPress={() => onSelect(today)} />
          <Button variant="ghost" title="Fechar" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

function Arrow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        width: 48,
        height: 48,
        borderRadius: radius.md,
        backgroundColor: colors.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={icon} size={28} color={colors.primaryDark} />
    </Pressable>
  );
}
