import { z } from "zod";
import { parseSafeExternalUrl } from "@/lib/security/url";

export const REVIEW_STATUSES = ["PENDING", "APPROVED", "HIDDEN", "REJECTED"] as const;
export const SUBMISSION_KINDS = [
  "NEW_ENTRY",
  "CORRECTION",
  "MISSING_METADATA",
  "BROKEN_LINK",
] as const;
export const SUBMISSION_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "NEEDS_CHANGES",
] as const;
export const REPORT_TARGET_TYPES = ["REVIEW", "CATALOG_ITEM"] as const;
export const REPORT_REASONS = [
  "INCORRECT_INFO",
  "BROKEN_LINK",
  "INAPPROPRIATE_DESCRIPTION",
  "NSFW_VIOLATION",
  "SPAM",
  "HARASSMENT_ABUSE",
  "OTHER",
] as const;
export const REPORT_STATUSES = [
  "OPEN",
  "UNDER_REVIEW",
  "RESOLVED",
  "DISMISSED",
] as const;

const EXECUTABLE_HTML_PATTERN =
  /<\s*(script|iframe|object|embed|svg|style|link|meta)\b|javascript\s*:|on[a-z]+\s*=/i;

const safePlainText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`)
    .refine((val) => !EXECUTABLE_HTML_PATTERN.test(val), {
      message: `${label} must be plain text and cannot contain executable HTML or script patterns.`,
    });

const safeHttpsOptionalUrl = z
  .string()
  .trim()
  .max(2048)
  .nullable()
  .optional()
  .transform((val, ctx) => {
    if (!val) return null;
    const parsed = parseSafeExternalUrl(val);
    if (!parsed || parsed.protocol !== "https:") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Official URLs must start with https:// and contain no embedded credentials.",
      });
      return z.NEVER;
    }
    return parsed.toString();
  });

export const reviewInputSchema = z
  .object({
    catalogItemId: z.string().uuid(),
    rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
    title: safePlainText(2, 140, "Review title").nullable().optional(),
    body: safePlainText(10, 2000, "Review text"),
  })
  .strict();

export const reviewEditSchema = z
  .object({
    reviewId: z.string().uuid(),
    rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
    title: safePlainText(2, 140, "Review title").nullable().optional(),
    body: safePlainText(10, 2000, "Review text"),
  })
  .strict();

export const submissionCreateSchema = z
  .object({
    submissionKind: z.enum(SUBMISSION_KINDS).default("NEW_ENTRY"),
    targetCatalogItemId: z.string().uuid().nullable().optional(),
    proposedTitle: safePlainText(2, 200, "Platform or title name"),
    contentType: z.enum(["ANIME", "MANGA", "NOVEL", "GAME"]).nullable().optional(),
    officialUrl: safeHttpsOptionalUrl,
    categoryName: safePlainText(2, 120, "Category"),
    platformType: safePlainText(2, 80, "Platform type"),
    description: safePlainText(20, 1200, "Description"),
    additionalInfo: safePlainText(2, 600, "Additional notes").nullable().optional(),
  })
  .strict()
  .refine(
    (v) =>
      v.submissionKind === "NEW_ENTRY" ? Boolean(v.officialUrl) : true,
    { message: "An official https:// URL is required for new catalog entries." },
  )
  .refine(
    (v) =>
      v.submissionKind === "NEW_ENTRY" ||
      v.submissionKind === "BROKEN_LINK" ||
      Boolean(v.targetCatalogItemId || v.officialUrl),
    {
      message: "Reference an existing item or include the official URL for corrections.",
    },
  );

export const reportCreateSchema = z
  .object({
    targetType: z.enum(REPORT_TARGET_TYPES),
    targetId: z.string().uuid(),
    reason: z.enum(REPORT_REASONS),
    explanation: safePlainText(4, 800, "Explanation").nullable().optional(),
  })
  .strict();

export const moderateReviewSchema = z
  .object({
    reviewId: z.string().uuid(),
    decision: z.enum(["APPROVED", "HIDDEN", "REJECTED"]),
    moderationNote: safePlainText(2, 400, "Moderation note").nullable().optional(),
  })
  .strict();

export const moderateSubmissionSchema = z
  .object({
    submissionId: z.string().uuid(),
    decision: z.enum(["UNDER_REVIEW", "APPROVED", "REJECTED", "NEEDS_CHANGES"]),
    moderationNotes: safePlainText(2, 600, "Moderation notes").nullable().optional(),
    contentType: z.enum(["ANIME", "MANGA", "NOVEL", "GAME"]).optional(),
  })
  .strict()
  .refine(
    (v) =>
      v.decision === "REJECTED" || v.decision === "NEEDS_CHANGES"
        ? Boolean(v.moderationNotes && v.moderationNotes.trim().length >= 5)
        : true,
    {
      message: "Provide a clear reason (at least 5 characters) when rejecting or requesting changes.",
    },
  );

export const moderateReportSchema = z
  .object({
    reportId: z.string().uuid(),
    status: z.enum(["UNDER_REVIEW", "RESOLVED", "DISMISSED"]),
    moderationNotes: safePlainText(2, 600, "Moderation notes").nullable().optional(),
    resolutionSummary: safePlainText(4, 400, "Resolution summary").nullable().optional(),
    hideReportedReview: z.boolean().optional(),
  })
  .strict();

export interface RatingAggregateResult {
  approvedReviewCount: number;
  ratedReviewCount: number;
  averageRating: string | null;
}

/**
 * Computes genuine rating aggregates strictly from approved reviews.
 * Unrated reviews count toward `approvedReviewCount` without distorting mean.
 */
export function computeRatingAggregate(
  approvedReviews: ReadonlyArray<{ rating: number | null }>,
): RatingAggregateResult {
  const approvedReviewCount = approvedReviews.length;
  const ratings = approvedReviews
    .map((r) => r.rating)
    .filter((v): v is number => typeof v === "number" && v >= 1 && v <= 5);

  if (ratings.length === 0) {
    return { approvedReviewCount, ratedReviewCount: 0, averageRating: null };
  }

  const sum = ratings.reduce((acc, n) => acc + n, 0);
  return {
    approvedReviewCount,
    ratedReviewCount: ratings.length,
    averageRating: (sum / ratings.length).toFixed(2),
  };
}

/**
 * Basic SFW / spam safety pre-screen (flagging only — human moderators decide).
 * Zero explicit terms are stored here; relies on link spam and repetition heuristics.
 */
export function detectObviousSpam(text: string): { flagged: boolean; reason?: string } {
  const urls = text.match(/https?:\/\//gi) ?? [];
  if (urls.length > 4) {
    return { flagged: true, reason: "Contains too many links." };
  }
  if (/(.)\1{9,}/.test(text)) {
    return { flagged: true, reason: "Contains excessive repeated characters." };
  }
  return { flagged: false };
}

/**
 * Checks whether a moderator/admin may execute a specific moderation operation.
 * Moderators can NEVER escalate privileges, alter OWNER, or bypass catalog:manage.
 */
export function canPerformModerationAction(
  role: string,
  status: string,
  action: "review_mod" | "submission_triage" | "submission_approve_stage" | "report_mod",
): boolean {
  if (status !== "ACTIVE") return false;
  if (role === "OWNER" || role === "ADMIN") return true;
  if (role === "MODERATOR") {
    return (
      action === "review_mod" ||
      action === "submission_triage" ||
      action === "report_mod"
    );
  }
  return false;
}

/**
 * Masks reporter identities so public/unauthorized views never expose private
 * email addresses or raw user UUIDs.
 */
export function formatPrivateReporterLabel(userId: string): string {
  return `Member #${userId.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}
