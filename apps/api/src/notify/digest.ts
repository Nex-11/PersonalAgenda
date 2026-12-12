import { APP_TIME_ZONE, toLocalTime } from "@pa/shared";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { Db } from "../db/client";
import { notifications, syncLogs, users } from "../db/schema";
import { escapeHtml, type Mailer } from "./email";

/** Resumo diário: sincronizações nas últimas 24h por utilizador, erros e utilizadores "calados". */
export async function sendDailyDigest(db: Db, mailer: Mailer) {
  const since = new Date(Date.now() - 24 * 3600_000);
  const activeUsers = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.active, true));

  const rows: string[] = [];
  let totalErrors = 0;
  const silent: string[] = [];

  for (const u of activeUsers) {
    const [stats] = await db
      .select({
        ok: sql<number>`count(*) filter (where ${syncLogs.status} = 'ok')`.mapWith(Number),
        errors: sql<number>`count(*) filter (where ${syncLogs.status} = 'error')`.mapWith(Number),
        items:
          sql<number>`coalesce(sum(${syncLogs.itemCount}) filter (where ${syncLogs.direction} = 'push' and ${syncLogs.status} = 'ok'), 0)`.mapWith(
            Number,
          ),
      })
      .from(syncLogs)
      .where(and(eq(syncLogs.userId, u.id), gte(syncLogs.createdAt, since)));

    const [last] = await db
      .select({ createdAt: syncLogs.createdAt })
      .from(syncLogs)
      .where(eq(syncLogs.userId, u.id))
      .orderBy(desc(syncLogs.createdAt))
      .limit(1);

    const s = stats ?? { ok: 0, errors: 0, items: 0 };
    totalErrors += s.errors;
    if (s.ok + s.errors === 0) silent.push(u.name);
    rows.push(
      `<tr><td>${escapeHtml(u.name)}</td><td>${s.ok}</td><td>${s.errors}</td><td>${s.items}</td><td>${
        last ? last.createdAt.toLocaleString("pt-PT", { timeZone: APP_TIME_ZONE }) : "nunca"
      }</td></tr>`,
    );
  }

  const status = totalErrors > 0 ? `⚠️ ${totalErrors} erro(s)` : "✅ sem erros";
  const html = `
    <h2>Resumo diário de sincronização</h2>
    <p>${status} nas últimas 24h (até ${toLocalTime(new Date())}).</p>
    <table border="1" cellpadding="6" cellspacing="0">
      <tr><th>Utilizador</th><th>Sync OK</th><th>Erros</th><th>Registos recebidos</th><th>Última sync</th></tr>
      ${rows.join("")}
    </table>
    ${silent.length ? `<p>Sem sincronizações nas últimas 24h: ${silent.map(escapeHtml).join(", ")} (pode ser só um dia de folga ou o telemóvel sem rede).</p>` : ""}
  `;
  const summary =
    `${status} nas últimas 24h.` +
    (silent.length ? ` Sem sincronizações: ${silent.join(", ")}.` : "");
  await db
    .insert(notifications)
    .values({ level: totalErrors > 0 ? "error" : "info", title: "Resumo diário", body: summary });
  await mailer.send(`[Agenda] Resumo diário — ${status}`, html);
}
