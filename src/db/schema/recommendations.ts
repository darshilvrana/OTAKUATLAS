import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { catalogItems } from "./catalog-items";

/**
 * Authenticated user bookmarks synced with PostgreSQL.
 * Also supplies genuine `most_bookmarked` aggregate counts (never fabricated
 * view counts or fake popularity telemetry).
 */
export const userBookmarks = pgTable(
  "user_bookmarks",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    catalogItemId: uuid("catalog_item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      name: "user_bookmarks_pk",
      columns: [table.userId, table.catalogItemId],
    }),
    index("user_bookmarks_item_idx").on(table.catalogItemId),
    index("user_bookmarks_user_created_idx").on(table.userId, table.createdAt),
  ],
);

/**
 * Explicit, privacy-conscious user personalization preferences.
 * Only explicit user-chosen interests are stored; no hidden inference profiles.
 */
export const userPreferences = pgTable("user_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  personalizationEnabled: boolean("personalization_enabled")
    .notNull()
    .default(true),
  preferredContentTypes: text("preferred_content_types")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  preferredCategoryIds: uuid("preferred_category_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  preferredGenreIds: uuid("preferred_genre_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  preferredTagIds: uuid("preferred_tag_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  preferredPlatformIds: uuid("preferred_platform_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Explicit, editorially verified relationships between catalog items
 * (e.g., companion tool, cross-medium pairing, similar theme).
 * Never fabricate adaptations, sequels, or official franchises here.
 */
export const catalogItemRelations = pgTable(
  "catalog_item_relations",
  {
    sourceItemId: uuid("source_item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "cascade" }),
    targetItemId: uuid("target_item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "cascade" }),
    relationType: varchar("relation_type", { length: 32 })
      .notNull()
      .default("RELATED"),
    note: varchar("note", { length: 240 }),
    isEditorial: boolean("is_editorial").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      name: "catalog_item_relations_pk",
      columns: [table.sourceItemId, table.targetItemId],
    }),
    index("catalog_item_relations_target_idx").on(table.targetItemId),
    check(
      "catalog_item_relations_no_self_chk",
      sql`${table.sourceItemId} <> ${table.targetItemId}`,
    ),
  ],
);

export type UserBookmarkRow = typeof userBookmarks.$inferSelect;
export type UserPreferenceRow = typeof userPreferences.$inferSelect;
export type CatalogItemRelationRow = typeof catalogItemRelations.$inferSelect;
