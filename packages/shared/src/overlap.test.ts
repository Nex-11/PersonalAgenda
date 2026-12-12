import { describe, expect, it } from "vitest";
import { findOverlap } from "./overlap";

const at = (time: string) => `2026-12-07T${time}:00.000Z`;
const now = Date.parse(at("20:00"));
const existing: Parameters<typeof findOverlap>[0] = [
  { id: "a", startedAt: at("09:00"), endedAt: at("11:00"), deletedAt: null },
];
const check = (start: string, end: string | null, services = existing) =>
  findOverlap(services, { startedAt: at(start), endedAt: end && at(end) }, now)?.id;

describe("sobreposição de serviços", () => {
  it("rejeita sobreposições parciais, totais e iguais", () => {
    expect(check("08:00", "09:30")).toBe("a");
    expect(check("10:30", "12:00")).toBe("a");
    expect(check("09:30", "10:00")).toBe("a");
    expect(check("08:00", "12:00")).toBe("a");
    expect(check("09:00", "11:00")).toBe("a");
  });
  it("permite serviços seguidos, mesmo com segundos", () => {
    expect(check("11:00", "12:00")).toBeUndefined();
    expect(check("08:00", "09:00")).toBeUndefined();
    const live = [{ ...existing[0]!, endedAt: "2026-12-07T11:00:37.000Z" }];
    expect(check("11:00", "12:00", live)).toBeUndefined();
  });
  it("o serviço em curso ocupa até agora", () => {
    const open = [{ ...existing[0]!, endedAt: null }];
    expect(check("19:00", "19:30", open)).toBe("a");
    expect(check("20:00", "21:00", open)).toBeUndefined();
  });
  it("não deixa começar dentro de um serviço já registado", () => {
    expect(check("10:00", null)).toBe("a");
    expect(
      findOverlap(existing, { startedAt: at("10:00"), endedAt: null }, Date.parse(at("10:00")))?.id,
    ).toBe("a");
  });
  it("ignora o próprio serviço e os apagados", () => {
    expect(findOverlap(existing, existing[0]!, now)).toBeUndefined();
    expect(check("10:00", "12:00", [{ ...existing[0]!, deletedAt: at("12:00") }])).toBeUndefined();
  });
});
