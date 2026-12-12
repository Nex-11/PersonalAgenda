import { describe, expect, it } from "vitest";
import type { ServiceType } from "./domain";
import { serviceCatalog, serviceOf } from "./services";

const record = (patch: Partial<ServiceType>): ServiceType => ({
  id: "11111111-1111-4111-8111-111111111111",
  updatedAt: "2026-12-12T10:00:00.000Z",
  deletedAt: null,
  name: "Reboque",
  baseType: null,
  busRequired: true,
  swapBus: false,
  route: false,
  colleague: false,
  location: true,
  removed: false,
  ...patch,
});
const active = (records: ServiceType[]) =>
  serviceCatalog(records)
    .filter((s) => !s.removed)
    .map((s) => s.label);

describe("tipos de serviço", () => {
  it("sem alterações mostra os de origem, sem a garagem", () => {
    expect(active([])).toHaveLength(6);
    expect(active([])).not.toContain("Serviço de garagem");
  });
  it("junta os criados e aplica alterações aos de origem", () => {
    expect(active([record({})])).toContain("Reboque");
    const renamed = active([record({ baseType: "troca", name: "Troca" })]);
    expect(renamed).toContain("Troca");
    expect(renamed).not.toContain("Troca de autocarro");
  });
  it("remover esconde, mas os registos antigos mantêm o nome", () => {
    const hidden = [record({ baseType: "troca", name: "Troca", removed: true })];
    expect(active(hidden)).not.toContain("Troca");
    expect(serviceOf(serviceCatalog(hidden), { type: "troca", serviceTypeId: null }).label).toBe(
      "Troca",
    );
    const gone = [record({ deletedAt: "2026-12-12T11:00:00.000Z" })];
    expect(active(gone)).not.toContain("Reboque");
    const event = { type: "outro" as const, serviceTypeId: record({}).id };
    expect(serviceOf(serviceCatalog(gone), event).label).toBe("Reboque");
  });
  it("apagar uma alteração repõe o original", () => {
    const undone = [
      record({ baseType: "troca", removed: true, deletedAt: "2026-12-12T11:00:00.000Z" }),
    ];
    expect(active(undone)).toContain("Troca de autocarro");
  });
});
