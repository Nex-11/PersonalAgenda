/** Fuso horário único da aplicação. Na BD guarda-se sempre UTC. */
export const APP_TIME_ZONE = "Europe/Lisbon";

const dateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat("pt-PT", {
  timeZone: APP_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** "2026-12-06" (data local de Portugal) para um instante */
export function toLocalDate(d: Date | string): string {
  return dateFmt.format(typeof d === "string" ? new Date(d) : d);
}

/** "14:05" (hora local de Portugal) */
export function toLocalTime(d: Date | string): string {
  return timeFmt.format(typeof d === "string" ? new Date(d) : d);
}

/** Dia da semana ISO (1 = segunda ... 7 = domingo) de uma data local "YYYY-MM-DD" */
export function isoWeekday(localDate: string): number {
  const [y, m, d] = localDate.split("-").map(Number);
  const day = new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Converte data local + "HH:MM" de Portugal para ISO UTC, tratando a hora de verão. */
export function localToUtcIso(localDate: string, hhmm: string): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  // Primeira aproximação: tratar a hora local como UTC e corrigir pelo offset real.
  const guess = Date.UTC(y!, m! - 1, d!, hh!, mm!);
  const offset = tzOffsetMinutes(new Date(guess));
  const result = guess - offset * 60_000;
  // Segunda passagem resolve casos junto à mudança de hora.
  const offset2 = tzOffsetMinutes(new Date(result));
  return new Date(guess - offset2 * 60_000).toISOString();
}

function tzOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUtc - at.getTime()) / 60_000);
}

/** Duração legível: "2h 05m" */
export function formatDuration(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}
