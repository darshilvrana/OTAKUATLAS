"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import {
  catalogItems,
  catalogReviews,
  catalogSubmissions,
  contentReports,
} from "@/db/schema";
import {
  createInternalNotification,
  recalculateRatingAggregate,
  recordModerationEvent,
} from "@/db/queries/community";
import { recordAuditLog } from "@/lib/admin/audit";
import { requireAdminActionSession } from "@/lib/auth/admin-access";
import { AuthError } from "@/lib/auth/session";
import { adminCatalogCreateSchema, toSlug } from "@/lib/validation/admin";
import {
  canPerformModerationAction,
  moderateReportSchema,
  moderateReviewSchema,
  moderateSubmissionSchema,
} from "@/lib/validation/community";
import { CATALOG_CACHE_TAG } from "@/server/search/search-service";

export type ModerationActionResult<T = undefined> =
  | { ok: true; data: T; message: string }
  | { ok: false; code: string; error: string };

function mapError(error: unknown): ModerationActionResult<never> {
  if (error instanceof AuthError) {
    return { ok: false, code: error.code, error: error.message };
  }
  if (error instanceof z.ZodError) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      error: error.issues[0]?.message ?? "Invalid moderation request.",
    };
  }
  const safe = sanitizeDbError(error);
  if (safe.code === "23505") {
    return {
      ok: false,
      code: "DUPLICATE_RECORD",
      error: "A catalog entry with that slug already exists.",
    };
  }
  console.error("[moderation:action]", safe.code, safe.message);
  return {
    ok: false,
    code: safe.isUnavailable ? "DB_UNAVAILABLE" : "ACTION_FAILED",
    error: "Moderation action could not be completed.",
  };
}

export async function moderateReviewAction(
  rawInput: unknown,
): Promise<ModerationActionResult> {
  try {
    const session = await requireAdminActionSession("submission:moderate");
    if (!canPerformModerationAction(session.user.role, session.user.status, "review_mod")) {
      return { ok: false, code: "FORBIDDEN", error: "Insufficient moderation privileges." };
    }
    const input = moderateReviewSchema.parse(rawInput);
    const db = getDb();

    const ok = await db.transaction(async (tx) => {
      const [review] = await tx
        .select()
        .from(catalogReviews)
        .where(eq(catalogReviews.id, input.reviewId))
        .limit(1);
      if (!review) return null;

      await tx
        .update(catalogReviews)
        .set({
          status: input.decision,
          moderationNote: input.moderationNote ?? null,
          updatedAt: new Date(),
        })
        .where(eq(catalogReviews.id, input.reviewId));

      await recalculateRatingAggregate(tx, review.catalogItemId);

      await recordModerationEvent(tx, {
        actorId: session.user.id,
        actorRole: session.user.role,
        targetType: "REVIEW",
        targetId: review.id,
        action: `review.${input.decision.toLowerCase()}`,
        reason: input.moderationNote ?? null,
      });

      await recordAuditLog(tx, {
        actor: session.user,
        action: `moderation.review_${input.decision.toLowerCase()}`,
        entityType: "catalog_item",
        entityId: review.catalogItemId,
        summary: `Moderated review ${review.id.slice(0, 8)} to ${input.decision}.`,
      });

      await createInternalNotification(tx, {
        userId: review.userId,
        kind: "REVIEW_MODERATED",
        title: `Review ${input.decision.toLowerCase()}`,
        message: input.moderationNote
          ? `Your review status changed to ${input.decision}. Note: ${input.moderationNote}`
          : `Your review status changed to ${input.decision}.`,
        linkHref: "/account",
      });

      return review;
    });

    if (!ok) return { ok: false, code: "NOT_FOUND", error: "Review not found." };
    revalidatePath("/admin/moderation");
    revalidatePath("/account");
    updateTag(CATALOG_CACHE_TAG);
    return {
      ok: true,
      data: undefined,
      message: `Review marked ${input.decision} and rating aggregate recalculated.`,
    };
  } catch (error) {
    return mapError(error);
  }
}

