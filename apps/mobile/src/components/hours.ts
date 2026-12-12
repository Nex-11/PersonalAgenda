/** Datas e formatos da análise de horas. */

const iso = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);

/** Todos os dias do mês de `date`. */
export function monthDays(date: string): string[] {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7)) - 1;
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Array.from({ length }, (_, i) => iso(year, month, i + 1));
}

/** Todos os dias do ano de `date`. */
export function yearDays(date: string): string[] {
  const year = date.slice(0, 4);
  return Array.from({ length: 12 }, (_, i) =>
    monthDays(`${year}-${String(i + 1).padStart(2, "0")}-01`),
  ).flat();
}

/** "8h", "8,5h": curto o suficiente para caber por cima de uma barra */
export function shortHours(ms: number): string {
  const hours = ms / 3_600_000;
  const rounded = hours >= 100 ? Math.round(hours) : Math.round(hours * 10) / 10;
  return `${String(rounded).replace(".", ",")}h`;
}
