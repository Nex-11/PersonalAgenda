import { useState } from "react";
import { auth } from "./api";
import { Login } from "./pages/Login";
import { Notifications, useUnreadCount } from "./pages/Notifications";
import { SyncLogs } from "./pages/SyncLogs";
import { Users } from "./pages/Users";

type Page = "users" | "sync" | "notifications";

export function App() {
  const [token, setToken] = useState(auth.token);
  const [page, setPage] = useState<Page>("notifications");
  const unread = useUnreadCount(!!token);

  if (!token) return <Login onLogin={(t) => (auth.set(t), setToken(t))} />;

  return (
    <div className="layout">
      <header>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            A
          </span>
          <span>
            Agenda
            <small>Back office</small>
          </span>
        </div>
        <nav>
          <button
            className={page === "notifications" ? "active" : ""}
            onClick={() => setPage("notifications")}
          >
            Notificações {unread > 0 && <span className="badge">{unread}</span>}
          </button>
          <button className={page === "users" ? "active" : ""} onClick={() => setPage("users")}>
            Utilizadores
          </button>
          <button className={page === "sync" ? "active" : ""} onClick={() => setPage("sync")}>
            Sincronizações
          </button>
        </nav>
        <button className="link" onClick={() => (auth.set(null), setToken(null))}>
          Sair
        </button>
      </header>
      <main>
        {page === "users" && <Users />}
        {page === "sync" && <SyncLogs />}
        {page === "notifications" && <Notifications />}
      </main>
    </div>
  );
}
