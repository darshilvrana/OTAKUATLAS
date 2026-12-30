import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import {
  catalogStatusEnum,
  contentTypeEnum,
  playModeEnum,
  pricingModelEnum,
  registrationRequirementEnum,
  verificationStatusEnum,
} from "./enums";

/**
 * Central catalog table for OtakuAtlas (General — strictly SFW).
 *
 * - Uses UUID PKs and timestamptz timestamps.
 * - `isFixture` explicitly separates development/illustrative fixtures from
 *   future verified real-world entries.
 * - `createdBy` / `updatedBy` remain nullable UUID references ready for
 *   future Phase 7+ user accounts (no fake user records created in Phase 6).
 */
export const catalogItems = pgTable(
  "catalog_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    title: varchar("title", { length: 200 }).notNull(),
    alternativeTitles: text("alternative_titles")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    shortDescription: varchar("short_description", { length: 320 }).notNull(),
    description: text("description").notNull(),
    contentType: contentTypeEnum("content_type").notNull(),
    status: catalogStatusEnum("status").notNull().default("DRAFT"),
    pricingModel: pricingModelEnum("pricing_model").notNull().default("FREE"),
    registrationRequired: registrationRequirementEnum("registration_required")
      .notNull()
      .default("OPTIONAL"),
    playMode: playModeEnum("play_mode"),
    verificationStatus: verificationStatusEnum("verification_status")
      .notNull()
      .default("ILLUSTRATIVE"),
    monogram: varchar("monogram", { length: 4 }).notNull().default("OA"),
    accent: varchar("accent", { length: 20 }).notNull().default("cyan"),
    subcategory: varchar("subcategory", { length: 80 }).notNull(),
    supportedLanguages: text("supported_languages")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    features: text("features")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    limitations: text("limitations")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    coverImageUrl: varchar("cover_image_url", { length: 512 }),
    bannerImageUrl: varchar("banner_image_url", { length: 512 }),
    primaryExternalUrl: varchar("primary_external_url", { length: 2048 }),
    officialWebsiteUrl: varchar("official_website_url", { length: 2048 }),
    isFixture: boolean("is_fixture").notNull().default(false),
    releaseDate: date("release_date"),
    publicationDate: date("publication_date"),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("catalog_items_title_idx").on(table.title),
    index("catalog_items_content_type_idx").on(table.contentType),
    index("catalog_items_status_idx").on(table.status),
    index("catalog_items_status_type_pub_idx").on(
      table.status,
      table.contentType,
      table.publishedAt,
    ),
    index("catalog_items_release_date_idx").on(table.releaseDate),
    index("catalog_items_publication_date_idx").on(table.publicationDate),
    check(
      "catalog_items_slug_format_chk",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`,
    ),
    check(
      "catalog_items_title_nonempty_chk",
      sql`length(btrim(${table.title})) >= 2`,
    ),
    check(
      "catalog_items_primary_url_chk",
      sql`${table.primaryExternalUrl} IS NULL OR ${table.primaryExternalUrl} ~* '^https?://'`,
    ),
    check(
      "catalog_items_official_url_chk",
      sql`${table.officialWebsiteUrl} IS NULL OR ${table.officialWebsiteUrl} ~* '^https?://'`,
    ),
  ],
);

export type CatalogItemRow = typeof catalogItems.$inferSelect;
export type NewCatalogItemRow = typeof catalogItems.$inferInsert;
