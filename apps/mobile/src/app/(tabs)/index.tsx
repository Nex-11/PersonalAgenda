import { serviceOf, toLocalTime } from "@pa/shared";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { busLabel } from "@/components/BusPicker";
import { EventCard } from "@/components/EventCard";
import { ShiftCard } from "@/components/ShiftCard";
import { SyncBadge } from "@/components/SyncBadge";
import { useTabBar } from "@/components/tabbar";
import { colors, font, radius, space } from "@/components/theme";
import { Button, Empty, SectionHeader } from "@/components/ui";
import {
  todayLocal,
  useBuses,
  useEventsOfDay,
  useNow,
  useOngoingEvent,
  useServices,
} from "@/lib/hooks";
import { finishEvent } from "@/lib/repo";

const dayTitle = (date: string) => {
  const s = new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const START_HEIGHT = 72;

/** Temporizador do serviço em curso: "00h:00m:00s" */
function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(Math.floor(total / 3600))}h:${two(Math.floor(total / 60) % 60)}m:${two(total % 60)}s`;
}

export default function Today() {
  const today = todayLocal();
  const events = useEventsOfDay(today);
  const ongoing = useOngoingEvent();
  const buses = useBuses();
  const services = useServices();
  const now = useNow(1000);
  const ongoingBus = ongoing?.busId
    ? (buses.find((b) => b.id === ongoing.busId) ?? { fleetNumber: "?", plate: "?" })
    : null;

  const tabBar = useTabBar();
  // Sem serviço em curso, o botão "Começar" fica fixo acima da barra e tapa o fundo da lista
  const bottomSpace = tabBar.space + space.lg + (ongoing ? 0 : START_HEIGHT + space.sm);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: space.md, paddingTop: 0, paddingBottom: bottomSpace }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: space.sm,
            marginBottom: space.md,
          }}
        >
          <Text style={{ fontSize: font.body, fontWeight: "600", color: colors.muted }}>
            {dayTitle(today)}
          </Text>
          <SyncBadge />
        </View>

        <ShiftCard date={today} />

        {ongoing && (
          <View
            style={{
              backgroundColor: colors.ink,
              borderRadius: radius.lg,
              padding: space.lg - 4,
              marginBottom: space.md,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: colors.live,
                }}
              />
              <Text style={{ fontSize: font.small, fontWeight: "700", color: colors.inkMuted }}>
                Em curso desde as {toLocalTime(ongoing.startedAt)}
              </Text>
            </View>
            <Text
              style={{
                fontSize: font.title,
                fontWeight: "800",
                color: "#fff",
                marginTop: space.sm,
                letterSpacing: -0.3,
              }}
            >
              {serviceOf(services, ongoing).label}
            </Text>
            <Text
              style={{
                fontSize: font.small,
                fontWeight: "600",
                color: colors.inkMuted,
                marginTop: space.md,
              }}
            >
              Tempo de serviço
            </Text>
            <Text
              accessibilityLabel={`Duração ${formatElapsed(now - new Date(ongoing.startedAt).getTime())}`}
              style={{
                fontSize: 42,
                lineHeight: 52,
                fontWeight: "800",
                color: "#fff",
                fontVariant: ["tabular-nums"],
                letterSpacing: -1,
              }}
            >
              {formatElapsed(now - new Date(ongoing.startedAt).getTime())}
            </Text>
            {ongoingBus && (
              <Text style={{ fontSize: font.body, color: colors.inkMuted, marginTop: 2 }}>
                Autocarro {busLabel(ongoingBus)}
              </Text>
            )}
            <View style={{ gap: space.sm, marginTop: space.lg - 4 }}>
              <Button
                big
                variant="danger"
                icon="stop-circle-outline"
                title="Terminar serviço"
                onPress={() => finishEvent(ongoing.id)}
              />
              <Button
                variant="onDark"
                icon="create-outline"
                title="Editar / notas"
                onPress={() =>
                  router.push({ pathname: "/evento/[id]", params: { id: ongoing.id } })
                }
              />
            </View>
          </View>
        )}

        <SectionHeader
          title="Serviços de hoje"
          right={
            events.length > 0 ? (
              <Text style={{ fontSize: font.small, color: colors.muted, fontWeight: "600" }}>
                {events.length} {events.length === 1 ? "registo" : "registos"}
              </Text>
            ) : null
          }
        />
        {events.length === 0 && (
          <Empty icon="clipboard-outline" text="Ainda não registaste nenhum serviço hoje." />
        )}
        {events.map((e) => (
          <EventCard key={e.id} event={e} />
        ))}
      </ScrollView>

      {!ongoing && (
        <Button
          big
          icon="play-circle-outline"
          title="Começar serviço"
          onPress={() => router.push({ pathname: "/evento/[id]", params: { id: "novo" } })}
          style={{
            position: "absolute",
            left: space.md,
            right: space.md,
            bottom: tabBar.space + space.sm + 4,
            minHeight: START_HEIGHT,
            boxShadow: "0 8px 24px rgba(3, 32, 61, 0.32)",
          }}
        />
      )}
    </View>
  );
}
