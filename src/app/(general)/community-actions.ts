"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import {
  catalogItems,
  catalogReviews,
  catalogSubmissions,
  contentReports,
  userNotifications,
} from "@/db/schema";
import { recalculateRatingAggregate } from "@/db/queries/community";
import { AuthError, requireAuth } from "@/lib/auth/session";
import { checkCommunityRateLimit } from "@/lib/community/rate-limit";
import {
  detectObviousSpam,
  reportCreateSchema,
  reviewEditSchema,
  reviewInputSchema,
  submissionCreateSchema,
} from "@/lib/validation/community";
import { CATALOG_CACHE_TAG } from "@/server/search/search-service";

export type CommunityActionResult<T = undefined> =
  | { ok: true; data: T; message: string }
  | { ok: false; code: string; error: string };

function mapError(error: unknown): CommunityActionResult<never> {
  if (error instanceof AuthError) {
    return { ok: false, code: error.code, error: error.message };
  }
  if (error instanceof z.ZodError) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      error: error.issues[0]?.message ?? "Please review your input.",
    };
  }
  const safe = sanitizeDbError(error);
  if (safe.code === "23505") {
    return {
      ok: false,
      code: "DUPLICATE_RECORD",
      error: "You have already submitted this review or entry.",
    };
  }
  console.error("[community:action]", safe.code, safe.message);
  return {
    ok: false,
    code: safe.isUnavailable ? "DB_UNAVAILABLE" : "ACTION_FAILED",
    error: "Unable to complete your request right now.",
  };
}

export async function submitReviewAction(
  rawInput: unknown,
): Promise<CommunityActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    const input = reviewInputSchema.parse(rawInput);
    const spam = detectObviousSpam(`${input.title ?? ""} ${input.body}`);
    if (spam.flagged) {
      return { ok: false, code: "SPAM_BLOCKED", error: spam.reason ?? "Content flagged as spam." };
    }

    const db = getDb();
    const limit = await checkCommunityRateLimit(db, `review:${session.user.id}`, 5, 300);
    if (!limit.allowed) {
      return {
        ok: false,
        code: "RATE_LIMITED",
        error: `Please wait ${limit.retryAfterSeconds}s before submitting another review.`,
      };
    }

    const [item] = await db
      .select({ id: catalogItems.id, slug: catalogItems.slug })
      .from(catalogItems)
      .where(
        and(eq(catalogItems.id, input.catalogItemId), eq(catalogItems.status, "PUBLISHED")),
      )
      .limit(1);
    if (!item) {
      return { ok: false, code: "NOT_FOUND", error: "Published catalog entry not found." };
    }

    const [existing] = await db
      .select({ id: catalogReviews.id })
      .from(catalogReviews)
      .where(
        and(
          eq(catalogReviews.catalogItemId, input.catalogItemId),
          eq(catalogReviews.userId, session.user.id),
        ),
      )
      .limit(1);
    if (existing) {
      return {
        ok: false,
        code: "DUPLICATE_REVIEW",
        error: "You already wrote a review for this entry. Edit your existing review instead.",
      };
    }

    const [created] = await db
      .insert(catalogReviews)
      .values({
        catalogItemId: input.catalogItemId,
        userId: session.user.id,
        rating: input.rating ?? null,
        title: input.title ?? null,
        body: input.body,
        status: "PENDING",
      })
      .returning({ id: catalogReviews.id });

    if (!created) throw new Error("Review insert returned no row.");

    revalidatePath(`/item/${item.slug}`);
    revalidatePath("/account");
    revalidatePath("/admin/moderation");
    return {
      ok: true,
      data: created,
      message: "Review submitted and queued for SFW moderation before public display.",
    };
  } catch (error) {
    return mapError(error);
  }
}

