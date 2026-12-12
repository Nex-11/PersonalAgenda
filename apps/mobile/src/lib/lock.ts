/**
 * Bloqueio por inatividade: passados 5 minutos sem tocar na app (aberta, em segundo plano ou fechada)
 * pede o PIN ou o Face ID. É só um bloqueio do ecrã; a sessão e a sincronização continuam.
 */
import { session } from "./auth";
import { faceId } from "./faceid";

const TIMEOUT_MS = 5 * 60_000;
const ACTIVE_KEY = "pa-last-active";
/** Resumo do PIN, para se poder desbloquear sem rede */
const PIN_KEY = "pa-pin-check";

type PinCheck = { salt: string; hash: string };

let locked = false;
const listeners = new Set<() => void>();
function setLocked(value: boolean) {
  if (locked === value) return;
  locked = value;
  for (const l of listeners) l();
}

const touch = () => localStorage.setItem(ACTIVE_KEY, String(Date.now()));

/** Há maneira de desbloquear? Sem isto, quem não tem rede podia ficar de fora. */
const canUnlock = () => faceId.isEnabled() || !!localStorage.getItem(PIN_KEY) || navigator.onLine;

/** Bloqueia se o tempo passou; senão, se houve atividade, recomeça a contagem. */
function check(active: boolean) {
  if (locked || !session.refreshToken) return;
  const last = Number(localStorage.getItem(ACTIVE_KEY));
  if (last && Date.now() - last > TIMEOUT_MS && canUnlock()) setLocked(true);
  else if (active || !last) touch();
}

check(false);
for (const type of ["pointerdown", "keydown", "touchend"])
  document.addEventListener(type, () => check(true), true);
// Ao sair da app a contagem começa aí; ao voltar, só se confirma quanto tempo passou
document.addEventListener("visibilitychange", () => check(document.visibilityState === "hidden"));
setInterval(() => check(false), 10_000);

session.subscribe(() => {
  if (session.refreshToken) return;
  localStorage.removeItem(PIN_KEY);
  localStorage.removeItem(ACTIVE_KEY);
  setLocked(false);
});

async function digest(salt: string, pin: string) {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return btoa(String.fromCharCode(...bytes));
}

export const lock = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
  isLocked: () => locked && !!session.refreshToken,
  unlock() {
    touch();
    setLocked(false);
  },

  /** Guardado depois de um PIN aceite pelo servidor. */
  async rememberPin(pin: string) {
    const salt = crypto.randomUUID();
    const value: PinCheck = { salt, hash: await digest(salt, pin) };
    localStorage.setItem(PIN_KEY, JSON.stringify(value));
  },

  hasPin: () => !!localStorage.getItem(PIN_KEY),

  async checkPin(pin: string): Promise<boolean> {
    const raw = localStorage.getItem(PIN_KEY);
    if (!raw) return false;
    const { salt, hash } = JSON.parse(raw) as PinCheck;
    return (await digest(salt, pin)) === hash;
  },
};
