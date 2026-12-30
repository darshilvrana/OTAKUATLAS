import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { catalogItems } from "./catalog-items";
import { contentTypeEnum } from "./enums";

export const reviewStatusEnum = pgEnum("review_status", [
  "PENDING",
  "APPROVED",
  "HIDDEN",
  "REJECTED",
]);

export const submissionKindEnum = pgEnum("submission_kind", [
  "NEW_ENTRY",
  "CORRECTION",
  "MISSING_METADATA",
  "BROKEN_LINK",
]);

export const submissionStatusEnum = pgEnum("submission_status", [
  "PENDING",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "NEEDS_CHANGES",
]);

export const reportTargetTypeEnum = pgEnum("report_target_type", [
  "REVIEW",
  "CATALOG_ITEM",
]);

export const reportReasonEnum = pgEnum("report_reason", [
  "INCORRECT_INFO",
  "BROKEN_LINK",
  "INAPPROPRIATE_DESCRIPTION",
  "NSFW_VIOLATION",
  "SPAM",
  "HARASSMENT_ABUSE",
  "OTHER",
]);

export const reportStatusEnum = pgEnum("report_status", [
  "OPEN",
  "UNDER_REVIEW",
  "RESOLVED",
  "DISMISSED",
]);

/**
 * Persistent user reviews on published catalog items.
 * - One review per `(catalog_item_id, user_id)` prevents duplicate active reviews.
 * - Defaults to `PENDING` so strict SFW General moderation runs before public display.
 * - Plain text only; never rendered as raw HTML.
 */
export const catalogReviews = pgTable(
  "catalog_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    catalogItemId: uuid("catalog_item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rating: smallint("rating"),
    title: varchar("title", { length: 140 }),
    body: text("body").notNull(),
    status: reviewStatusEnum("status").notNull().default("PENDING"),
    moderationNote: varchar("moderation_note", { length: 400 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("catalog_reviews_item_user_uidx").on(
      table.catalogItemId,
      table.userId,
    ),
    index("catalog_reviews_item_status_idx").on(
      table.catalogItemId,
      table.status,
      table.createdAt,
    ),
    index("catalog_reviews_user_idx").on(table.userId),
    check(
      "catalog_reviews_rating_range_chk",
      sql`${table.rating} IS NULL OR (${table.rating} >= 1 AND ${table.rating} <= 5)`,
    ),
    check(
      "catalog_reviews_body_nonempty_chk",
      sql`length(btrim(${table.body})) >= 10`,
    ),
  ],
);

/**
 * Genuine rating aggregate maintained transactionally from APPROVED reviews only.
 * Never holds fabricated placeholder scores or testimonial counts.
 */
export const catalogRatingAggregates = pgTable("catalog_rating_aggregates", {
  catalogItemId: uuid("catalog_item_id")
    .primaryKey()
    .references(() => catalogItems.id, { onDelete: "cascade" }),
  approvedReviewCount: integer("approved_review_count").notNull().default(0),
  ratedReviewCount: integer("rated_review_count").notNull().default(0),
  averageRating: numeric("average_rating", { precision: 3, scale: 2 }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Community catalog suggestions, corrections, metadata fixes, and broken-link reports.
 * Never publishes directly into `catalog_items`; approval flows through the
 * validated admin catalog workflow as DRAFT.
 */
export const catalogSubmissions = pgTable(
  "catalog_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    submissionKind: submissionKindEnum("submission_kind")
      .notNull()
      .default("NEW_ENTRY"),
    targetCatalogItemId: uuid("target_catalog_item_id").references(
      () => catalogItems.id,
      { onDelete: "set null" },
    ),
    proposedTitle: varchar("proposed_title", { length: 200 }).notNull(),
    proposedSlug: varchar("proposed_slug", { length: 160 }),
    contentType: contentTypeEnum("content_type"),
    officialUrl: varchar("official_url", { length: 2048 }),
    categoryName: varchar("category_name", { length: 120 }).notNull(),
    platformType: varchar("platform_type", { length: 80 }).notNull(),
    description: text("description").notNull(),
    additionalInfo: text("additional_info"),
    status: submissionStatusEnum("status").notNull().default("PENDING"),
    moderationNotes: varchar("moderation_notes", { length: 600 }),
    reviewedBy: uuid("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    approvedCatalogItemId: uuid("approved_catalog_item_id").references(
      () => catalogItems.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("catalog_submissions_status_created_idx").on(
      table.status,
      table.createdAt,
    ),
    index("catalog_submissions_user_idx").on(table.userId),
    check(
      "catalog_submissions_url_chk",
      sql`${table.officialUrl} IS NULL OR ${table.officialUrl} ~* '^https://'`,
    ),
  ],
);

/**
 * Abuse/correction reports. `reporterUserId` is strictly private and NEVER
 * exposed on public endpoints or responses.
 */
export const contentReports = pgTable(
  "content_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reporterUserId: uuid("reporter_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetType: reportTargetTypeEnum("target_type").notNull(),
    targetReviewId: uuid("target_review_id").references(() => catalogReviews.id, {
      onDelete: "cascade",
    }),
    targetCatalogItemId: uuid("target_catalog_item_id").references(
      () => catalogItems.id,
      { onDelete: "cascade" },
    ),
    reason: reportReasonEnum("reason").notNull(),
    explanation: text("explanation"),
    status: reportStatusEnum("status").notNull().default("OPEN"),
    moderationNotes: varchar("moderation_notes", { length: 600 }),
    resolutionSummary: varchar("resolution_summary", { length: 400 }),
    resolvedBy: uuid("resolved_by").references(() => users.id, {
      onDelete: "set null",
    }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("content_reports_status_created_idx").on(table.status, table.createdAt),
    index("content_reports_reporter_idx").on(table.reporterUserId),
    check(
      "content_reports_single_target_chk",
      sql`(${table.targetReviewId} IS NOT NULL) <> (${table.targetCatalogItemId} IS NOT NULL)`,
    ),
  ],
);

/**
 * Append-only moderation action history.
 */
export const moderationActions = pgTable(
  "moderation_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    actorRole: varchar("actor_role", { length: 24 }).notNull(),
    targetType: varchar("target_type", { length: 32 }).notNull(),
    targetId: varchar("target_id", { length: 80 }).notNull(),
    action: varchar("action", { length: 64 }).notNull(),
    reason: varchar("reason", { length: 400 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("moderation_actions_created_idx").on(table.createdAt),
    index("moderation_actions_target_idx").on(table.targetType, table.targetId),
  ],
);

/**
 * Internal persisted user notifications.
 * Strictly in-app only — no email, SMS, or push delivery is claimed.
 */
export const userNotifications = pgTable(
  "user_notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 48 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    message: varchar("message", { length: 500 }).notNull(),
    linkHref: varchar("link_href", { length: 255 }),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("user_notifications_user_read_idx").on(
      table.userId,
      table.isRead,
      table.createdAt,
    ),
  ],
);

export type ReviewStatusDb = (typeof reviewStatusEnum.enumValues)[number];
export type SubmissionKindDb = (typeof submissionKindEnum.enumValues)[number];
export type SubmissionStatusDb = (typeof submissionStatusEnum.enumValues)[number];
export type ReportTargetTypeDb = (typeof reportTargetTypeEnum.enumValues)[number];
export type ReportReasonDb = (typeof reportReasonEnum.enumValues)[number];
export type ReportStatusDb = (typeof reportStatusEnum.enumValues)[number];
