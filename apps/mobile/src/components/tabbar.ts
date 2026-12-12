import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Altura da barra de tabs flutuante. */
export const TAB_BAR_HEIGHT = 68;

/**
 * Medidas da barra flutuante. A barra fica por cima do conteúdo, por isso cada ecrã
 * das tabs tem de deixar `space` livre no fundo.
 */
export function useTabBar() {
  const { bottom } = useSafeAreaInsets();
  /** Distância ao fundo: acima do indicador "home" do iPhone, ou uma margem pequena */
  const offset = Math.max(bottom, 12);
  return { offset, space: offset + TAB_BAR_HEIGHT };
}
