import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { catalogItems } from "./catalog-items";
import { collections } from "./collections";
import { editorialSectionEnum } from "./enums";

/**
 * Editorial homepage placements.
 *
 * Honesty note: `isEditorialCuration` explicitly distinguishes curated
 * placements from measured popularity/trending analytics. Nothing placed in
 * `TRENDING_EDITORIAL` should be presented as measured live traffic.
 */
export const editorialPlacements = pgTable(
  "editorial_placements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sectionKey: editorialSectionEnum("section_key").notNull(),
    catalogItemId: uuid("catalog_item_id").references(() => catalogItems.id, {
      onDelete: "cascade",
    }),
    collectionId: uuid("collection_id").references(() => collections.id, {
      onDelete: "cascade",
    }),
    titleOverride: varchar("title_override", { length: 200 }),
    summaryOverride: varchar("summary_override", { length: 400 }),
    isEditorialCuration: boolean("is_editorial_curation").notNull().default(true),
    displayOrder: integer("display_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("editorial_section_active_order_idx").on(
      table.sectionKey,
      table.isActive,
      table.displayOrder,
    ),
    check(
      "editorial_single_target_chk",
      sql`(${table.catalogItemId} IS NOT NULL) <> (${table.collectionId} IS NOT NULL)`,
    ),
    check(
      "editorial_schedule_window_chk",
      sql`${table.endsAt} IS NULL OR ${table.startsAt} IS NULL OR ${table.endsAt} > ${table.startsAt}`,
    ),
  ],
);

export type EditorialPlacementRow = typeof editorialPlacements.$inferSelect;
