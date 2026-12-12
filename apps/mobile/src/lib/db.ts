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
import Dexie, { type Table } from "dexie";

/**
 * Base de dados local (IndexedDB) — a app funciona 100% a partir daqui.
 * O servidor é a cópia de segurança/sincronização.
 *
 * Campos locais extra:
 *  _dirty: 1 se foi alterado localmente e ainda não foi enviado
 *  _rejected: motivo, se o servidor rejeitou o registo (deixa de ser reenviado)
 */
export type Local<T> = T & { _dirty: 0 | 1; _rejected?: string | null };

export interface Meta {
  key: string;
  value: unknown;
}

export class AgendaDb extends Dexie {
  buses!: Table<Local<Bus>, string>;
  routes!: Table<Local<Route>, string>;
  colleagues!: Table<Local<Colleague>, string>;
  scheduleBlocks!: Table<Local<ScheduleBlock>, string>;
  dayOffs!: Table<Local<DayOff>, string>;
  events!: Table<Local<AgendaEvent>, string>;
  serviceTypes!: Table<Local<ServiceType>, string>;
  meta!: Table<Meta, string>;

  constructor() {
    super("agenda-motorista");
    this.version(1).stores({
      buses: "id, _dirty, fleetNumber, plate",
      routes: "id, _dirty, code",
      colleagues: "id, _dirty, name",
      scheduleBlocks: "id, _dirty, weekday",
      dayOffs: "id, _dirty, date",
      events: "id, _dirty, startedAt, endedAt",
      meta: "key",
    });
    this.version(2).stores({ serviceTypes: "id, _dirty" });
  }

  table_(entity: SyncEntity): Table<Local<any>, string> {
    return this[entity];
  }
}

export const db = new AgendaDb();

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}
export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value });
}

/** Apaga todos os dados locais (usado se outro utilizador entrar neste telemóvel). */
export async function wipeLocalData() {
  await db.transaction("rw", db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
}
