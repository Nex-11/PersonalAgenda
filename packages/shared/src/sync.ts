import { z } from "zod";
import { agendaEvent, bus, colleague, dayOff, route, scheduleBlock, serviceType } from "./domain";

/**
 * Protocolo de sincronização (ver docs/arquitetura.md):
 *  1. PUSH: o cliente envia todos os registos "sujos" (alterados localmente).
 *     O servidor aplica last-write-wins por updatedAt e devolve o resultado por registo.
 *  2. PULL: o cliente pede tudo o que mudou no servidor desde o último cursor.
 *     O cursor é o serverVersion (contador monotónico do servidor), não um relógio do cliente.
 */

export const SYNC_ENTITIES = [
  "buses",
  "routes",
  "colleagues",
  "scheduleBlocks",
  "dayOffs",
  "serviceTypes",
  "events",
] as const;
export type SyncEntity = (typeof SYNC_ENTITIES)[number];

export const entitySchemas = {
  buses: bus,
  routes: route,
  colleagues: colleague,
  scheduleBlocks: scheduleBlock,
  dayOffs: dayOff,
  serviceTypes: serviceType,
  events: agendaEvent,
} as const;

export type EntityRecord<E extends SyncEntity> = z.infer<(typeof entitySchemas)[E]>;

const changeSet = z.object({
  buses: z.array(bus).default([]),
  routes: z.array(route).default([]),
  colleagues: z.array(colleague).default([]),
  scheduleBlocks: z.array(scheduleBlock).default([]),
  dayOffs: z.array(dayOff).default([]),
  serviceTypes: z.array(serviceType).default([]),
  events: z.array(agendaEvent).default([]),
});
export type ChangeSet = z.infer<typeof changeSet>;

export const pushRequest = z.object({
  clientId: z.string().min(1).max(100),
  changes: changeSet,
});
export type PushRequest = z.infer<typeof pushRequest>;

export const pushResult = z.object({
  /** Registos aceites (incluindo os que o servidor já tinha mais recentes — o cliente vai buscá-los no pull) */
  accepted: z.number().int(),
  /** Registos ignorados porque o servidor tinha uma versão mais recente */
  stale: z.number().int(),
  rejected: z.array(
    z.object({ entity: z.enum(SYNC_ENTITIES), id: z.string(), reason: z.string() }),
  ),
});
export type PushResult = z.infer<typeof pushResult>;

export const pullResponse = z.object({
  changes: changeSet,
  /** Guardar e enviar no próximo pull */
  cursor: z.number().int(),
  hasMore: z.boolean(),
});
export type PullResponse = z.infer<typeof pullResponse>;

export const PULL_PAGE_SIZE = 500;
