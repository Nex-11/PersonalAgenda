import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { monthDays, shortHours } from "@/components/hours";
import { useTabBar } from "@/components/tabbar";
import { colors, font, radius, space } from "@/components/theme";
import { currentTheme } from "@/components/themes";
import { Icon, type IconName } from "@/components/ui";
import { session } from "@/lib/auth";
import {
  todayLocal,
  useBuses,
  useColleagues,
  useHours,
  useRoutes,
  useScheduleBlocks,
  useServices,
} from "@/lib/hooks";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Página "Configurações": um cartão por configuração, cada uma com o seu ecrã. */
export default function Settings() {
  const blocks = useScheduleBlocks();
  const buses = useBuses();
  const colleagues = useColleagues();
  const routes = useRoutes();
  const tabBar = useTabBar();
  const services = useServices().filter((s) => !s.removed);
  const month = useHours(monthDays(todayLocal()));
  const monthMs = month.reduce((total, d) => total + d.normal + d.extra, 0);
  const days = new Set(blocks.map((b) => b.weekday)).size;

  return (
    <ScrollView
      contentContainerStyle={{
        padding: space.md,
        paddingTop: space.sm,
        paddingBottom: tabBar.space + space.lg,
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: space.md,
      }}
    >
      <Tile
        icon="bar-chart-outline"
        title="Horas"
        detail={`${shortHours(monthMs)} este mês`}
        onPress={() => router.push("/config/horas")}
      />
      <Tile
        icon="time-outline"
        title="Horários"
        detail={count(days, "dia", "dias")}
        onPress={() => router.push("/config/horarios")}
      />
      <Tile
        icon="construct-outline"
        title="Serviços"
        detail={count(services.length, "tipo", "tipos")}
        onPress={() => router.push("/config/servicos")}
      />
      <Tile
        icon="bus-outline"
        title="Autocarros"
        detail={count(buses.length, "autocarro", "autocarros")}
        onPress={() => router.push("/config/autocarros")}
      />
      <Tile
        icon="people-outline"
        title="Colegas"
        detail={count(colleagues.length, "colega", "colegas")}
        onPress={() => router.push("/config/colegas")}
      />
      <Tile
        icon="trail-sign-outline"
        title="Carreiras"
        detail={count(routes.length, "carreira", "carreiras")}
        onPress={() => router.push("/config/carreiras")}
      />
      <Tile
        icon="color-palette-outline"
        title="Temas"
        detail={currentTheme().name}
        onPress={() => router.push("/config/temas")}
      />
      <Tile
        icon="person-circle-outline"
        title="Conta"
        detail={session.user?.name ?? ""}
        onPress={() => router.push("/config/conta")}
      />
    </ScrollView>
  );
}

function Tile({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: IconName;
  title: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}`}
      onPress={onPress}
      style={({ pressed }) => ({
        width: "47.8%",
        aspectRatio: 1,
        borderRadius: radius.lg,
        borderWidth: 1.5,
        borderColor: colors.secondary,
        backgroundColor: pressed ? colors.primarySoft : colors.card,
        padding: space.md,
        justifyContent: "space-between",
      })}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: radius.md,
          backgroundColor: colors.accent,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} size={32} color={colors.onAccent} />
      </View>
      <View>
        <Text style={{ fontSize: font.body, fontWeight: "800", color: colors.text }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontSize: font.small, color: colors.muted }}>
          {detail}
        </Text>
      </View>
    </Pressable>
  );
}
