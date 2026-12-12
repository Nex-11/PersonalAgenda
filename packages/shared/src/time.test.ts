import { describe, expect, it } from "vitest";
import { isoWeekday, localToUtcIso, toLocalDate, toLocalTime } from "./time";

describe("time (Europe/Lisbon)", () => {
  it("converte hora de inverno (UTC+0)", () => {
    expect(localToUtcIso("2026-12-06", "08:30")).toBe("2026-12-06T08:30:00.000Z");
  });
  it("converte hora de verão (UTC+1)", () => {
    expect(localToUtcIso("2026-07-01", "08:30")).toBe("2026-07-01T07:30:00.000Z");
  });
  it("formata data e hora locais", () => {
    expect(toLocalDate("2026-07-01T23:30:00Z")).toBe("2026-07-02");
    expect(toLocalTime("2026-07-01T07:30:00Z")).toBe("08:30");
  });
  it("dia da semana ISO", () => {
    expect(isoWeekday("2026-12-06")).toBe(7); // domingo
    expect(isoWeekday("2026-12-07")).toBe(1); // segunda
  });
});
