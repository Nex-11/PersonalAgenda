import { type FormEvent, useState } from "react";
import { api } from "../api";

export function Login({ onLogin }: { onLogin: (token: string) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const { token } = await api<{ token: string }>("/admin/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      onLogin(token);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form className="card login" onSubmit={submit}>
      <span className="brand-mark" aria-hidden="true">
        A
      </span>
      <h1>Back office</h1>
      <p>Agenda do Motorista</p>
      <label>
        Utilizador
        <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
      </label>
      <label>
        Palavra-passe
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit">Entrar</button>
    </form>
  );
}
