import { pushRequest } from "@pa/shared";
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { notifications, syncLogs } from "../db/schema";
import { escapeHtml } from "../notify/email";
import { applyPush, pullChanges } from "../sync/service";

export const syncRoutes: FastifyPluginAsync = async (app) => {
  const { db, alertFailure } = app.deps;
  app.addHook("preHandler", app.requireDriver);

  async function logSync(entry: typeof syncLogs.$inferInsert) {
    try {
      await db.insert(syncLogs).values(entry);
    } catch (err) {
      app.log.error({ err }, "Falha a gravar sync_log");
    }
  }

  async function fail(
    userId: string,
    userName: string | undefined,
    direction: "push" | "pull",
    clientId: string | null,
    error: string,
  ) {
    await logSync({ userId, clientId, direction, status: "error", error });
    await db
      .insert(notifications)
      .values({
        userId,
        level: "error",
        title: `Falha de sincronização (${direction}) — ${userName ?? userId}`,
        body: error.slice(0, 4000),
      })
      .catch((err) => app.log.error({ err }, "Falha a gravar notificação"));
    await alertFailure(
      `sync:${userId}`,
      `[Agenda] ❌ Falha de sincronização (${direction}) — ${userName ?? userId}`,
      `<p>Utilizador: <b>${escapeHtml(userName ?? userId)}</b></p><p>Direção: ${direction}</p><pre>${escapeHtml(error)}</pre>`,
    );
  }

  app.post("/push", async (req, reply) => {
    const userId = req.user.sub;
    const parsed = pushRequest.safeParse(req.body);
    if (!parsed.success) {
      const msg = z.prettifyError(parsed.error);
      await fail(userId, req.user.name, "push", null, `Payload inválido:\n${msg}`);
      return reply.code(400).send({ error: "Dados inválidos", details: parsed.error.issues });
    }
    const { clientId, changes } = parsed.data;
    const total = Object.values(changes).reduce((n, list) => n + list.length, 0);
    try {
      const result = await applyPush(db, userId, changes);
      if (result.rejected.length > 0) {
        await fail(
          userId,
          req.user.name,
          "push",
          clientId,
          `${result.rejected.length} registo(s) rejeitado(s):\n` +
            result.rejected.map((r) => `${r.entity} ${r.id}: ${r.reason}`).join("\n"),
        );
      } else if (total > 0) {
        await logSync({ userId, clientId, direction: "push", status: "ok", itemCount: total });
      }
      return result;
    } catch (err) {
      await fail(userId, req.user.name, "push", clientId, String((err as Error).stack ?? err));
      throw err;
    }
  });

  app.get("/pull", async (req, reply) => {
    const userId = req.user.sub;
    const q = z.object({ since: z.coerce.number().int().min(0).default(0) }).safeParse(req.query);
    if (!q.success) return reply.code(400).send({ error: "Cursor inválido" });
    try {
      const res = await pullChanges(db, userId, q.data.since);
      const count = Object.values(res.changes).reduce((n, list) => n + list.length, 0);
      // Pulls vazios são o caso normal (de minuto a minuto); só se registam os que trazem dados.
      if (count > 0) await logSync({ userId, direction: "pull", status: "ok", itemCount: count });
      return res;
    } catch (err) {
      await fail(userId, req.user.name, "pull", null, String((err as Error).stack ?? err));
      throw err;
    }
  });

  /** O cliente reporta falhas que só ele vê (ex.: dados locais inválidos). */
  app.post("/client-error", async (req) => {
    const body = z
      .object({ clientId: z.string().max(100), message: z.string().max(4000) })
      .parse(req.body);
    await fail(
      req.user.sub,
      req.user.name,
      "push",
      body.clientId,
      `Erro no cliente: ${body.message}`,
    );
    return { ok: true };
  });
};
