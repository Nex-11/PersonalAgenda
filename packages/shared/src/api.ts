import { z } from "zod";

// ---------- Auth do motorista ----------
export const pin = z.string().regex(/^\d{4}$/, "O PIN tem 4 dígitos");

export const pinLoginRequest = z.object({ pin });
export const tokenResponse = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: z.object({ id: z.string(), name: z.string() }),
});
export type TokenResponse = z.infer<typeof tokenResponse>;
export const refreshRequest = z.object({ refreshToken: z.string().min(10) });

// ---------- Back office ----------
export const adminLoginRequest = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});
export const adminLoginResponse = z.object({ token: z.string() });

export const adminUser = z.object({
  id: z.string(),
  name: z.string(),
  active: z.boolean(),
  createdAt: z.string(),
  lastSyncAt: z.string().nullable(),
  lastSyncStatus: z.enum(["ok", "error"]).nullable(),
});
export type AdminUser = z.infer<typeof adminUser>;

export const createUserRequest = z.object({ name: z.string().trim().min(1).max(80), pin });
export const updateUserRequest = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  pin: pin.optional(),
  active: z.boolean().optional(),
});

export const syncLogEntry = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  userName: z.string().nullable(),
  direction: z.enum(["push", "pull"]),
  status: z.enum(["ok", "error"]),
  itemCount: z.number().int(),
  error: z.string().nullable(),
  createdAt: z.string(),
});
export type SyncLogEntry = z.infer<typeof syncLogEntry>;

export const apiError = z.object({ error: z.string(), details: z.unknown().optional() });

export const adminNotification = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  level: z.enum(["info", "error"]),
  title: z.string(),
  body: z.string(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type AdminNotification = z.infer<typeof adminNotification>;
