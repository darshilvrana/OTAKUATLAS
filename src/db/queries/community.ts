import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type { OtakuAtlasDb } from "@/db/client";
import {
  catalogItems,
  catalogRatingAggregates,
  catalogReviews,
  catalogSubmissions,
  contentReports,
  moderationActions,
  userNotifications,
  users,
} from "@/db/schema";
import { computeRatingAggregate, formatPrivateReporterLabel } from "@/lib/validation/community";

/**
 * Recomputes and persists genuine rating aggregate strictly from APPROVED
 * reviews inside the active DB transaction.
 */
export async function recalculateRatingAggregate(
  txOrDb: Pick<OtakuAtlasDb, "select" | "insert">,
  catalogItemId: string,
) {
  const approved = await txOrDb
    .select({ rating: catalogReviews.rating })
    .from(catalogReviews)
    .where(
      and(
        eq(catalogReviews.catalogItemId, catalogItemId),
        eq(catalogReviews.status, "APPROVED"),
      ),
    );

  const agg = computeRatingAggregate(approved);
  await txOrDb
    .insert(catalogRatingAggregates)
    .values({
      catalogItemId,
      approvedReviewCount: agg.approvedReviewCount,
      ratedReviewCount: agg.ratedReviewCount,
      averageRating: agg.averageRating,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: catalogRatingAggregates.catalogItemId,
      set: {
        approvedReviewCount: agg.approvedReviewCount,
        ratedReviewCount: agg.ratedReviewCount,
        averageRating: agg.averageRating,
        updatedAt: new Date(),
      },
    });

  return agg;
}

export async function recordModerationEvent(
  txOrDb: Pick<OtakuAtlasDb, "insert">,
  params: {
    actorId: string;
    actorRole: string;
    targetType: "REVIEW" | "SUBMISSION" | "REPORT";
    targetId: string;
    action: string;
    reason?: string | null;
  },
) {
  await txOrDb.insert(moderationActions).values({
    actorId: params.actorId,
    actorRole: params.actorRole,
    targetType: params.targetType,
    targetId: params.targetId,
    action: params.action,
    reason: params.reason ? params.reason.slice(0, 400) : null,
  });
}

export async function createInternalNotification(
  txOrDb: Pick<OtakuAtlasDb, "insert">,
  params: {
    userId: string;
    kind: string;
    title: string;
    message: string;
    linkHref?: string | null;
  },
) {
  const safeHref =
    params.linkHref &&
    params.linkHref.startsWith("/") &&
    !params.linkHref.startsWith("//")
      ? params.linkHref
      : null;

  await txOrDb.insert(userNotifications).values({
    userId: params.userId,
    kind: params.kind,
    title: params.title.slice(0, 160),
    message: params.message.slice(0, 500),
    linkHref: safeHref,
  });
}

/**
 * Public catalog detail page loader: returns ONLY approved reviews + aggregate.
 * Never exposes reporter IDs, emails, hidden/rejected reviews, or draft items.
 */
