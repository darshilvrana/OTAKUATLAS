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
import { platformTypeEnum } from "./enums";

/**
 * Supported delivery platforms (Web, Android, iOS, PC, Browser, Console, E-Reader, etc.).
 */
export const platforms = pgTable(
  "platforms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull().unique(),
    platformType: platformTypeEnum("platform_type").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("platforms_type_idx").on(table.platformType),
    check(
      "platforms_slug_format_chk",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`,
    ),
  ],
);

export const catalogItemPlatforms = pgTable(
  "catalog_item_platforms",
  {
    catalogItemId: uuid("catalog_item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "cascade" }),
    platformId: uuid("platform_id")
      .notNull()
      .references(() => platforms.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      name: "catalog_item_platforms_pk",
      columns: [table.catalogItemId, table.platformId],
    }),
    index("catalog_item_platforms_platform_idx").on(table.platformId),
  ],
);

export type PlatformRow = typeof platforms.$inferSelect;
