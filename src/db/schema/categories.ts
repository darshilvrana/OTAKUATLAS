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
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { catalogItems } from "./catalog-items";

/**
 * Hierarchical categories table (self-referencing `parent_id`).
 * Check constraint prevents direct self-referencing cycles.
 */
export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 140 }).notNull().unique(),
    description: text("description").notNull(),
    icon: varchar("icon", { length: 48 }).notNull().default("compass"),
    groupName: varchar("group_name", { length: 64 }).notNull(),
    accent: varchar("accent", { length: 20 }).notNull().default("cyan"),
    href: varchar("href", { length: 255 }).notNull().default("/explore"),
    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, {
      onDelete: "set null",
    }),
    displayOrder: integer("display_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("categories_parent_idx").on(table.parentId),
    index("categories_active_order_idx").on(table.isActive, table.displayOrder),
    index("categories_group_idx").on(table.groupName),
    check(
      "categories_slug_format_chk",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`,
    ),
    check(
      "categories_no_self_parent_chk",
      sql`${table.parentId} IS NULL OR ${table.parentId} <> ${table.id}`,
    ),
  ],
);

export const catalogItemCategories = pgTable(
  "catalog_item_categories",
  {
    catalogItemId: uuid("catalog_item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      name: "catalog_item_categories_pk",
      columns: [table.catalogItemId, table.categoryId],
    }),
    index("catalog_item_categories_category_idx").on(table.categoryId),
  ],
);

export type CategoryRow = typeof categories.$inferSelect;
export type NewCategoryRow = typeof categories.$inferInsert;
