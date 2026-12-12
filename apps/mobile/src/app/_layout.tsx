import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, usePathname } from "expo-router";
// Stack em JavaScript: o nativo não anima na web
import Stack from "expo-router/js-stack";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Pressable, Text } from "react-native";
import { DevButton } from "@/components/DevButton";
import { DialogHost } from "@/components/DialogHost";
import { LockScreen } from "@/components/LockScreen";
import { colors, font } from "@/components/theme";
import { useDevTools, useLocked, useSession } from "@/lib/hooks";
import { startSyncLoop } from "@/lib/sync";

export default function RootLayout() {
  const refreshToken = useSession();
  const pathname = usePathname();
  const devTools = useDevTools();
  const locked = useLocked();

  useEffect(() => {
    if (refreshToken) startSyncLoop();
  }, [refreshToken]);

  if (!refreshToken && pathname !== "/login") return <Redirect href="/login" />;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerTintColor: colors.text,
          headerTitleStyle: { fontSize: font.body, fontWeight: "700" },
          headerTitleAlign: "center",
          // Na web o cartão cresce com o conteúdo e o body não faz scroll: limitar à altura do ecrã
          cardStyle: { backgroundColor: colors.bg, flex: 1, minHeight: 0 },
          // O ecrã novo entra pela direita e sai por onde entrou
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen
          name="evento/[id]"
          options={{ title: "Serviço", presentation: "card", headerLeft: () => <BackButton /> }}
        />
        {(
          [
            ["config/horas", "Horas"],
            ["config/temas", "Temas"],
            ["config/servicos", "Serviços"],
            ["config/horarios", "Horários"],
            ["config/autocarros", "Autocarros"],
            ["config/colegas", "Colegas"],
            ["config/carreiras", "Carreiras"],
            ["config/conta", "Conta"],
          ] as const
        ).map(([name, title]) => (
          <Stack.Screen
            key={name}
            name={name}
            options={{ title, headerLeft: () => <BackButton /> }}
          />
        ))}
        <Stack.Screen
          name="dev"
          options={{ title: "Desenvolvimento", headerLeft: () => <BackButton /> }}
        />
      </Stack>
      {locked && <LockScreen />}
      <DialogHost />
      {devTools && refreshToken && pathname !== "/dev" && <DevButton />}
    </>
  );
}

/** Aberto diretamente (sem histórico), volta ao ecrã "Hoje". */
function BackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      style={{ flexDirection: "row", alignItems: "center", minHeight: 44, paddingRight: 12 }}
    >
      <Ionicons name="chevron-back" size={34} color={colors.primary} />
      <Text style={{ fontSize: font.body, color: colors.primary, marginLeft: -4 }}>Voltar</Text>
    </Pressable>
  );
}
