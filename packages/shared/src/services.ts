import {
  type AgendaEvent,
  EVENT_TYPE_META,
  type EventType,
  SELECTABLE_EVENT_TYPES,
  type ServiceType,
} from "./domain";

/** Um tipo de serviço tal como aparece na app: os de origem mais o que o motorista alterou ou criou. */
export type Service = {
  /** Identifica a opção: o tipo de origem ou o id do tipo criado pelo motorista */
  key: string;
  type: EventType;
  serviceTypeId: string | null;
  label: string;
  bus: "required" | "optional";
  swapBus: boolean;
  route: boolean;
  colleague: boolean;
  location: boolean;
  /** Removido das opções; continua a dar nome aos registos antigos */
  removed: boolean;
};

const fromRecord = (r: ServiceType) => ({
  label: r.name,
  bus: r.busRequired ? ("required" as const) : ("optional" as const),
  swapBus: r.swapBus,
  route: r.route,
  colleague: r.colleague,
  location: r.location,
});

/**
 * Todos os tipos de serviço. Um registo com `baseType` altera (ou, com `removed`, esconde) um tipo de
 * origem; apagar esse registo repõe o original. Um registo sem `baseType` é um tipo criado pelo motorista.
 */
export function serviceCatalog(records: ServiceType[]): Service[] {
  const builtIn = SELECTABLE_EVENT_TYPES.map((type): Service => {
    const override = records
      .filter((r) => r.baseType === type && !r.deletedAt)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    return {
      key: type,
      type,
      serviceTypeId: null,
      ...(override ? fromRecord(override) : EVENT_TYPE_META[type]),
      removed: override?.removed ?? false,
    };
  });
  const custom = records
    .filter((r) => !r.baseType)
    .sort((a, b) => a.name.localeCompare(b.name, "pt"))
    .map(
      (r): Service => ({
        key: r.id,
        type: "outro",
        serviceTypeId: r.id,
        ...fromRecord(r),
        removed: r.removed || !!r.deletedAt,
      }),
    );
  return [...builtIn, ...custom];
}

/** O tipo de um serviço registado. */
export function serviceOf(
  catalog: Service[],
  event: Pick<AgendaEvent, "type" | "serviceTypeId">,
): Service {
  return (
    catalog.find((s) => s.key === (event.serviceTypeId ?? event.type)) ?? {
      key: event.type,
      type: event.type,
      serviceTypeId: null,
      ...EVENT_TYPE_META[event.type],
      removed: true,
    }
  );
}
