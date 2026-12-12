import { DAY_OFF_LABELS, DAY_OFF_REASONS } from "@pa/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { CalendarModal } from "@/components/CalendarModal";
import { EventCard } from "@/components/EventCard";
import { OvertimeCard } from "@/components/OvertimeCard";
import { ShiftCard } from "@/components/ShiftCard";
import { useTabBar } from "@/components/tabbar";
import { colors, font, radius, space, touch } from "@/components/theme";
import { addDays } from "@/components/time";
import { Button, Chip, Empty, Icon, type IconName, SectionHeader } from "@/components/ui";
import { todayLocal, useDayShift, useEventsOfDay } from "@/lib/hooks";
import { deleteDayOff, saveDayOff } from "@/lib/repo";

export default function Agenda() {
  const [date, setDate] = useState(todayLocal());
  const events = useEventsOfDay(date);
  const { dayOff } = useDayShift(date);
  const [choosingOff, setChoosingOff] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const isToday = date === todayLocal();
  const d = new Date(`${date}T12:00:00Z`);
  const weekday = d.toLocaleDateString("pt-PT", { weekday: "long" });
  const dayMonth = d.toLocaleDateString("pt-PT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const tabBar = useTabBar();

  return (
    <ScrollView
      contentContainerStyle={{
        padding: space.md,
        paddingTop: 0,
        paddingBottom: tabBar.space + space.lg,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.card,
          borderRadius: radius.lg,
          // Sem padding no cartão: a zona do meio ocupa-o todo e abre o calendário
          paddingHorizontal: space.sm,
          marginBottom: space.md,
        }}
      >
        <NavButton
          icon="chevron-back"
          label="Dia anterior"
          onPress={() => setDate(addDays(date, -1))}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${weekday}, ${dayMonth}. Escolher outro dia no calendário`}
          onPress={() => setCalendarOpen(true)}
          style={({ pressed }) => ({
            flex: 1,
            alignSelf: "stretch",
            minHeight: touch + space.md,
            paddingVertical: space.sm,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? colors.primarySoft : "transparent",
          })}
        >
          <Text
            style={{
              fontSize: font.large,
              fontWeight: "800",
              color: colors.text,
              textTransform: "capitalize",
            }}
          >
            {weekday}
          </Text>

          <Text style={{ fontSize: font.small, color: colors.muted, fontWeight: "600" }}>
            {dayMonth}
          </Text>
        </Pressable>
        <NavButton
          icon="chevron-forward"
          label="Dia seguinte"
          onPress={() => setDate(addDays(date, 1))}
        />
      </View>
      {calendarOpen && (
        <CalendarModal
          selected={date}
          onSelect={(d) => (setDate(d), setCalendarOpen(false))}
          onClose={() => setCalendarOpen(false)}
        />
      )}
      {!isToday && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setDate(todayLocal())}
          style={{
            alignSelf: "center",
            flexDirection: "row",
            alignItems: "center",
            gap: space.xs,
            minHeight: 44,
            paddingHorizontal: space.md,
            borderRadius: radius.pill,
            backgroundColor: colors.primarySoft,
            marginTop: -space.sm,
            marginBottom: space.md,
          }}
        >
          <Icon name="today" size={20} color={colors.primaryDark} />
          <Text style={{ fontSize: font.small, fontWeight: "700", color: colors.primaryDark }}>
            Hoje
          </Text>
        </Pressable>
      )}

      <ShiftCard date={date} />
      <OvertimeCard date={date} dayLabel="Dia" />

      {dayOff ? (
        <Button
          variant="ghost"
          icon="briefcase-outline"
          title="Afinal trabalhei neste dia"
          onPress={() => deleteDayOff(dayOff.id)}
        />
      ) : choosingOff ? (
        <View>
          <Text style={{ fontSize: font.small, fontWeight: "600", color: colors.muted }}>
            Que tipo de dia?
          </Text>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: space.sm,
              marginTop: space.sm,
            }}
          >
            {DAY_OFF_REASONS.map((r) => (
              <Chip
                key={r}
                label={DAY_OFF_LABELS[r]}
                active={false}
                color={colors.warning}
                style={{ flexGrow: 1, flexBasis: "45%" }}
                onPress={() => (saveDayOff({ date, reason: r, note: null }), setChoosingOff(false))}
              />
            ))}
          </View>
          <Button
            variant="ghost"
            title="Cancelar"
            onPress={() => setChoosingOff(false)}
            style={{ marginTop: space.sm }}
          />
        </View>
      ) : (
        <Button
          variant="ghost"
          icon="sunny-outline"
          title="Marcar folga / férias / baixa"
          onPress={() => setChoosingOff(true)}
        />
      )}

      <SectionHeader title="Serviços" />
      {events.length === 0 && (
        <Empty icon="clipboard-outline" text="Sem serviços registados neste dia." />
      )}
      {events.map((e) => (
        <EventCard key={e.id} event={e} />
      ))}
      <Button
        icon="add"
        title="Registar serviço neste dia"
        onPress={() =>
          router.push({ pathname: "/evento/[id]", params: { id: "novo", past: "1", date } })
        }
        style={{ marginTop: space.sm }}
      />
    </ScrollView>
  );
}

function NavButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: touch,
        height: touch,
        borderRadius: radius.md,
        backgroundColor: pressed ? colors.primarySoft : colors.bg,
        alignItems: "center",
        justifyContent: "center",
      })}
    >
      <Icon name={icon} size={32} color={colors.primaryDark} />
    </Pressable>
  );
}
