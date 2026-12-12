import {
  isoWeekday,
  localToUtcIso,
  overtimeMs,
  scheduledMs,
  serviceCatalog,
  toLocalDate,
} from "@pa/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState, useSyncExternalStore } from "react";
import { session } from "./auth";
import { db } from "./db";
import { devMode } from "./devMode";
import { faceId } from "./faceid";
import { lock } from "./lock";
import { syncStore } from "./sync";

const alive = <T extends { deletedAt: string | null }>(r: T) => !r.deletedAt;

export function useDevTools() {
  return useSyncExternalStore(devMode.subscribe, devMode.get);
}

export function useSession() {
  return useSyncExternalStore(session.subscribe, () => session.refreshToken);
}

/** A app está tapada à espera do PIN ou do Face ID. */
export function useLocked() {
  return useSyncExternalStore(lock.subscribe, lock.isLocked);
}

export function useFaceIdEnabled() {
  return useSyncExternalStore(faceId.subscribe, faceId.isEnabled);
}

export function useSyncState() {
  return useSyncExternalStore(syncStore.subscribe, syncStore.get);
}

export function useBuses() {
  return (
    useLiveQuery(
      async () =>
        (await db.buses.toArray())
          .filter(alive)
          .sort((a, b) => a.fleetNumber.localeCompare(b.fleetNumber, "pt", { numeric: true })),
      [],
    ) ?? []
  );
}
export function useRoutes() {
  return (
    useLiveQuery(
      async () =>
        (await db.routes.toArray())
          .filter(alive)
          .sort((a, b) => a.code.localeCompare(b.code, "pt", { numeric: true })),
      [],
    ) ?? []
  );
}
export function useColleagues() {
  return (
    useLiveQuery(
      async () =>
        (await db.colleagues.toArray())
          .filter(alive)
          .sort((a, b) => a.name.localeCompare(b.name, "pt")),
      [],
    ) ?? []
  );
}
export function useScheduleBlocks() {
  return (
    useLiveQuery(
      async () =>
        (await db.scheduleBlocks.toArray())
          .filter(alive)
          .sort((a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime)),
      [],
    ) ?? []
  );
}

/** Eventos cujo início cai no dia local indicado ("YYYY-MM-DD"). */
export function useEventsOfDay(date: string) {
  return (
    useLiveQuery(async () => {
      const from = localToUtcIso(date, "00:00");
      const next = new Date(new Date(from).getTime() + 30 * 3600_000); // margem; filtra-se pela data local
      const list = await db.events
        .where("startedAt")
        .between(from, next.toISOString(), true, false)
        .toArray();
      return list
        .filter((e) => alive(e) && toLocalDate(e.startedAt) === date)
        .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    }, [date]) ?? []
  );
}

/** O evento em curso (sem fim), se existir. */
export function useOngoingEvent() {
  return useLiveQuery(
    async () => (await db.events.toArray()).find((e) => alive(e) && e.endedAt === null) ?? null,
    [],
  );
}

/** Turno do dia: blocos do horário semanal, ou o motivo da folga. */
export function useDayShift(date: string) {
  const blocks = useScheduleBlocks();
  const dayOff = useLiveQuery(
    async () => (await db.dayOffs.where("date").equals(date).toArray()).find(alive) ?? null,
    [date],
  );
  return { blocks: blocks.filter((b) => b.weekday === isoWeekday(date)), dayOff: dayOff ?? null };
}

/** Relógio que atualiza a cada `ms` (para o tempo do evento em curso). */
export function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export const todayLocal = () => toLocalDate(new Date());

/** Horas extra do dia, da semana (segunda a domingo) e do mês de `date`; null sem horário definido. */
export function useOvertime(date: string) {
  const data = useLiveQuery(async () => ({
    events: await db.events.toArray(),
    blocks: (await db.scheduleBlocks.toArray()).filter(alive),
    daysOff: new Set((await db.dayOffs.toArray()).filter(alive).map((d) => d.date)),
  }));
  const now = useNow();
  if (!data?.blocks.length) return null;

  const sum = (from: string, days: number) => {
    let total = 0;
    for (let i = 0; i < days; i++) {
      const d = new Date(`${from}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() + i);
      const day = d.toISOString().slice(0, 10);
      total += overtimeMs(day, data.events, data.blocks, data.daysOff, now);
    }
    return total;
  };
  const monday = new Date(`${date}T12:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - (isoWeekday(date) - 1));
  const [year, month] = date.split("-").map(Number);

  return {
    day: sum(date, 1),
    week: sum(monday.toISOString().slice(0, 10), 7),
    month: sum(`${date.slice(0, 7)}-01`, new Date(Date.UTC(year!, month!, 0)).getUTCDate()),
  };
}

/** Horas normais (turno cumprido) e extra de cada dia pedido. */
export function useHours(dates: string[]) {
  const data = useLiveQuery(async () => ({
    events: await db.events.toArray(),
    blocks: (await db.scheduleBlocks.toArray()).filter(alive),
    daysOff: new Set((await db.dayOffs.toArray()).filter(alive).map((d) => d.date)),
  }));
  const now = useNow();
  // Antes de a app começar a ser usada não se sabe o que foi trabalhado: não contar esses dias
  const since = data
    ? [
        ...data.events.filter(alive).map((e) => toLocalDate(e.startedAt)),
        ...data.daysOff,
        ...data.blocks.map((b) => toLocalDate(b.updatedAt)),
      ].sort()[0]
    : undefined;
  return dates.map((date) => ({
    date,
    normal: data && since && date >= since ? scheduledMs(date, data.blocks, data.daysOff, now) : 0,
    extra: data ? overtimeMs(date, data.events, data.blocks, data.daysOff, now) : 0,
  }));
}

/** Todos os tipos de serviço (incluindo removidos, para os registos antigos). */
export function useServices() {
  const records = useLiveQuery(() => db.serviceTypes.toArray());
  return serviceCatalog(records ?? []);
}
