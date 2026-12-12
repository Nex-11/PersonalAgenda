import type { AdminNotification } from "@pa/shared";
import { useEffect, useState } from "react";
import { api } from "../api";
import { fmtDateTime } from "../format";

type Res = { unread: number; items: AdminNotification[] };

/** Contador de não lidas para o menu, atualizado a cada minuto. */
export function useUnreadCount(enabled: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const tick = () =>
      api<Res>("/admin/notifications?limit=1")
        .then((r) => setN(r.unread))
        .catch(() => {});
    tick();
    const id = setInterval(tick, 60_000);
    window.addEventListener("pa:notifications-read", tick);
    return () => {
      clearInterval(id);
      window.removeEventListener("pa:notifications-read", tick);
    };
  }, [enabled]);
  return n;
}

export function Notifications() {
  const [data, setData] = useState<Res>({ unread: 0, items: [] });
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    api<Res>("/admin/notifications?limit=100")
      .then(setData)
      .catch((e) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);

  async function markRead(ids?: string[]) {
    await api("/admin/notifications/read", { method: "POST", body: JSON.stringify({ ids }) });
    window.dispatchEvent(new Event("pa:notifications-read"));
    await load();
  }

  return (
    <section>
      <div className="page-head">
        <h2>Notificações</h2>
        {data.unread > 0 && (
          <button className="link" onClick={() => markRead()}>
            Marcar todas como lidas
          </button>
        )}
      </div>
      {error && <p className="error">{error}</p>}
      {data.items.length === 0 && <p className="muted empty">Sem notificações.</p>}
      <ul className="notifications">
        {data.items.map((n) => (
          <li key={n.id} className={`card ${n.level} ${n.readAt ? "read" : ""}`}>
            <div className="row between">
              <strong>{n.title}</strong>
              <span className="muted">{fmtDateTime(n.createdAt)}</span>
            </div>
            <pre>{n.body}</pre>
            {!n.readAt && (
              <button className="link" onClick={() => markRead([n.id])}>
                Marcar como lida
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
