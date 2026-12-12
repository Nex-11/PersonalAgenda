import { router, usePathname } from "expo-router";
import { useRef } from "react";
import type { GestureResponderEvent } from "react-native";

/** Ecrãs da barra de tabs, pela ordem em que lá aparecem. */
const TABS = ["/", "/agenda", "/definicoes"] as const;
/** Deslocação mínima do dedo para contar como mudança de ecrã */
const MIN_DISTANCE = 60;

/** Deslizar o dedo para os lados muda de tab; o gesto vertical continua a fazer scroll. */
export function useSwipeTabs() {
  const pathname = usePathname();
  const start = useRef<{ x: number; y: number } | null>(null);

  return {
    onTouchStart(e: GestureResponderEvent) {
      // Na web isto é o TouchEvent do browser: as coordenadas estão em cada toque
      const { touches } = e.nativeEvent;
      const touch = touches[0];
      // Um modal (calendário) é desenhado fora deste elemento: os toques nele não contam
      const inside = (e.currentTarget as unknown as Node).contains(e.target as unknown as Node);
      start.current =
        inside && touch && touches.length === 1 ? { x: touch.pageX, y: touch.pageY } : null;
    },
    onTouchEnd(e: GestureResponderEvent) {
      const from = start.current;
      start.current = null;
      const touch = e.nativeEvent.changedTouches[0];
      if (!from || !touch) return;
      const dx = touch.pageX - from.x;
      const dy = touch.pageY - from.y;
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      // Dedo para a esquerda avança, para a direita recua; nas pontas não acontece nada
      const current = TABS.indexOf(pathname as (typeof TABS)[number]);
      const next = TABS[current + (dx < 0 ? 1 : -1)];
      if (current >= 0 && next) router.navigate(next);
    },
  };
}