export async function editOwnReviewAction(
  rawInput: unknown,
): Promise<CommunityActionResult> {
  try {
    const session = await requireAuth();
    const input = reviewEditSchema.parse(rawInput);
    const spam = detectObviousSpam(`${input.title ?? ""} ${input.body}`);
    if (spam.flagged) {
      return { ok: false, code: "SPAM_BLOCKED", error: spam.reason ?? "Content flagged as spam." };
    }

    const db = getDb();
    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: catalogReviews.id,
          userId: catalogReviews.userId,
          catalogItemId: catalogReviews.catalogItemId,
        })
        .from(catalogReviews)
        .where(eq(catalogReviews.id, input.reviewId))
        .limit(1);

      if (!existing || existing.userId !== session.user.id) return null;

      await tx
        .update(catalogReviews)
        .set({
          rating: input.rating ?? null,
          title: input.title ?? null,
          body: input.body,
          // Return edited reviews to moderation so edited text stays strictly SFW.
          status: "PENDING",
          updatedAt: new Date(),
        })
        .where(eq(catalogReviews.id, input.reviewId));

      await recalculateRatingAggregate(tx, existing.catalogItemId);
      return existing.catalogItemId;
    });

    if (!updated) {
      return { ok: false, code: "FORBIDDEN", error: "You can only edit your own reviews." };
    }

    revalidatePath("/account");
    revalidatePath("/admin/moderation");
    updateTag(CATALOG_CACHE_TAG);
    return {
      ok: true,
      data: undefined,
      message: "Review updated and returned to moderation queue.",
    };
  } catch (error) {
    return mapError(error);
  }
}

export async function deleteOwnReviewAction(
  reviewId: string,
): Promise<CommunityActionResult> {
  try {
    const session = await requireAuth();
    const validId = z.string().uuid().parse(reviewId);
    const db = getDb();

    const deleted = await db.transaction(async (tx) => {
      const [row] = await tx
        .select({
          id: catalogReviews.id,
          userId: catalogReviews.userId,
          catalogItemId: catalogReviews.catalogItemId,
        })
        .from(catalogReviews)
        .where(eq(catalogReviews.id, validId))
        .limit(1);

      if (!row || row.userId !== session.user.id) return null;
      await tx.delete(catalogReviews).where(eq(catalogReviews.id, validId));
      await recalculateRatingAggregate(tx, row.catalogItemId);
      return row;
    });

    if (!deleted) {
      return { ok: false, code: "FORBIDDEN", error: "Review not found or not owned by you." };
    }

    revalidatePath("/account");
    revalidatePath("/admin/moderation");
    return { ok: true, data: undefined, message: "Review deleted." };
  } catch (error) {
    return mapError(error);
  }
}

export async function submitCatalogSuggestionAction(
  rawInput: unknown,
): Promise<CommunityActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    const input = submissionCreateSchema.parse(rawInput);
    const spam = detectObviousSpam(
      `${input.proposedTitle} ${input.description} ${input.additionalInfo ?? ""}`,
    );
    if (spam.flagged) {
      return { ok: false, code: "SPAM_BLOCKED", error: spam.reason ?? "Submission flagged as spam." };
    }

    const db = getDb();
    const limit = await checkCommunityRateLimit(
      db,
      `submission:${session.user.id}`,
      5,
      600,
    );
    if (!limit.allowed) {
      return {
        ok: false,
        code: "RATE_LIMITED",
        error: `Please wait ${limit.retryAfterSeconds}s before sending another submission.`,
      };
    }

    // Prevent duplicate active submissions by same user for identical title
    const existingActive = await db
      .select({ id: catalogSubmissions.id, proposedTitle: catalogSubmissions.proposedTitle })
      .from(catalogSubmissions)
      .where(
        and(
          eq(catalogSubmissions.userId, session.user.id),
          inArray(catalogSubmissions.status, ["PENDING", "UNDER_REVIEW"]),
        ),
      );
    const dup = existingActive.find(
      (row) => row.proposedTitle.trim().toLowerCase() === input.proposedTitle.trim().toLowerCase(),
    );
    if (dup) {
      return {
        ok: false,
        code: "DUPLICATE_SUBMISSION",
        error: "You already have a pending submission with that title.",
      };
    }

    const [created] = await db
      .insert(catalogSubmissions)
      .values({
        userId: session.user.id,
        submissionKind: input.submissionKind,
        targetCatalogItemId: input.targetCatalogItemId ?? null,
        proposedTitle: input.proposedTitle,
        contentType: input.contentType ?? null,
        officialUrl: input.officialUrl ?? null,
        categoryName: input.categoryName,
        platformType: input.platformType,
        description: input.description,
        additionalInfo: input.additionalInfo ?? null,
        status: "PENDING",
      })
      .returning({ id: catalogSubmissions.id });

    if (!created) throw new Error("Submission insert returned no row.");

    revalidatePath("/account");
    revalidatePath("/admin/moderation");
    return {
      ok: true,
      data: created,
      message: "Submission received and queued for review. Nothing is published automatically.",
    };
  } catch (error) {
    return mapError(error);
  }
}

