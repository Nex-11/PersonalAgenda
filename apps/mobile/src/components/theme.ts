/**
 * Tema da app do motorista (usada em iPhone, segue os padrões do iOS): minimalista, mas pensado para usar com pressa,
 * ao sol e com uma mão. Fundo agrupado do iOS, texto preto, azul escuro, azul claro e vermelho.
 * O azul claro leva sempre texto escuro por cima. Branco sobre o vermelho do tema fica ligeiramente abaixo
 * de AA para texto pequeno (4.2), por isso só com letras a negrito; o resto passa WCAG AA.
 */
import { contrast, currentTheme, luminance, mix } from "./themes";

const theme = currentTheme();
/**
 * Com uma principal clara (creme, areia…) ela passa a ser o fundo da app, e a secundária, que é escura,
 * fica com os botões, ligações e superfícies escuras. Com uma principal escura, é ao contrário.
 */
const light = luminance(theme.primary) > 0.4;
const action = light ? theme.secondary : theme.primary;
const dark = mix(action, "#000000", 0.3);
/** Uma secundária quase branca desaparecia sobre os cartões: usa-se um tom suave da principal */
const secondary = light
  ? theme.primary
  : luminance(theme.secondary) > 0.85
    ? mix(action, "#FFFFFF", 0.86)
    : theme.secondary;

export const colors = {
  /** Principal: ações, seleção, ligações */
  primary: action,
  primaryDark: dark,
  /** Secundária: botões secundários e contornos de destaque */
  secondary,
  /** Terciária: realces (tab ativa, ícones, serviço em curso) */
  accent: theme.accent,
  onAccent: contrast(theme.accent, "#FFFFFF") >= 3 ? "#FFFFFF" : dark,
  /** Ícone sobre a principal: o realce, se se vir bem; senão branco */
  onPrimaryIcon: contrast(theme.accent, action) >= 2.8 ? theme.accent : "#FFFFFF",
  /** Fundo suave do destaque (chips selecionados, realces) */
  primarySoft: mix(action, "#FFFFFF", 0.89),
  danger: "#C4161C",
  dangerSoft: "#FDE7E9",
  success: "#1E7A32",
  successSoft: "#E4F5E8",
  warning: "#9A4D00",
  warningSoft: "#FDF1E2",
  /** Texto principal (quase preto) */
  text: "#000000",
  muted: light ? "#43434A" : "#5C5C61",
  /** Linhas e contornos discretos */
  border: "#E5E5EA",
  /** Contorno de campos de texto (mais forte, para se verem ao sol) */
  inputBorder: "#D1D1D6",
  /** Fundo agrupado do iOS */
  bg: light ? theme.primary : "#F2F2F7",
  card: "#FFFFFF",
  /** Superfície azul escura (serviço em curso) */
  ink: action,
  inkMuted: mix(action, "#FFFFFF", 0.75),
  /** Ponto "a decorrer" sobre a superfície azul */
  live: theme.accent,
  onPrimary: "#FFFFFF",
};

export const font = { small: 16, body: 19, large: 23, title: 28, huge: 40 };
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 10, md: 14, lg: 14, pill: 999 };
/** Altura mínima de qualquer coisa tocável */
export const touch = 56;

/** Cor de cada tipo de serviço; todas com contraste AA para texto branco. */
export const EVENT_COLORS: Record<string, string> = {
  garagem: "#4A5361",
  carreira: "#1E7B45",
  substituicao: "#2B6A96",
  troca: "#6D3FD6",
  recolha: "#0E7268",
  entrega: "#A85A00",
  outro: "#6B7078",
};

const CUSTOM_COLORS = ["#8A3FA0", "#9C3D54", "#4F6B1F", "#2F5D8C", "#7A5230", "#4A5361"];

/** Cor de um tipo de serviço: a de origem, ou uma fixa para cada tipo criado pelo motorista. */
export function serviceColor(key: string): string {
  const sum = [...key].reduce((t, c) => t + c.charCodeAt(0), 0);
  return EVENT_COLORS[key] ?? CUSTOM_COLORS[sum % CUSTOM_COLORS.length]!;
}
