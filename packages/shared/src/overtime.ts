import { isoWeekday, localToUtcIso, toLocalDate } from "./time";

/** Horas extra: tempo de serviço registado fora dos blocos do horário fixo. */

type Interval = [number, number];
type Service = { startedAt: string; endedAt: string | null; deletedAt: string | null };
type Block = { weekday: number; startTime: string; endTime: string; deletedAt: string | null };

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Junta intervalos sobrepostos, para não contar o mesmo minuto duas vezes. */
function merge(list: Interval[]): Interval[] {
  const out: Interval[] = [];
  for (const [start, end] of [...list].sort((a, b) => a[0] - b[0])) {
    const last = out[out.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else if (end > start) out.push([start, end]);
  }
  return out;
}

/** Turno de um dia como intervalos; um fim anterior ao início passa da meia-noite. */
function shiftsOf(date: string, blocks: Block[]): Interval[] {
  return blocks
    .filter((b) => !b.deletedAt && b.weekday === isoWeekday(date))
    .map((b) => {
      const endDate = b.endTime < b.startTime ? shiftDate(date, 1) : date;
      return [
        Date.parse(localToUtcIso(date, b.startTime)),
        Date.parse(localToUtcIso(endDate, b.endTime)),
      ];
    });
}

/**
 * Horas extra (ms) dos serviços que começam em `date` (data local). Um serviço em curso conta até `now`.
 * Em dia de folga, ou sem turno, todo o tempo é extra.
 */
export function overtimeMs(
  date: string,
  services: Service[],
  blocks: Block[],
  daysOff: ReadonlySet<string>,
  now: number,
): number {
  const worked = merge(
    services
      .filter((s) => !s.deletedAt && toLocalDate(s.startedAt) === date)
      .map((s) => [Date.parse(s.startedAt), s.endedAt ? Date.parse(s.endedAt) : now]),
  );
  // Os dias vizinhos contam: um turno de noite começa na véspera ou o serviço passa da meia-noite
  const shifts = merge(
    [shiftDate(date, -1), date, shiftDate(date, 1)]
      .filter((d) => !daysOff.has(d))
      .flatMap((d) => shiftsOf(d, blocks)),
  );
  let total = 0;
  for (const [start, end] of worked) {
    total += end - start;
    for (const [from, to] of shifts)
      total -= Math.max(0, Math.min(end, to) - Math.max(start, from));
  }
  return total;
}

/**
 * Horas normais (ms): o turno de `date` já cumprido até `now`. O turno não é registado como serviço,
 * por isso conta-se pelo horário. Em dia de folga não há horas normais.
 */
export function scheduledMs(
  date: string,
  blocks: Block[],
  daysOff: ReadonlySet<string>,
  now: number,
): number {
  if (daysOff.has(date)) return 0;
  return merge(shiftsOf(date, blocks)).reduce(
    (total, [from, to]) => total + Math.max(0, Math.min(to, now) - from),
    0,
  );
}
