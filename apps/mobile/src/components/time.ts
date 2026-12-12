/**
 * O teclado numérico do iPhone não tem ":", por isso a app escreve-o sozinha:
 * "0730" → "07:30"; "730" → "07:30".
 */
export function formatTimeInput(text: string): string {
  let digits = text.replace(/\D/g, "");
  // Nenhuma hora começa por 3–9: é a hora sem o zero à esquerda
  if (digits && digits.charAt(0) > "2") digits = `0${digits}`;
  digits = digits.slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

/** Soma dias a uma data AAAA-MM-DD. */
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
