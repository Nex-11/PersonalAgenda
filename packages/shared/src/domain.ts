import { z } from "zod";

/**
 * Modelo de domínio partilhado entre app, back office e API.
 * Todas as entidades sincronizáveis têm:
 *  - id: UUID gerado no cliente (permite criar offline)
 *  - updatedAt: ISO 8601 (UTC) da última alteração no cliente — usado para last-write-wins
 *  - deletedAt: ISO 8601 ou null — soft delete
 */

export const uuid = z.uuid();
export const isoDateTime = z.iso.datetime({ offset: true });
/** Data local de Portugal, sem hora: "2026-12-06" */
export const localDate = z.iso.date();
/** Hora local "HH:MM" (24h) */
export const localTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida (HH:MM)");

const syncable = {
  id: uuid,
  updatedAt: isoDateTime,
  deletedAt: isoDateTime.nullable(),
};

// ---------- Tipos de evento ----------

export const EVENT_TYPES = [
  "garagem",
  "carreira",
  "substituicao",
  "troca",
  "recolha",
  "entrega",
  "outro",
] as const;
export const eventType = z.enum(EVENT_TYPES);
export type EventType = z.infer<typeof eventType>;

/**
 * Tipos que se podem escolher. "garagem" deixou de existir como serviço (é o turno do horário),
 * mas continua válido para os registos antigos sincronizarem.
 */
export const SELECTABLE_EVENT_TYPES = EVENT_TYPES.filter((t) => t !== "garagem");

/** Etiquetas e regras de campos por tipo (a UI usa isto para mostrar/esconder campos). */
export const EVENT_TYPE_META: Record<
  EventType,
  {
    label: string;
    bus: "required" | "optional";
    swapBus: boolean;
    route: boolean;
    colleague: boolean;
    location: boolean;
  }
> = {
  garagem: {
    label: "Serviço de garagem",
    bus: "optional",
    swapBus: false,
    route: false,
    colleague: false,
    location: false,
  },
  carreira: {
    label: "Serviço de carreira",
    bus: "optional",
    swapBus: false,
    route: true,
    colleague: false,
    location: false,
  },
  substituicao: {
    label: "Substituição de motorista",
    bus: "required",
    swapBus: false,
    route: true,
    colleague: true,
    location: false,
  },
  troca: {
    label: "Troca de autocarro",
    bus: "required",
    swapBus: true,
    route: false,
    colleague: false,
    location: false,
  },
  recolha: {
    label: "Recolha de autocarro",
    bus: "required",
    swapBus: false,
    route: false,
    colleague: false,
    location: true,
  },
  entrega: {
    label: "Entrega de autocarro",
    bus: "required",
    swapBus: false,
    route: false,
    colleague: false,
    location: true,
  },
  outro: {
    label: "Outro",
    bus: "optional",
    swapBus: false,
    route: false,
    colleague: false,
    location: false,
  },
};

// ---------- Entidades ----------

export const bus = z.object({
  ...syncable,
  fleetNumber: z.string().trim().min(1, "Número de frota obrigatório").max(20),
  plate: z.string().trim().min(1, "Matrícula obrigatória").max(20),
});
export type Bus = z.infer<typeof bus>;

export const route = z.object({
  ...syncable,
  /** Número/código da carreira, ex.: "728" */
  code: z.string().trim().min(1).max(30),
});
export type Route = z.infer<typeof route>;

export const colleague = z.object({
  ...syncable,
  name: z.string().trim().min(1).max(80),
});
export type Colleague = z.infer<typeof colleague>;

export const scheduleBlock = z.object({
  ...syncable,
  /** 1 = segunda ... 7 = domingo (ISO) */
  weekday: z.number().int().min(1).max(7),
  startTime: localTime,
  endTime: localTime,
});
export type ScheduleBlock = z.infer<typeof scheduleBlock>;

export const DAY_OFF_REASONS = ["folga", "ferias", "baixa", "outro"] as const;
export const dayOffReason = z.enum(DAY_OFF_REASONS);
export const DAY_OFF_LABELS: Record<z.infer<typeof dayOffReason>, string> = {
  folga: "Folga",
  ferias: "Férias",
  baixa: "Baixa",
  outro: "Outro",
};

export const dayOff = z.object({
  ...syncable,
  date: localDate,
  reason: dayOffReason,
  note: z.string().max(500).nullable(),
});
export type DayOff = z.infer<typeof dayOff>;

/** Tipo de serviço criado pelo motorista, ou alteração a um tipo de origem (ver services.ts). */
export const serviceType = z.object({
  ...syncable,
  name: z.string().trim().min(1).max(40),
  baseType: eventType.nullable(),
  busRequired: z.boolean(),
  swapBus: z.boolean(),
  route: z.boolean(),
  colleague: z.boolean(),
  location: z.boolean(),
  removed: z.boolean(),
});
export type ServiceType = z.infer<typeof serviceType>;

export const agendaEvent = z
  .object({
    ...syncable,
    type: eventType,
    /** Tipo criado pelo motorista (nesse caso type = "outro"); clientes antigos não o enviam */
    serviceTypeId: uuid.nullable().default(null),
    startedAt: isoDateTime,
    /** null = evento em curso */
    endedAt: isoDateTime.nullable(),
    /** Autocarro usado (na troca: o autocarro que recebe) */
    busId: uuid.nullable(),
    /** Só na troca: o autocarro que entrega */
    swapBusId: uuid.nullable(),
    routeId: uuid.nullable(),
    colleagueId: uuid.nullable(),
    location: z.string().max(200).nullable(),
    notes: z.string().max(2000).nullable(),
  })
  .superRefine((e, ctx) => {
    if (e.endedAt && e.endedAt < e.startedAt) {
      ctx.addIssue({
        code: "custom",
        path: ["endedAt"],
        message: "O fim tem de ser depois do início",
      });
    }
  });
export type AgendaEvent = z.infer<typeof agendaEvent>;

/** Validação "de formulário" mais estrita, aplicada só na UI ao gravar (não na sincronização). */
export function validateEventFields(
  e: Pick<AgendaEvent, "type" | "busId" | "swapBusId" | "routeId" | "colleagueId">,
  meta: Pick<
    (typeof EVENT_TYPE_META)[EventType],
    "bus" | "swapBus" | "route" | "colleague"
  > = EVENT_TYPE_META[e.type],
): string[] {
  const errors: string[] = [];
  if (meta.bus === "required" && !e.busId) errors.push("Escolhe o autocarro.");
  if (meta.swapBus && !e.swapBusId) errors.push("Escolhe o autocarro que entregas.");
  if (meta.route && !e.routeId) errors.push("Escolhe a carreira.");
  if (meta.colleague && !e.colleagueId) errors.push("Escolhe o colega.");
  return errors;
}
