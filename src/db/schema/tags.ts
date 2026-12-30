import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { catalogItems } from "./catalog-items";

/**
 * General descriptive tags (e.g., "simulcast", "vertical-scroll", "official").
 */
export const tags = pgTable(
  "tags",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull().unique(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("tags_name_idx").on(table.name),
    check("tags_slug_format_chk", sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`),
  ],
);

/**
 * Editorial genres kept distinct from freeform tags for structured filtering
 * (e.g., "RPG", "MMO", "Adventure", "Strategy", "Narrative").
 */
export const genres = pgTable(
  "genres",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull().unique(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("genres_name_idx").on(table.name),
    check(
      "genres_slug_format_chk",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`,
    ),
  ],
);

export const catalogItemTags = pgTable(
  "catalog_item_tags",
  {
    catalogItemId: uuid("catalog_item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      name: "catalog_item_tags_pk",
      columns: [table.catalogItemId, table.tagId],
    }),
    index("catalog_item_tags_tag_idx").on(table.tagId),
  ],
);

export const catalogItemGenres = pgTable(
  "catalog_item_genres",
  {
    catalogItemId: uuid("catalog_item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "cascade" }),
    genreId: uuid("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      name: "catalog_item_genres_pk",
      columns: [table.catalogItemId, table.genreId],
    }),
    index("catalog_item_genres_genre_idx").on(table.genreId),
  ],
);

export type TagRow = typeof tags.$inferSelect;
export type GenreRow = typeof genres.$inferSelect;
