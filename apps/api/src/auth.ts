import { createHash, createHmac, randomBytes } from "node:crypto";

/** Hash determinístico do PIN: permite encontrar o utilizador só pelo PIN e garantir unicidade. */
export function hashPin(pin: string, pepper: string): string {
  return createHmac("sha256", pepper).update(pin).digest("hex");
}

export function newRefreshToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: sha256(token) };
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export type AccessClaims = { sub: string; kind: "driver" | "admin"; name?: string };
