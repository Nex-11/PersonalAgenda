import { describe, expect, it } from "vitest";
import { overtimeMs, scheduledMs } from "./overtime";
import { localToUtcIso } from "./time";

const H = 3600_000;
const block = (weekday: number, startTime: string, endTime: string) => ({
  weekday,
  startTime,
  endTime,
  deletedAt: null,
});
const service = (date: string, start: string, end: string, endDate = date) => ({
  startedAt: localToUtcIso(date, start),
  endedAt: localToUtcIso(endDate, end),
  deletedAt: null,
});
const MONDAY = "2026-12-07";
const week = [block(1, "08:00", "16:00")];
const none = new Set<string>();
const calc = (services: ReturnType<typeof service>[], date = MONDAY, off = none, blocks = week) =>
  overtimeMs(date, services, blocks, off, 0);

describe("horas extra", () => {
  it("não conta o tempo dentro do turno", () => {
    expect(calc([service(MONDAY, "09:00", "15:00")])).toBe(0);
  });
  it("conta antes e depois do turno", () => {
    expect(calc([service(MONDAY, "07:00", "17:30")])).toBe(2.5 * H);
  });
  it("não conta duas vezes serviços sobrepostos", () => {
    expect(calc([service(MONDAY, "16:00", "18:00"), service(MONDAY, "17:00", "19:00")])).toBe(
      3 * H,
    );
  });
  it("conta tudo em dia de folga ou sem turno", () => {
    expect(calc([service(MONDAY, "09:00", "11:00")], MONDAY, new Set([MONDAY]))).toBe(2 * H);
    expect(calc([service("2026-12-12", "09:00", "11:00")], "2026-12-12")).toBe(2 * H);
  });
  it("trata turnos de noite que passam da meia-noite", () => {
    const night = [block(1, "22:00", "06:00")];
    expect(calc([service("2026-12-08", "02:00", "07:00")], "2026-12-08", none, night)).toBe(H);
    expect(calc([service(MONDAY, "23:00", "06:30", "2026-12-08")], MONDAY, none, night)).toBe(
      0.5 * H,
    );
  });
  it("um serviço em curso conta até agora", () => {
    const open = { ...service(MONDAY, "15:00", "16:00"), endedAt: null };
    expect(overtimeMs(MONDAY, [open], week, none, Date.parse(localToUtcIso(MONDAY, "17:00")))).toBe(
      H,
    );
  });
  it("respeita a mudança da hora", () => {
    // 29 de março de 2026: às 01:00 o relógio passa para as 02:00
    expect(calc([service("2026-03-29", "00:00", "04:00")], "2026-03-29")).toBe(3 * H);
    // 25 de outubro de 2026: às 02:00 volta à 01:00
    expect(calc([service("2026-10-25", "00:00", "04:00")], "2026-10-25")).toBe(5 * H);
  });
});

describe("horas normais", () => {
  const at = (date: string, time: string) => Date.parse(localToUtcIso(date, time));
  it("conta só a parte do turno já cumprida", () => {
    expect(scheduledMs(MONDAY, week, none, at(MONDAY, "07:00"))).toBe(0);
    expect(scheduledMs(MONDAY, week, none, at(MONDAY, "10:00"))).toBe(2 * H);
    expect(scheduledMs(MONDAY, week, none, at("2026-12-08", "00:00"))).toBe(8 * H);
  });
  it("não conta folgas nem dias sem turno", () => {
    const later = at("2026-12-20", "00:00");
    expect(scheduledMs(MONDAY, week, new Set([MONDAY]), later)).toBe(0);
    expect(scheduledMs("2026-12-08", week, none, later)).toBe(0);
  });
});
