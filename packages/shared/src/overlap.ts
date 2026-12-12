/** Só há um serviço de cada vez: deteta serviços com horas sobrepostas. */

type Service = {
  id: string;
  startedAt: string;
  endedAt: string | null;
  deletedAt: string | null;
};

/** As horas comparam-se ao minuto: quem começa às 14:54 não choca com quem acabou às 14:54:37. */
const minute = (iso: string | number) => Math.floor(new Date(iso).getTime() / 60_000);

/**
 * O primeiro serviço que se sobrepõe ao intervalo dado. Acabar à hora em que outro começa é permitido.
 * Um serviço em curso (sem fim) ocupa até `now`.
 */
export function findOverlap<T extends Service>(
  services: T[],
  candidate: { id?: string; startedAt: string; endedAt: string | null },
  now: number,
): T | undefined {
  const start = minute(candidate.startedAt);
  const end = candidate.endedAt ? minute(candidate.endedAt) : Math.max(start, minute(now));
  return services.find(
    (s) =>
      !s.deletedAt &&
      s.id !== candidate.id &&
      start < (s.endedAt ? minute(s.endedAt) : minute(now)) &&
      // Um intervalo acabado de começar (início = fim) conta como ocupando esse minuto
      minute(s.startedAt) < Math.max(end, start + 1),
  );
}
