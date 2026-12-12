import { Tabs } from "expo-router";
import { Easing, useWindowDimensions, View } from "react-native";
import { FloatingTabBar, tabIcon } from "@/components/FloatingTabBar";
import { SettingsTitle } from "@/components/SettingsTitle";
import { colors } from "@/components/theme";
import { useSwipeTabs } from "@/components/useSwipeTabs";

export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const swipe = useSwipeTabs();
  return (
    <View style={{ flex: 1 }} {...swipe}>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          // Os ecrãs deslizam para o mesmo lado que o destaque da barra, com o mesmo ritmo
          transitionSpec: {
            animation: "timing",
            config: { duration: 280, easing: Easing.out(Easing.cubic) },
          },
          sceneStyleInterpolator: ({ current }) => ({
            sceneStyle: {
              transform: [
                {
                  translateX: current.progress.interpolate({
                    inputRange: [-1, 0, 1],
                    outputRange: [-width, 0, width],
                  }),
                },
              ],
            },
          }),
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          sceneStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleAlign: "left",
          headerTitleStyle: { fontSize: 34, fontWeight: "800", letterSpacing: -0.5 },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{ title: "Hoje", tabBarIcon: tabIcon("today-outline", "today") }}
        />
        <Tabs.Screen
          name="agenda"
          options={{
            title: "Agenda",
            tabBarIcon: tabIcon("calendar-outline", "calendar"),
          }}
        />
        <Tabs.Screen
          name="definicoes"
          options={{
            title: "Configurações",
            tabBarIcon: tabIcon("settings-outline", "settings"),
            headerTitle: () => (
              <SettingsTitle
                title="Configurações"
                style={{ fontSize: 34, fontWeight: "800", letterSpacing: -0.5, color: colors.text }}
              />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}
