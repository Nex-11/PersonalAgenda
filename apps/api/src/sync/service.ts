import {
  type ChangeSet,
  PULL_PAGE_SIZE,
  type PullResponse,
  type PushResult,
  SYNC_ENTITIES,
  type SyncEntity,
} from "@pa/shared";
import { and, asc, eq, getTableColumns, gt, sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import type { Db } from "../db/client";
import { syncTables } from "../db/schema";

/** Campos que no cliente são strings ISO e na BD são timestamptz. */
const DATE_FIELDS = new Set(["updatedAt", "deletedAt", "startedAt", "endedAt"]);

function toRow(record: Record<string, unknown>, userId: string) {
  const row: Record<string, unknown> = { userId };
  for (const [k, v] of Object.entries(record)) {
    row[k] = DATE_FIELDS.has(k) && typeof v === "string" ? new Date(v) : v;
  }
  return row;
}

function toRecord(row: Record<string, unknown>) {
  const { userId: _u, serverVersion: _s, ...rest } = row;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) out[k] = v instanceof Date ? v.toISOString() : v;
  return out;
}

/**
 * Aplica as alterações do cliente com last-write-wins:
 * só substitui a linha do servidor se o updatedAt recebido for mais recente.
 * Cada registo é tratado à parte para que um erro (ex.: matrícula duplicada) não bloqueie os restantes.
 */
export async function applyPush(db: Db, userId: string, changes: ChangeSet): Promise<PushResult> {
  const result: PushResult = { accepted: 0, stale: 0, rejected: [] };

  // Ordem importa pouco (não há FKs entre entidades), mas mantém-se catálogos antes de eventos.
  for (const entity of SYNC_ENTITIES) {
    const table = syncTables[entity] as unknown as PgTable & Record<string, any>;
    const columns = getTableColumns(table);
    const updatable = Object.entries(columns).filter(([key]) => key !== "id" && key !== "userId");

    for (const record of changes[entity] as Record<string, unknown>[]) {
      try {
        const set: Record<string, unknown> = {};
        for (const [key, col] of updatable) {
          set[key] =
            key === "serverVersion"
              ? sql`nextval('sync_version_seq')`
              : sql.raw(`excluded."${col.name}"`);
        }
        const rows = await db
          .insert(table)
          .values(toRow(record, userId) as any)
          .onConflictDoUpdate({
            target: table.id,
            set,
            // Só atualiza se for do mesmo utilizador e mais recente (LWW)
            setWhere: sql`${table.userId} = excluded."user_id" and ${table.updatedAt} < excluded."updated_at"`,
          })
          .returning({ id: table.id });

        if (rows.length > 0) result.accepted++;
        else result.stale++;
      } catch (err) {
        result.rejected.push({ entity, id: String(record.id), reason: describeDbError(err) });
      }
    }
  }
  return result;
}

export async function pullChanges(db: Db, userId: string, since: number): Promise<PullResponse> {
  const changes = Object.fromEntries(
    SYNC_ENTITIES.map((e) => [e, [] as unknown[]]),
  ) as unknown as ChangeSet;
  let maxSeen = since;
  /** Menor "última versão enviada" entre as entidades truncadas; o cursor não pode passar daqui. */
  let truncatedAt: number | null = null;

  for (const entity of SYNC_ENTITIES) {
    const table = syncTables[entity] as unknown as PgTable & Record<string, any>;
    const rows = (await db
      .select()
      .from(table)
      .where(and(eq(table.userId, userId), gt(table.serverVersion, since)))
      .orderBy(asc(table.serverVersion))
      .limit(PULL_PAGE_SIZE + 1)) as Record<string, unknown>[];

    if (rows.length > PULL_PAGE_SIZE) {
      rows.length = PULL_PAGE_SIZE;
      const last = Number(rows[rows.length - 1]!.serverVersion);
      truncatedAt = truncatedAt === null ? last : Math.min(truncatedAt, last);
    }
    (changes[entity] as unknown[]) = rows.map(toRecord);
    for (const r of rows) maxSeen = Math.max(maxSeen, Number(r.serverVersion));
  }

  // Registos de outras entidades acima do cursor voltam a ser enviados no próximo pedido;
  // o cliente aplica-os de forma idempotente, por isso repetir é seguro.
  if (truncatedAt !== null) return { changes, cursor: truncatedAt, hasMore: true };
  return { changes, cursor: maxSeen, hasMore: false };
}

function describeDbError(err: unknown): string {
  const e = err as {
    code?: string;
    constraint?: string;
    message?: string;
    cause?: { code?: string; constraint?: string; message?: string };
  };
  const code = e.code ?? e.cause?.code;
  const constraint = e.constraint ?? e.cause?.constraint;
  if (code === "23505") return `duplicado (${constraint ?? "unique"})`;
  return (e.cause?.message ?? e.message ?? "erro desconhecido").slice(0, 300);
}

export type { SyncEntity };
