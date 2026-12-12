import {
  type AdminNotification,
  type AdminUser,
  adminLoginRequest,
  createUserRequest,
  type SyncLogEntry,
  updateUserRequest,
} from "@pa/shared";
import bcrypt from "bcryptjs";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { hashPin } from "../auth";
import { notifications, refreshTokens, syncLogs, users } from "../db/schema";
import { parseOr400 } from "./validate";

export const adminRoutes: FastifyPluginAsync = async (app) => {
  const { db, env } = app.deps;

  app.post("/login", async (req, reply) => {
    const body = parseOr400(adminLoginRequest, req.body, reply);
    if (!body) return;
    const ok =
      body.username === env.ADMIN_USERNAME &&
      (await bcrypt.compare(body.password, env.ADMIN_PASSWORD_HASH));
    if (!ok) return reply.code(401).send({ error: "Credenciais inválidas" });
    return { token: app.jwt.sign({ sub: "admin", kind: "admin" }, { expiresIn: "12h" }) };
  });

  // Tudo abaixo exige token de admin
  await app.register(async (secured) => {
    secured.addHook("preHandler", app.requireAdmin);

    secured.get("/users", async () => {
      const lastSync = db
        .select({
          userId: syncLogs.userId,
          createdAt: sql<Date>`max(${syncLogs.createdAt})`.as("last_at"),
        })
        .from(syncLogs)
        .groupBy(syncLogs.userId)
        .as("ls");
      const rows = await db
        .select({
          id: users.id,
          name: users.name,
          active: users.active,
          createdAt: users.createdAt,
          lastSyncAt: lastSync.createdAt,
        })
        .from(users)
        .leftJoin(lastSync, eq(lastSync.userId, users.id))
        .orderBy(users.name);

      const out: AdminUser[] = [];
      for (const r of rows) {
        const [last] = await db
          .select({ status: syncLogs.status })
          .from(syncLogs)
          .where(eq(syncLogs.userId, r.id))
          .orderBy(desc(syncLogs.createdAt))
          .limit(1);
        out.push({
          id: r.id,
          name: r.name,
          active: r.active,
          createdAt: r.createdAt.toISOString(),
          lastSyncAt: r.lastSyncAt ? new Date(r.lastSyncAt).toISOString() : null,
          lastSyncStatus: last?.status ?? null,
        });
      }
      return out;
    });

    secured.post("/users", async (req, reply) => {
      const body = parseOr400(createUserRequest, req.body, reply);
      if (!body) return;
      try {
        const [u] = await db
          .insert(users)
          .values({ name: body.name, pinHash: hashPin(body.pin, env.PIN_PEPPER) })
          .returning({ id: users.id });
        return reply.code(201).send(u);
      } catch (err) {
        if (isUniqueViolation(err))
          return reply
            .code(409)
            .send({ error: "Esse PIN já está a ser usado por outro utilizador" });
        throw err;
      }
    });

    secured.patch("/users/:id", async (req, reply) => {
      const { id } = z.object({ id: z.uuid() }).parse(req.params);
      const body = parseOr400(updateUserRequest, req.body, reply);
      if (!body) return;
      const set: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
      if (body.name !== undefined) set.name = body.name;
      if (body.active !== undefined) set.active = body.active;
      if (body.pin !== undefined) set.pinHash = hashPin(body.pin, env.PIN_PEPPER);
      try {
        const rows = await db
          .update(users)
          .set(set)
          .where(eq(users.id, id))
          .returning({ id: users.id });
        if (rows.length === 0) return reply.code(404).send({ error: "Utilizador não encontrado" });
      } catch (err) {
        if (isUniqueViolation(err))
          return reply
            .code(409)
            .send({ error: "Esse PIN já está a ser usado por outro utilizador" });
        throw err;
      }
      // Mudar o PIN ou desativar termina as sessões abertas
      if (body.pin !== undefined || body.active === false) {
        await db
          .update(refreshTokens)
          .set({ revokedAt: new Date() })
          .where(and(eq(refreshTokens.userId, id), isNull(refreshTokens.revokedAt)));
      }
      return { ok: true };
    });

    secured.get("/sync-logs", async (req) => {
      const q = z
        .object({
          limit: z.coerce.number().int().min(1).max(500).default(100),
          userId: z.uuid().optional(),
        })
        .parse(req.query);
      const rows = await db
        .select({
          id: syncLogs.id,
          userId: syncLogs.userId,
          userName: users.name,
          direction: syncLogs.direction,
          status: syncLogs.status,
          itemCount: syncLogs.itemCount,
          error: syncLogs.error,
          createdAt: syncLogs.createdAt,
        })
        .from(syncLogs)
        .leftJoin(users, eq(users.id, syncLogs.userId))
        .where(q.userId ? eq(syncLogs.userId, q.userId) : undefined)
        .orderBy(desc(syncLogs.createdAt))
        .limit(q.limit);
      return rows.map((r): SyncLogEntry => ({ ...r, createdAt: r.createdAt.toISOString() }));
    });

    secured.get("/notifications", async (req) => {
      const q = z
        .object({ limit: z.coerce.number().int().min(1).max(200).default(50) })
        .parse(req.query);
      const rows = await db
        .select()
        .from(notifications)
        .orderBy(desc(notifications.createdAt))
        .limit(q.limit);
      const [unread] = await db
        .select({ n: sql<number>`count(*)`.mapWith(Number) })
        .from(notifications)
        .where(isNull(notifications.readAt));
      return {
        unread: unread?.n ?? 0,
        items: rows.map(
          (r): AdminNotification => ({
            ...r,
            readAt: r.readAt?.toISOString() ?? null,
            createdAt: r.createdAt.toISOString(),
          }),
        ),
      };
    });

    secured.post("/notifications/read", async (req) => {
      const body = z.object({ ids: z.array(z.uuid()).optional() }).parse(req.body ?? {});
      const now = new Date();
      if (body.ids?.length) {
        for (const id of body.ids)
          await db.update(notifications).set({ readAt: now }).where(eq(notifications.id, id));
      } else {
        await db.update(notifications).set({ readAt: now }).where(isNull(notifications.readAt));
      }
      return { ok: true };
    });
  });
};

function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === "23505" || e.cause?.code === "23505";
}
