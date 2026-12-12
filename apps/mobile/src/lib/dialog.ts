/** Avisos e confirmações dentro da app (os do browser mostram o endereço e não seguem o design). */

export type Dialog = {
  message: string;
  /** Sem `confirmLabel` é só um aviso com "OK" */
  confirmLabel?: string;
  danger?: boolean;
  close: (ok: boolean) => void;
};

let queue: Dialog[] = [];
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};

export const subscribeDialogs = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const currentDialog = () => queue[0] ?? null;

function open(dialog: Omit<Dialog, "close">): Promise<boolean> {
  return new Promise((resolve) => {
    const entry: Dialog = {
      ...dialog,
      close: (ok) => {
        queue = queue.filter((d) => d !== entry);
        emit();
        resolve(ok);
      },
    };
    queue = [...queue, entry];
    emit();
  });
}

export function notify(message: string): void {
  void open({ message });
}

export function confirmAction(
  message: string,
  options: { confirmLabel?: string; danger?: boolean } = {},
): Promise<boolean> {
  return open({ message, confirmLabel: options.confirmLabel ?? "Sim", danger: options.danger });
}
