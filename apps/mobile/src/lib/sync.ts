import { type ChangeSet, type PullResponse, type PushResult, SYNC_ENTITIES } from "@pa/shared";
import { authed, HttpError, OfflineError } from "./api";
import { session } from "./auth";
import { db, getMeta, type Local, setMeta } from "./db";
import { newId } from "./ids";
import { stripLocal } from "./repo";
import { onSyncRequested } from "./sync-trigger";

/**
 * Motor de sincronização silencioso.
 *  - Corre: 2 s depois de cada alteração, a cada 60 s, quando a rede volta e quando a app volta ao ecrã.
 *  - Falhas de rede são normais (garagem sem sinal): ficam "por sincronizar" e tenta-se mais tarde.
 *  - Falhas reais (dados rejeitados, erro do servidor) são registadas no servidor, que envia email.
 */

export type SyncState = {
  running: boolean;
  pending: number;
  lastSyncAt: string | null;
  offline: boolean;
  lastError: string | null;
};

let state: SyncState = {
  running: false,
  pending: 0,
  lastSyncAt: null,
  offline: false,
  lastError: null,
};
const listeners = new Set<(s: SyncState) => void>();
const setState = (patch: Partial<SyncState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
};
export const syncStore = {
  get: () => state,
  subscribe(fn: (s: SyncState) => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

async function clientId(): Promise<string> {
  let id = await getMeta<string>("clientId");
  if (!id) {
    id = newId();
    await setMeta("clientId", id);
  }
  return id;
}

export async function countPending(): Promise<number> {
  let n = 0;
  for (const e of SYNC_ENTITIES) n += await db.table_(e).where("_dirty").equals(1).count();
  return n;
}

let inFlight: Promise<void> | null = null;

export function syncNow(): Promise<void> {
  if (!session.refreshToken) return Promise.resolve();
  inFlight ??= run().finally(() => (inFlight = null));
  return inFlight;
}

async function run() {
  setState({ running: true });
  try {
    await push();
    await pull();
    setState({ offline: false, lastError: null, lastSyncAt: new Date().toISOString() });
    await setMeta("lastSyncAt", new Date().toISOString());
  } catch (err) {
    if (err instanceof OfflineError) setState({ offline: true });
    else {
      const message = err instanceof Error ? err.message : String(err);
      setState({ lastError: message });
      if (!(err instanceof HttpError && err.status === 401)) void reportClientError(message);
    }
  } finally {
    setState({ running: false, pending: await countPending() });
  }
}

async function push() {
  // Fotografia dos registos sujos (ignora os rejeitados, que precisam de correção manual)
  const changes = {} as ChangeSet;
  const snapshot = new Map<string, string>(); // id -> updatedAt enviado
  let total = 0;
  for (const entity of SYNC_ENTITIES) {
    const dirty = (await db.table_(entity).where("_dirty").equals(1).toArray()) as Local<{
      id: string;
      updatedAt: string;
    }>[];
    const toSend = dirty.filter((r) => !r._rejected);
    (changes[entity] as unknown[]) = toSend.map((r) => stripLocal(r));
    toSend.forEach((r) => snapshot.set(`${entity}:${r.id}`, r.updatedAt));
    total += toSend.length;
  }
  if (total === 0) return;

  const result = await authed<PushResult>("/sync/push", {
    method: "POST",
    body: JSON.stringify({ clientId: await clientId(), changes }),
  });

  const rejected = new Map(result.rejected.map((r) => [`${r.entity}:${r.id}`, r.reason]));
  await db.transaction(
    "rw",
    SYNC_ENTITIES.map((e) => db.table_(e)),
    async () => {
      for (const [key, sentUpdatedAt] of snapshot) {
        const [entity, id] = key.split(":") as [(typeof SYNC_ENTITIES)[number], string];
        const current = await db.table_(entity).get(id);
        // Se foi alterado outra vez durante o envio, continua sujo para o próximo ciclo
        if (!current || current.updatedAt !== sentUpdatedAt) continue;
        const reason = rejected.get(key);
        await db
          .table_(entity)
          .put({ ...current, _dirty: reason ? 1 : 0, _rejected: reason ?? null });
      }
    },
  );
}

async function pull() {
  let cursor = (await getMeta<number>("cursor")) ?? 0;
  for (let page = 0; page < 50; page++) {
    const res = await authed<PullResponse>(`/sync/pull?since=${cursor}`);
    await db.transaction(
      "rw",
      SYNC_ENTITIES.map((e) => db.table_(e)),
      async () => {
        for (const entity of SYNC_ENTITIES) {
          for (const remote of (res.changes[entity] ?? []) as { id: string; updatedAt: string }[]) {
            const local = await db.table_(entity).get(remote.id);
            // Last-write-wins também no cliente: não estragar uma alteração local mais recente
            if (local?._dirty && local.updatedAt > remote.updatedAt) continue;
            await db.table_(entity).put({ ...remote, _dirty: 0, _rejected: null });
          }
        }
      },
    );
    cursor = res.cursor;
    await setMeta("cursor", cursor);
    if (!res.hasMore) break;
  }
}

async function reportClientError(message: string) {
  try {
    await authed("/sync/client-error", {
      method: "POST",
      body: JSON.stringify({ clientId: await clientId(), message }),
    });
  } catch {
    /* sem rede: o resumo diário mostrará a falta de sincronizações */
  }
}

let started = false;
/** Arranca os gatilhos automáticos (chamar uma vez, depois do login). */
export function startSyncLoop() {
  if (started) return;
  started = true;
  onSyncRequested(() => void syncNow());
  setInterval(() => void syncNow(), 60_000);
  window.addEventListener("online", () => void syncNow());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void syncNow();
  });
  void countPending().then((pending) => setState({ pending }));
  void getMeta<string>("lastSyncAt").then((lastSyncAt) =>
    setState({ lastSyncAt: lastSyncAt ?? null }),
  );
  void syncNow();
}
