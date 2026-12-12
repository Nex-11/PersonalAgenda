/**
 * Temas predefinidos: cada um é só três cores; o resto deriva-se em theme.ts.
 * Para acrescentar um tema basta juntar uma linha a THEMES.
 */
export type Theme = {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
};

export const THEMES: Theme[] = [
  {
    id: "azul-vermelho",
    name: "Azul e vermelho",
    primary: "#03203D",
    secondary: "#639CC5",
    accent: "#EB2F33",
  },
  {
    id: "azul-amarelo",
    name: "Azul e amarelo",
    primary: "#0B5394",
    secondary: "#FFFFFF",
    accent: "#FFD500",
  },
  {
    id: "noite-laranja",
    name: "Noite e laranja",
    primary: "#101B23",
    secondary: "#CCEBED",
    accent: "#FF542B",
  },
  {
    id: "grafite-cobre",
    name: "Grafite e cobre",
    primary: "#242329",
    secondary: "#BECFD4",
    accent: "#DF855D",
  },
  {
    id: "baunilha-vinho",
    name: "Baunilha e vinho",
    primary: "#F2DA91",
    secondary: "#402A27",
    accent: "#A2213A",
  },
  {
    id: "creme-azul",
    name: "Creme e azul",
    primary: "#F0EBDA",
    secondary: "#253FA4",
    accent: "#E94643",
  },
  {
    id: "verde-garrafa",
    name: "Verde garrafa",
    primary: "#0F372B",
    secondary: "#EFE7DA",
    accent: "#E8392B",
  },
  {
    id: "areia-terracota",
    name: "Areia e terracota",
    primary: "#DFBFA0",
    secondary: "#7A3E26",
    accent: "#0C45B0",
  },
];

const KEY = "pa-theme";

export function currentTheme(): Theme {
  const id = globalThis.localStorage?.getItem(KEY);
  return THEMES.find((t) => t.id === id) ?? THEMES[0]!;
}

/** As cores são lidas no arranque, por isso mudar de tema recarrega a app. */
export function applyTheme(id: string) {
  localStorage.setItem(KEY, id);
  window.location.reload();
}

const channels = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** Mistura `hex` com `other`; `amount` = quanto de `other` (0 a 1). */
export function mix(hex: string, other: string, amount: number): string {
  const b = channels(other);
  return `#${channels(hex)
    .map((v, i) =>
      Math.round(v + (b[i]! - v) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** Luminância relativa (WCAG), para escolher texto claro ou escuro. */
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Rácio de contraste WCAG entre duas cores (1 a 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}