export async function submitContentReportAction(
  rawInput: unknown,
): Promise<CommunityActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    const input = reportCreateSchema.parse(rawInput);

    if (input.explanation) {
      const spam = detectObviousSpam(input.explanation);
      if (spam.flagged) {
        return { ok: false, code: "SPAM_BLOCKED", error: spam.reason ?? "Report flagged as spam." };
      }
    }

    const db = getDb();
    const limit = await checkCommunityRateLimit(db, `report:${session.user.id}`, 10, 600);
    if (!limit.allowed) {
      return {
        ok: false,
        code: "RATE_LIMITED",
        error: `Please wait ${limit.retryAfterSeconds}s before submitting another report.`,
      };
    }

    const isReview = input.targetType === "REVIEW";
    if (isReview) {
      const [rev] = await db
        .select({ id: catalogReviews.id })
        .from(catalogReviews)
        .where(eq(catalogReviews.id, input.targetId))
        .limit(1);
      if (!rev) return { ok: false, code: "NOT_FOUND", error: "Review not found." };
    } else {
      const [item] = await db
        .select({ id: catalogItems.id })
        .from(catalogItems)
        .where(and(eq(catalogItems.id, input.targetId), eq(catalogItems.status, "PUBLISHED")))
        .limit(1);
      if (!item) return { ok: false, code: "NOT_FOUND", error: "Catalog entry not found." };
    }

    const dupWhere = isReview
      ? and(
          eq(contentReports.reporterUserId, session.user.id),
          eq(contentReports.targetReviewId, input.targetId),
          inArray(contentReports.status, ["OPEN", "UNDER_REVIEW"]),
        )
      : and(
          eq(contentReports.reporterUserId, session.user.id),
          eq(contentReports.targetCatalogItemId, input.targetId),
          inArray(contentReports.status, ["OPEN", "UNDER_REVIEW"]),
        );
    const [existing] = await db.select({ id: contentReports.id }).from(contentReports).where(dupWhere).limit(1);
    if (existing) {
      return {
        ok: false,
        code: "DUPLICATE_REPORT",
        error: "You already have an open report for this item.",
      };
    }

    const [created] = await db
      .insert(contentReports)
      .values({
        reporterUserId: session.user.id,
        targetType: input.targetType,
        targetReviewId: isReview ? input.targetId : null,
        targetCatalogItemId: isReview ? null : input.targetId,
        reason: input.reason,
        explanation: input.explanation ?? null,
        status: "OPEN",
      })
      .returning({ id: contentReports.id });

    if (!created) throw new Error("Report insert returned no row.");

    revalidatePath("/account");
    revalidatePath("/admin/moderation");
    return {
      ok: true,
      data: created,
      message: "Report submitted privately to our moderation queue. Your identity is never shown publicly.",
    };
  } catch (error) {
    return mapError(error);
  }
}

export async function markNotificationReadAction(
  notificationId: string,
): Promise<CommunityActionResult> {
  try {
    const session = await requireAuth();
    const validId = z.string().uuid().parse(notificationId);
    await getDb()
      .update(userNotifications)
      .set({ isRead: true })
      .where(
        and(
          eq(userNotifications.id, validId),
          eq(userNotifications.userId, session.user.id),
        ),
      );
    revalidatePath("/account");
    return { ok: true, data: undefined, message: "Marked read." };
  } catch (error) {
    return mapError(error);
  }
}

export async function markAllNotificationsReadAction(): Promise<CommunityActionResult> {
  try {
    const session = await requireAuth();
    await getDb()
      .update(userNotifications)
      .set({ isRead: true })
      .where(eq(userNotifications.userId, session.user.id));
    revalidatePath("/account");
    return { ok: true, data: undefined, message: "All notifications marked read." };
  } catch (error) {
    return mapError(error);
  }
}
