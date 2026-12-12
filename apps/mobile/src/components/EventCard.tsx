import { type AgendaEvent, formatDuration, serviceOf, toLocalTime } from "@pa/shared";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import type { Local } from "@/lib/db";
import { useBuses, useColleagues, useRoutes, useServices } from "@/lib/hooks";
import { busLabel } from "./BusPicker";
import { colors, font, radius, serviceColor, space } from "./theme";
import { Icon } from "./ui";

/** Um serviço na lista do dia: tipo, horas e duração em cima; cada dado com o seu nome por baixo. */
export function EventCard({ event }: { event: Local<AgendaEvent> }) {
  const buses = useBuses();
  const routes = useRoutes();
  const colleagues = useColleagues();
  const bus = buses.find((b) => b.id === event.busId);
  const swap = buses.find((b) => b.id === event.swapBusId);
  const route = routes.find((r) => r.id === event.routeId);
  const colleague = colleagues.find((c) => c.id === event.colleagueId);
  const meta = serviceOf(useServices(), event);
  const color = serviceColor(meta.key);

  const details = [
    route && { label: "Carreira", value: route.code },
    colleague && { label: "Colega", value: colleague.name },
    swap && { label: "Entreguei", value: busLabel(swap) },
    bus && { label: swap ? "Recebi" : "Autocarro", value: busLabel(bus) },
    event.location && { label: "Local", value: event.location },
  ].filter((d) => !!d);
  const duration = event.endedAt
    ? formatDuration(new Date(event.endedAt).getTime() - new Date(event.startedAt).getTime())
    : null;
  const start = toLocalTime(event.startedAt);
  const end = event.endedAt ? toLocalTime(event.endedAt) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${meta.label}, das ${start} ${end ? `às ${end}` : ", em curso"}. Tocar para editar`}
      onPress={() => router.push({ pathname: "/evento/[id]", params: { id: event.id } })}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.bg : colors.card,
        borderRadius: radius.lg,
        borderWidth: event._rejected ? 1.5 : 0,
        borderColor: colors.danger,
        padding: space.md,
        gap: space.sm + 4,
        marginBottom: space.sm + 2,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color }} />
        <Text style={{ flex: 1, fontSize: font.body, fontWeight: "800", color: colors.text }}>
          {meta.label}
        </Text>
        <Icon name="chevron-forward" size={22} color={colors.muted} />
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        <Text
          style={{
            flex: 1,
            fontSize: font.large,
            fontWeight: "800",
            color: colors.text,
            fontVariant: ["tabular-nums"],
          }}
        >
          {start} → {end ?? "…"}
        </Text>
        <View
          style={{
            backgroundColor: colors.primarySoft,
            borderRadius: radius.pill,
            paddingHorizontal: space.sm + 4,
            paddingVertical: space.xs,
          }}
        >
          <Text style={{ fontSize: font.small, fontWeight: "700", color: colors.primaryDark }}>
            {duration ?? "Em curso"}
          </Text>
        </View>
      </View>

      {details.length > 0 && (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingTop: space.sm + 4,
            gap: space.xs + 2,
          }}
        >
          {details.map((d) => (
            <View key={d.label} style={{ flexDirection: "row", gap: space.sm }}>
              <Text style={{ width: 96, fontSize: font.small, color: colors.muted }}>
                {d.label}
              </Text>
              <Text
                style={{ flex: 1, fontSize: font.small, fontWeight: "700", color: colors.text }}
              >
                {d.value}
              </Text>
            </View>
          ))}
        </View>
      )}

      {event.notes ? (
        <View
          style={{ backgroundColor: colors.bg, borderRadius: radius.sm, padding: space.sm + 2 }}
        >
          <Text style={{ fontSize: font.small, color: colors.muted, fontWeight: "600" }}>
            Notas
          </Text>
          <Text
            style={{ fontSize: font.small, color: colors.text, lineHeight: 22 }}
            numberOfLines={2}
          >
            {event.notes}
          </Text>
        </View>
      ) : null}
      {event._rejected ? (
        <Text style={{ fontSize: font.small, color: colors.danger }}>
          Não foi possível guardar no servidor: {event._rejected}
        </Text>
      ) : null}
    </Pressable>
  );
}
