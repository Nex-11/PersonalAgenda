import type {
  AgendaEvent,
  Bus,
  Colleague,
  DayOff,
  Route,
  ScheduleBlock,
  ServiceType,
  SyncEntity,
} from "@pa/shared";
import { SYNC_ENTITIES } from "@pa/shared";
import { db, type Local } from "./db";
import { newId, nowIso } from "./ids";
import { requestSync } from "./sync-trigger";

/**
 * Todas as escritas passam por aqui: marcam o registo como "sujo" e pedem uma sincronização.
 * Nunca se apaga fisicamente — deletedAt (soft delete) para o servidor saber.
 */
async function save<T extends { id: string }>(
  entity: SyncEntity,
  record: Omit<T, "updatedAt" | "deletedAt"> &
    Partial<Pick<T & { deletedAt: string | null }, "deletedAt">>,
) {
  const full = {
    deletedAt: null,
    ...record,
    updatedAt: nowIso(),
    _dirty: 1 as const,
    _rejected: null,
  };
  await db.table_(entity).put(full);
  requestSync();
  return full as unknown as Local<T>;
}

async function softDelete(entity: SyncEntity, id: string) {
  const existing = await db.table_(entity).get(id);
  if (!existing) return;
  await db
    .table_(entity)
    .put({ ...existing, deletedAt: nowIso(), updatedAt: nowIso(), _dirty: 1, _rejected: null });
  requestSync();
}

// ---------- Eventos ----------

export type EventInput = Omit<AgendaEvent, "id" | "updatedAt" | "deletedAt"> & { id?: string };

export async function saveEvent(input: EventInput) {
  return save<AgendaEvent>("events", { ...input, id: input.id ?? newId() });
}
export const deleteEvent = (id: string) => softDelete("events", id);

/** Termina o evento em curso (agora, ou na hora indicada). */
export async function finishEvent(id: string, endedAt = nowIso()) {
  const e = await db.events.get(id);
  if (!e) return;
  await save<AgendaEvent>("events", { ...stripLocal(e), endedAt });
}

// ---------- Catálogos ----------

export const saveBus = (b: { id?: string; fleetNumber: string; plate: string }) =>
  save<Bus>("buses", {
    id: b.id ?? newId(),
    fleetNumber: b.fleetNumber.trim(),
    plate: b.plate.trim().toUpperCase(),
  });
export const deleteBus = (id: string) => softDelete("buses", id);

export const saveRoute = (r: { id?: string; code: string }) =>
  save<Route>("routes", { id: r.id ?? newId(), code: r.code.trim() });
export const deleteRoute = (id: string) => softDelete("routes", id);

export const saveColleague = (c: { id?: string; name: string }) =>
  save<Colleague>("colleagues", { id: c.id ?? newId(), name: c.name.trim() });
export const deleteColleague = (id: string) => softDelete("colleagues", id);

// ---------- Tipos de serviço ----------

export const saveServiceType = (
  s: Omit<ServiceType, "updatedAt" | "deletedAt" | "id"> & { id?: string },
) => save<ServiceType>("serviceTypes", { ...s, id: s.id ?? newId() });
export const deleteServiceType = (id: string) => softDelete("serviceTypes", id);

// ---------- Horário ----------

export const saveScheduleBlock = (
  b: Omit<ScheduleBlock, "updatedAt" | "deletedAt" | "id"> & { id?: string },
) => save<ScheduleBlock>("scheduleBlocks", { ...b, id: b.id ?? newId() });
export const deleteScheduleBlock = (id: string) => softDelete("scheduleBlocks", id);

export const saveDayOff = (d: Omit<DayOff, "updatedAt" | "deletedAt" | "id"> & { id?: string }) =>
  save<DayOff>("dayOffs", { ...d, id: d.id ?? newId() });
export const deleteDayOff = (id: string) => softDelete("dayOffs", id);

export function stripLocal<T extends object>(r: Local<T>): T {
  const { _dirty: _d, _rejected: _r, ...rest } = r as Local<T> & Record<string, unknown>;
  return rest as unknown as T;
}

// ---------- Desenvolvimento ----------

/** Marca todos os registos como apagados; a sincronização leva as remoções ao servidor. */
export async function deleteAllRecords() {
  for (const entity of SYNC_ENTITIES) {
    const rows = await db.table_(entity).toArray();
    for (const row of rows) if (!row.deletedAt) await softDelete(entity, row.id);
  }
}
