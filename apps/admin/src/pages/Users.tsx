import type { AdminUser } from "@pa/shared";
import { type FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import { fmtDateTime } from "../format";

export function Users() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    api<AdminUser[]>("/admin/users")
      .then(setUsers)
      .catch((e) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api("/admin/users", { method: "POST", body: JSON.stringify({ name, pin }) });
      setName("");
      setPin("");
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function update(id: string, body: Record<string, unknown>) {
    setError(null);
    try {
      await api(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function changePin(u: AdminUser) {
    const value = prompt(`Novo PIN de 4 dígitos para ${u.name}:`);
    if (value) void update(u.id, { pin: value });
  }

  return (
    <section>
      <div className="page-head">
        <h2>Utilizadores</h2>
      </div>
      <form className="card row form-row" onSubmit={create}>
        <input placeholder="Nome" value={name} onChange={(e) => setName(e.target.value)} required />
        <input
          placeholder="PIN (4 dígitos)"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          required
        />
        <button type="submit">Criar utilizador</button>
      </form>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Estado</th>
              <th>Última sincronização</th>
              <th>Criado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.name}</strong>
                </td>
                <td>
                  <span className={`tag ${u.active ? "ok" : "off"}`}>
                    {u.active ? "Ativo" : "Desativado"}
                  </span>
                </td>
                <td>
                  {fmtDateTime(u.lastSyncAt)}{" "}
                  {u.lastSyncStatus === "error" && <span className="tag error">erro</span>}
                </td>
                <td>{fmtDateTime(u.createdAt)}</td>
                <td className="actions">
                  <button className="link" onClick={() => changePin(u)}>
                    Mudar PIN
                  </button>
                  <button
                    className={`link ${u.active ? "danger" : ""}`}
                    onClick={() => update(u.id, { active: !u.active })}
                  >
                    {u.active ? "Desativar" : "Ativar"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