export async function loadItemReviewsBundle(
  db: OtakuAtlasDb,
  catalogItemId: string,
  viewerUserId?: string | null,
) {
  const [aggRows, approvedRows, viewerReviewRows] = await Promise.all([
    db
      .select()
      .from(catalogRatingAggregates)
      .where(eq(catalogRatingAggregates.catalogItemId, catalogItemId))
      .limit(1),
    db
      .select({
        id: catalogReviews.id,
        rating: catalogReviews.rating,
        title: catalogReviews.title,
        body: catalogReviews.body,
        createdAt: catalogReviews.createdAt,
        updatedAt: catalogReviews.updatedAt,
        authorName: users.name,
      })
      .from(catalogReviews)
      .innerJoin(users, eq(users.id, catalogReviews.userId))
      .where(
        and(
          eq(catalogReviews.catalogItemId, catalogItemId),
          eq(catalogReviews.status, "APPROVED"),
        ),
      )
      .orderBy(desc(catalogReviews.createdAt)),
    viewerUserId
      ? db
          .select({
            id: catalogReviews.id,
            rating: catalogReviews.rating,
            title: catalogReviews.title,
            body: catalogReviews.body,
            status: catalogReviews.status,
            moderationNote: catalogReviews.moderationNote,
            createdAt: catalogReviews.createdAt,
            updatedAt: catalogReviews.updatedAt,
          })
          .from(catalogReviews)
          .where(
            and(
              eq(catalogReviews.catalogItemId, catalogItemId),
              eq(catalogReviews.userId, viewerUserId),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
  ]);

  const agg = aggRows[0];
  return {
    aggregate: {
      approvedReviewCount: agg?.approvedReviewCount ?? approvedRows.length,
      ratedReviewCount: agg?.ratedReviewCount ?? 0,
      averageRating: agg?.averageRating ?? null,
    },
    reviews: approvedRows,
    myReview: viewerReviewRows[0] ?? null,
  };
}

export async function loadUserCommunityActivity(db: OtakuAtlasDb, userId: string) {
  const [reviews, submissions, reports, notifications] = await Promise.all([
    db
      .select({
        id: catalogReviews.id,
        rating: catalogReviews.rating,
        title: catalogReviews.title,
        body: catalogReviews.body,
        status: catalogReviews.status,
        moderationNote: catalogReviews.moderationNote,
        createdAt: catalogReviews.createdAt,
        itemTitle: catalogItems.title,
        itemSlug: catalogItems.slug,
      })
      .from(catalogReviews)
      .innerJoin(catalogItems, eq(catalogItems.id, catalogReviews.catalogItemId))
      .where(eq(catalogReviews.userId, userId))
      .orderBy(desc(catalogReviews.createdAt))
      .limit(30),
    db
      .select({
        id: catalogSubmissions.id,
        submissionKind: catalogSubmissions.submissionKind,
        proposedTitle: catalogSubmissions.proposedTitle,
        officialUrl: catalogSubmissions.officialUrl,
        categoryName: catalogSubmissions.categoryName,
        status: catalogSubmissions.status,
        moderationNotes: catalogSubmissions.moderationNotes,
        createdAt: catalogSubmissions.createdAt,
      })
      .from(catalogSubmissions)
      .where(eq(catalogSubmissions.userId, userId))
      .orderBy(desc(catalogSubmissions.createdAt))
      .limit(30),
    db
      .select({
        id: contentReports.id,
        targetType: contentReports.targetType,
        reason: contentReports.reason,
        status: contentReports.status,
        resolutionSummary: contentReports.resolutionSummary,
        createdAt: contentReports.createdAt,
      })
      .from(contentReports)
      .where(eq(contentReports.reporterUserId, userId))
      .orderBy(desc(contentReports.createdAt))
      .limit(30),
    db
      .select()
      .from(userNotifications)
      .where(eq(userNotifications.userId, userId))
      .orderBy(desc(userNotifications.createdAt))
      .limit(30),
  ]);

  return { reviews, submissions, reports, notifications };
}

/**
 * Moderation queue loader (protected server-side by `submission:moderate`).
 * Masks reporter email/UUID to preserve privacy even inside the moderation table.
 */
export async function loadModerationDashboardData(db: OtakuAtlasDb) {
  const [submissions, reviews, reports, history] = await Promise.all([
    db
      .select({
        id: catalogSubmissions.id,
        submissionKind: catalogSubmissions.submissionKind,
        proposedTitle: catalogSubmissions.proposedTitle,
        contentType: catalogSubmissions.contentType,
        officialUrl: catalogSubmissions.officialUrl,
        categoryName: catalogSubmissions.categoryName,
        platformType: catalogSubmissions.platformType,
        description: catalogSubmissions.description,
        additionalInfo: catalogSubmissions.additionalInfo,
        status: catalogSubmissions.status,
        moderationNotes: catalogSubmissions.moderationNotes,
        createdAt: catalogSubmissions.createdAt,
        submitterLabel: users.name,
      })
      .from(catalogSubmissions)
      .innerJoin(users, eq(users.id, catalogSubmissions.userId))
      .orderBy(desc(catalogSubmissions.createdAt))
      .limit(50),
    db
      .select({
        id: catalogReviews.id,
        rating: catalogReviews.rating,
        title: catalogReviews.title,
        body: catalogReviews.body,
        status: catalogReviews.status,
        moderationNote: catalogReviews.moderationNote,
        createdAt: catalogReviews.createdAt,
        authorName: users.name,
        itemTitle: catalogItems.title,
        itemSlug: catalogItems.slug,
      })
      .from(catalogReviews)
      .innerJoin(users, eq(users.id, catalogReviews.userId))
      .innerJoin(catalogItems, eq(catalogItems.id, catalogReviews.catalogItemId))
      .orderBy(desc(catalogReviews.createdAt))
      .limit(50),
    db
      .select({
        id: contentReports.id,
        reporterUserId: contentReports.reporterUserId,
        targetType: contentReports.targetType,
        targetReviewId: contentReports.targetReviewId,
        targetCatalogItemId: contentReports.targetCatalogItemId,
        reason: contentReports.reason,
        explanation: contentReports.explanation,
        status: contentReports.status,
        moderationNotes: contentReports.moderationNotes,
        resolutionSummary: contentReports.resolutionSummary,
        createdAt: contentReports.createdAt,
      })
      .from(contentReports)
      .orderBy(desc(contentReports.createdAt))
      .limit(50),
    db
      .select({
        id: moderationActions.id,
        actorRole: moderationActions.actorRole,
        targetType: moderationActions.targetType,
        targetId: moderationActions.targetId,
        action: moderationActions.action,
        reason: moderationActions.reason,
        createdAt: moderationActions.createdAt,
      })
      .from(moderationActions)
      .orderBy(desc(moderationActions.createdAt))
      .limit(50),
  ]);

  return {
    submissions,
    reviews,
    reports: reports.map(({ reporterUserId, ...rest }) => ({
      ...rest,
      reporterAlias: formatPrivateReporterLabel(reporterUserId),
    })),
    history,
  };
}
