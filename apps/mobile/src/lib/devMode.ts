/** Ferramentas de teste escondidas: 7 toques no título "Configurações" mostram (ou escondem) o botão DEV. */
const KEY = "pa.devTools";
const listeners = new Set<() => void>();

export const devMode = {
  get: () => localStorage.getItem(KEY) === "1",
  toggle() {
    if (devMode.get()) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "1");
    listeners.forEach((l) => l());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
