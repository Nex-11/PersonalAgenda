/** Ponte pequena para o repo pedir sync sem import circular com o motor de sincronização. */
let handler: (() => void) | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

export function onSyncRequested(fn: () => void) {
  handler = fn;
}

/** Pede uma sincronização daqui a 2 s (agrupa várias escritas seguidas). */
export function requestSync() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => handler?.(), 2000);
}
