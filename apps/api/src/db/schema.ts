import { DAY_OFF_REASONS, EVENT_TYPES } from "@pa/shared";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgSequence,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const tz = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

/** Contador global que ordena todas as escritas sincronizáveis (cursor do pull). */
export const syncVersionSeq = pgSequence("sync_version_seq");

// ---------- Utilizadores e sessões ----------

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 80 }).notNull(),
  /** HMAC-SHA256(PIN_PEPPER, pin). Determinístico para permitir login só com PIN; único entre utilizadores. */
  pinHash: varchar("pin_hash", { length: 64 }).notNull().unique(),
  active: boolean("active").notNull().default(true),
  createdAt: tz("created_at").notNull().defaultNow(),
  updatedAt: tz("updated_at").notNull().defaultNow(),
});

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** SHA-256 do token opaco (o token em claro só existe no telemóvel) */
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: tz("expires_at").notNull(),
    revokedAt: tz("revoked_at"),
    lastUsedAt: tz("last_used_at"),
    createdAt: tz("created_at").notNull().defaultNow(),
  },
  (t) => [index("refresh_tokens_user_idx").on(t.userId)],
);

// ---------- Entidades sincronizáveis ----------
// Colunas comuns: id (UUID do cliente), user_id, updated_at (relógio do cliente, LWW),
// deleted_at (soft delete), server_version (sequência do servidor, cursor do pull).

const syncColumns = () => ({
  id: uuid("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  updatedAt: tz("updated_at").notNull(),
  deletedAt: tz("deleted_at"),
  serverVersion: bigint("server_version", { mode: "number" })
    .notNull()
    .default(sql`nextval('sync_version_seq')`),
});

export const buses = pgTable(
  "buses",
  {
    ...syncColumns(),
    fleetNumber: varchar("fleet_number", { length: 20 }).notNull(),
    plate: varchar("plate", { length: 20 }).notNull(),
  },
  (t) => [
    uniqueIndex("buses_user_fleet_uq")
      .on(t.userId, t.fleetNumber)
      .where(sql`${t.deletedAt} is null`),
    uniqueIndex("buses_user_plate_uq").on(t.userId, t.plate).where(sql`${t.deletedAt} is null`),
    index("buses_user_version_idx").on(t.userId, t.serverVersion),
  ],
);

export const routes = pgTable(
  "routes",
  {
    ...syncColumns(),
    code: varchar("code", { length: 30 }).notNull(),
  },
  (t) => [index("routes_user_version_idx").on(t.userId, t.serverVersion)],
);

export const colleagues = pgTable(
  "colleagues",
  {
    ...syncColumns(),
    name: varchar("name", { length: 80 }).notNull(),
  },
  (t) => [index("colleagues_user_version_idx").on(t.userId, t.serverVersion)],
);

export const scheduleBlocks = pgTable(
  "schedule_blocks",
  {
    ...syncColumns(),
    weekday: smallint("weekday").notNull(),
    startTime: varchar("start_time", { length: 5 }).notNull(),
    endTime: varchar("end_time", { length: 5 }).notNull(),
  },
  (t) => [index("schedule_blocks_user_version_idx").on(t.userId, t.serverVersion)],
);

export const dayOffReasonEnum = pgEnum("day_off_reason", DAY_OFF_REASONS);

export const dayOffs = pgTable(
  "day_offs",
  {
    ...syncColumns(),
    date: date("date", { mode: "string" }).notNull(),
    reason: dayOffReasonEnum("reason").notNull(),
    note: text("note"),
  },
  (t) => [index("day_offs_user_version_idx").on(t.userId, t.serverVersion)],
);

export const eventTypeEnum = pgEnum("event_type", EVENT_TYPES);

export const serviceTypes = pgTable(
  "service_types",
  {
    ...syncColumns(),
    name: varchar("name", { length: 40 }).notNull(),
    baseType: eventTypeEnum("base_type"),
    busRequired: boolean("bus_required").notNull(),
    swapBus: boolean("swap_bus").notNull(),
    route: boolean("route").notNull(),
    colleague: boolean("colleague").notNull(),
    location: boolean("location").notNull(),
    removed: boolean("removed").notNull(),
  },
  (t) => [index("service_types_user_version_idx").on(t.userId, t.serverVersion)],
);

export const events = pgTable(
  "events",
  {
    ...syncColumns(),
    type: eventTypeEnum("type").notNull(),
    serviceTypeId: uuid("service_type_id"),
    startedAt: tz("started_at").notNull(),
    endedAt: tz("ended_at"),
    busId: uuid("bus_id"),
    swapBusId: uuid("swap_bus_id"),
    routeId: uuid("route_id"),
    colleagueId: uuid("colleague_id"),
    location: varchar("location", { length: 200 }),
    notes: text("notes"),
  },
  (t) => [
    index("events_user_version_idx").on(t.userId, t.serverVersion),
    index("events_user_started_idx").on(t.userId, t.startedAt),
  ],
);

// ---------- Observabilidade ----------

export const syncLogs = pgTable(
  "sync_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    clientId: varchar("client_id", { length: 100 }),
    direction: varchar("direction", { length: 4, enum: ["push", "pull"] }).notNull(),
    status: varchar("status", { length: 5, enum: ["ok", "error"] }).notNull(),
    itemCount: integer("item_count").notNull().default(0),
    error: text("error"),
    createdAt: tz("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("sync_logs_created_idx").on(t.createdAt),
    index("sync_logs_user_idx").on(t.userId, t.createdAt),
  ],
);

export const syncTables = {
  buses,
  routes,
  colleagues,
  scheduleBlocks,
  dayOffs,
  serviceTypes,
  events,
} as const;

/** Notificações mostradas no back office (os emails continuam a ser enviados em paralelo). */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    level: varchar("level", { length: 7, enum: ["info", "error"] }).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull(),
    readAt: tz("read_at"),
    createdAt: tz("created_at").notNull().defaultNow(),
  },
  (t) => [index("notifications_created_idx").on(t.createdAt)],
);
