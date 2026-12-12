import type { SyncLogEntry } from "@pa/shared";
import { useEffect, useState } from "react";
import { api } from "../api";
import { fmtDateTime } from "../format";

export function SyncLogs() {
  const [logs, setLogs] = useState<SyncLogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    api<SyncLogEntry[]>("/admin/sync-logs?limit=200")
      .then(setLogs)
      .catch((e) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);

  return (
    <section>
      <div className="page-head">
        <h2>Sincronizações</h2>
        <button className="link" onClick={load}>
          Atualizar
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Quando</th>
              <th>Utilizador</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Registos</th>
              <th>Erro</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="num">{fmtDateTime(l.createdAt)}</td>
                <td>{l.userName ?? "—"}</td>
                <td>{l.direction === "push" ? "Envio" : "Receção"}</td>
                <td>
                  <span className={`tag ${l.status}`}>{l.status === "ok" ? "OK" : "Erro"}</span>
                </td>
                <td className="num">{l.itemCount}</td>
                <td className="pre">{l.error ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
