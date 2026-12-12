import type { TokenResponse } from "@pa/shared";

/**
 * Sessão do motorista:
 *  - refresh token (meses) guardado em localStorage → a app abre sempre sem pedir PIN
 *  - access token (15 min) só em memória, renovado quando expira
 */
const REFRESH_KEY = "pa-refresh-token";
const USER_KEY = "pa-user";

export type SessionUser = { id: string; name: string };

let accessToken: string | null = null;
const listeners = new Set<() => void>();

export const session = {
  get refreshToken() {
    return localStorage.getItem(REFRESH_KEY);
  },
  get user(): SessionUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  },
  get accessToken() {
    return accessToken;
  },
  store(res: TokenResponse) {
    accessToken = res.accessToken;
    localStorage.setItem(REFRESH_KEY, res.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    listeners.forEach((l) => l());
  },
  clear() {
    accessToken = null;
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    listeners.forEach((l) => l());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