export async function moderateSubmissionAction(
  rawInput: unknown,
): Promise<ModerationActionResult<{ stagedCatalogItemId?: string }>> {
  try {
    const session = await requireAdminActionSession("submission:moderate");
    const input = moderateSubmissionSchema.parse(rawInput);

    // Approving into `catalog_items` requires `ADMIN`/`OWNER` (`catalog:manage`).
    const requiredAction =
      input.decision === "APPROVED" ? "submission_approve_stage" : "submission_triage";
    if (!canPerformModerationAction(session.user.role, session.user.status, requiredAction)) {
      return {
        ok: false,
        code: "FORBIDDEN",
        error: "Only ADMIN or OWNER may approve submissions into the catalog.",
      };
    }

    const db = getDb();
    const result = await db.transaction(async (tx) => {
      const [sub] = await tx
        .select()
        .from(catalogSubmissions)
        .where(eq(catalogSubmissions.id, input.submissionId))
        .limit(1);
      if (!sub) return null;

      let stagedCatalogItemId: string | undefined;

      // Approval stages NEW_ENTRY strictly through the Phase 8 catalog schema as DRAFT.
      if (input.decision === "APPROVED" && sub.submissionKind === "NEW_ENTRY") {
        const chosenType = input.contentType ?? sub.contentType ?? "ANIME";
        const slugBase = toSlug(sub.proposedSlug || sub.proposedTitle) || `entry-${sub.id.slice(0, 8)}`;
        const validated = adminCatalogCreateSchema.parse({
          title: sub.proposedTitle,
          slug: slugBase,
          shortDescription: sub.description.slice(0, 320),
          description: sub.description,
          contentType: chosenType,
          status: "DRAFT",
          subcategory: sub.categoryName.slice(0, 80),
          officialWebsiteUrl: sub.officialUrl ?? null,
          primaryExternalUrl: sub.officialUrl ?? null,
          verificationStatus: "PENDING",
        });

        const [createdItem] = await tx
          .insert(catalogItems)
          .values({
            title: validated.title,
            slug: validated.slug,
            shortDescription: validated.shortDescription,
            description: validated.description,
            contentType: validated.contentType,
            status: "DRAFT",
            subcategory: validated.subcategory,
            officialWebsiteUrl: validated.officialWebsiteUrl ?? null,
            primaryExternalUrl: validated.primaryExternalUrl ?? null,
            verificationStatus: "PENDING",
            monogram: validated.title.slice(0, 2).toUpperCase(),
            accent: "cyan",
            isFixture: false,
            createdBy: session.user.id,
            updatedBy: session.user.id,
          })
          .returning({ id: catalogItems.id });

        stagedCatalogItemId = createdItem?.id;
      }

      await tx
        .update(catalogSubmissions)
        .set({
          status: input.decision,
          moderationNotes: input.moderationNotes ?? null,
          reviewedBy: session.user.id,
          reviewedAt: new Date(),
          approvedCatalogItemId: stagedCatalogItemId ?? sub.approvedCatalogItemId,
          updatedAt: new Date(),
        })
        .where(eq(catalogSubmissions.id, input.submissionId));

      await recordModerationEvent(tx, {
        actorId: session.user.id,
        actorRole: session.user.role,
        targetType: "SUBMISSION",
        targetId: sub.id,
        action: `submission.${input.decision.toLowerCase()}`,
        reason: input.moderationNotes ?? null,
      });

      await recordAuditLog(tx, {
        actor: session.user,
        action: `moderation.submission_${input.decision.toLowerCase()}`,
        entityType: "catalog_item",
        entityId: stagedCatalogItemId ?? sub.id,
        summary: `${input.decision} submission "${sub.proposedTitle}"${stagedCatalogItemId ? " (staged as DRAFT)" : ""}.`,
      });

      const notifKind =
        input.decision === "APPROVED"
          ? "SUBMISSION_APPROVED"
          : input.decision === "REJECTED"
            ? "SUBMISSION_REJECTED"
            : "SUBMISSION_NEEDS_CHANGES";

      await createInternalNotification(tx, {
        userId: sub.userId,
        kind: notifKind,
        title: `Submission ${input.decision.replace("_", " ").toLowerCase()}`,
        message: input.moderationNotes
          ? `"${sub.proposedTitle}": ${input.moderationNotes}`
          : `"${sub.proposedTitle}" moved to ${input.decision}.`,
        linkHref: "/account",
      });

      return { stagedCatalogItemId };
    });

    if (!result) return { ok: false, code: "NOT_FOUND", error: "Submission not found." };
    revalidatePath("/admin/moderation");
    revalidatePath("/admin/catalog");
    revalidatePath("/account");
    updateTag(CATALOG_CACHE_TAG);
    return {
      ok: true,
      data: result,
      message: result.stagedCatalogItemId
        ? "Submission approved and staged as a DRAFT catalog entry for final review."
        : `Submission updated to ${input.decision}.`,
    };
  } catch (error) {
    return mapError(error);
  }
}

