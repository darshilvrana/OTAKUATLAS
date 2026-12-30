import {
  index,
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./auth";

/**
 * Append-only administrative audit trail.
 *
 * Security notes:
 * - Never store passwords, session tokens, cookies, API keys, or secrets here.
 * - `actorId` uses `ON DELETE SET NULL` so historical records survive account deletion.
 * - No update/delete endpoint is exposed in the admin dashboard.
 */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    actorRole: varchar("actor_role", { length: 24 }).notNull(),
    actorLabel: varchar("actor_label", { length: 160 }).notNull(),
    action: varchar("action", { length: 80 }).notNull(),
    entityType: varchar("entity_type", { length: 48 }).notNull(),
    entityId: varchar("entity_id", { length: 80 }).notNull(),
    summary: varchar("summary", { length: 400 }).notNull(),
    metadata: jsonb("metadata")
      .$type<Record<string, string | number | boolean | null | string[]>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_actor_idx").on(table.actorId),
    index("audit_logs_action_idx").on(table.action),
  ],
);

export type AuditLogRow = typeof auditLogs.$inferSelect;
export type NewAuditLogRow = typeof auditLogs.$inferInsert;
