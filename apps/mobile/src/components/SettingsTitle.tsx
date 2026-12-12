import { useRef } from "react";
import { Text, type TextStyle } from "react-native";
import { devMode } from "@/lib/devMode";

const TAPS = 7;
const MAX_GAP_MS = 1500;

/** Título do separador "Configurações"; 7 toques seguidos ligam ou desligam o botão DEV. */
export function SettingsTitle({ title, style }: { title: string; style: TextStyle }) {
  const taps = useRef({ count: 0, last: 0 });

  function press() {
    const now = Date.now();
    const count = now - taps.current.last > MAX_GAP_MS ? 1 : taps.current.count + 1;
    taps.current = { count: count % TAPS, last: now };
    if (count === TAPS) devMode.toggle();
  }

  return (
    <Text accessibilityRole="header" onPress={press} style={[style, { userSelect: "none" }]}>
      {title}
    </Text>
  );
}