export async function moderateReportAction(
  rawInput: unknown,
): Promise<ModerationActionResult> {
  try {
    const session = await requireAdminActionSession("submission:moderate");
    if (!canPerformModerationAction(session.user.role, session.user.status, "report_mod")) {
      return { ok: false, code: "FORBIDDEN", error: "Insufficient moderation privileges." };
    }
    const input = moderateReportSchema.parse(rawInput);
    const db = getDb();

    const updated = await db.transaction(async (tx) => {
      const [report] = await tx
        .select()
        .from(contentReports)
        .where(eq(contentReports.id, input.reportId))
        .limit(1);
      if (!report) return null;

      if (input.hideReportedReview && report.targetReviewId) {
        const [rev] = await tx
          .update(catalogReviews)
          .set({ status: "HIDDEN", updatedAt: new Date() })
          .where(eq(catalogReviews.id, report.targetReviewId))
          .returning({ catalogItemId: catalogReviews.catalogItemId });
        if (rev) {
          await recalculateRatingAggregate(tx, rev.catalogItemId);
        }
      }

      await tx
        .update(contentReports)
        .set({
          status: input.status,
          moderationNotes: input.moderationNotes ?? null,
          resolutionSummary: input.resolutionSummary ?? null,
          resolvedBy: session.user.id,
          resolvedAt:
            input.status === "RESOLVED" || input.status === "DISMISSED" ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(contentReports.id, input.reportId));

      await recordModerationEvent(tx, {
        actorId: session.user.id,
        actorRole: session.user.role,
        targetType: "REPORT",
        targetId: report.id,
        action: `report.${input.status.toLowerCase()}`,
        reason: input.resolutionSummary ?? input.moderationNotes ?? null,
      });

      await recordAuditLog(tx, {
        actor: session.user,
        action: `moderation.report_${input.status.toLowerCase()}`,
        entityType: "catalog_item",
        entityId: report.targetCatalogItemId ?? report.id,
        summary: `Updated report ${report.id.slice(0, 8)} to ${input.status}.`,
      });

      if (input.status === "RESOLVED" || input.status === "DISMISSED") {
        await createInternalNotification(tx, {
          userId: report.reporterUserId,
          kind: "REPORT_RESOLVED",
          title: `Report ${input.status.toLowerCase()}`,
          message:
            input.resolutionSummary ??
            `Your submitted report was reviewed and marked ${input.status}.`,
          linkHref: "/account",
        });
      }

      return report;
    });

    if (!updated) return { ok: false, code: "NOT_FOUND", error: "Report not found." };
    revalidatePath("/admin/moderation");
    revalidatePath("/account");
    return { ok: true, data: undefined, message: `Report marked ${input.status}.` };
  } catch (error) {
    return mapError(error);
  }
}
