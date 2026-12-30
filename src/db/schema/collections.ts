import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { catalogItems } from "./catalog-items";
import { collectionStatusEnum } from "./enums";

/**
 * Curated editorial collections grouping related General catalog items.
 */
export const collections = pgTable(
  "collections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description").notNull(),
    categoryLabel: varchar("category_label", { length: 80 }).notNull(),
    realm: varchar("realm", { length: 32 }).notNull().default("anime"),
    coverImageUrl: varchar("cover_image_url", { length: 512 }),
    coverAlt: varchar("cover_alt", { length: 280 }),
    accent: varchar("accent", { length: 20 }).notNull().default("cyan"),
    focusTags: text("focus_tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    targetHref: varchar("target_href", { length: 255 })
      .notNull()
      .default("/explore"),
    status: collectionStatusEnum("status").notNull().default("DRAFT"),
    isFixture: boolean("is_fixture").notNull().default(false),
    displayOrder: integer("display_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("collections_status_order_idx").on(table.status, table.displayOrder),
    index("collections_realm_idx").on(table.realm),
    check(
      "collections_slug_format_chk",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`,
    ),
  ],
);

export const collectionItems = pgTable(
  "collection_items",
  {
    collectionId: uuid("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    catalogItemId: uuid("catalog_item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "cascade" }),
    displayOrder: integer("display_order").notNull().default(0),
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      name: "collection_items_pk",
      columns: [table.collectionId, table.catalogItemId],
    }),
    index("collection_items_order_idx").on(
      table.collectionId,
      table.displayOrder,
    ),
    index("collection_items_catalog_item_idx").on(table.catalogItemId),
  ],
);

export type CollectionRow = typeof collections.$inferSelect;
export type NewCollectionRow = typeof collections.$inferInsert;
