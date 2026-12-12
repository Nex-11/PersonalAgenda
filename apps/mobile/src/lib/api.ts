import type { TokenResponse } from "@pa/shared";
import { session } from "./auth";

/** Em produção a API está no mesmo domínio (/api). Em dev, aponta para a API local. */
const BASE = process.env.EXPO_PUBLIC_API_URL ?? "/api";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
/** Sem rede / servidor inacessível — não é um erro "real", tenta-se mais tarde. */
export class OfflineError extends Error {}

async function raw<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("content-type", "application/json");
  if (token) headers.set("authorization", `Bearer ${token}`);
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { ...init, headers });
  } catch {
    throw new OfflineError("Sem ligação");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new HttpError(res.status, (data as { error?: string }).error ?? `Erro ${res.status}`);
  return data as T;
}

export async function loginWithPin(pin: string) {
  const res = await raw<TokenResponse>("/auth/pin", {
    method: "POST",
    body: JSON.stringify({ pin }),
  });
  session.store(res);
  return res;
}

let refreshing: Promise<void> | null = null;
async function refresh() {
  const rt = session.refreshToken;
  if (!rt) throw new HttpError(401, "Sem sessão");
  refreshing ??= raw<TokenResponse>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken: rt }),
  })
    .then((res) => session.store(res))
    .catch((err) => {
      if (err instanceof HttpError && err.status === 401) session.clear();
      throw err;
    })
    .finally(() => (refreshing = null));
  return refreshing;
}

/** Pedido autenticado: renova o access token sozinho quando expira. */
export async function authed<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!session.accessToken) await refresh();
  try {
    return await raw<T>(path, init, session.accessToken);
  } catch (err) {
    if (err instanceof HttpError && err.status === 401) {
      await refresh();
      return raw<T>(path, init, session.accessToken);
    }
    throw err;
  }
}
