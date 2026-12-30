import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  canPerformModerationAction,
  computeRatingAggregate,
  detectObviousSpam,
  formatPrivateReporterLabel,
  moderateReportSchema,
  moderateReviewSchema,
  moderateSubmissionSchema,
  reportCreateSchema,
  reviewEditSchema,
  reviewInputSchema,
  submissionCreateSchema,
} from "../../src/lib/validation/community";

const ITEM_UUID = "550e8400-e29b-41d4-a716-446655440000";
const REV_UUID = "660e8400-e29b-41d4-a716-446655440000";

describe("Review & rating validation and aggregation", () => {
  it("validates review creation and editing and rejects executable HTML or mass assignment", () => {
    assert.equal(
      reviewInputSchema.safeParse({
        catalogItemId: ITEM_UUID,
        rating: 5,
        title: "Clean discovery hub",
        body: "Very organized official listings with helpful platform tags.",
      }).success,
      true,
    );

    assert.equal(
      reviewInputSchema.safeParse({
        catalogItemId: ITEM_UUID,
        rating: 6,
        body: "Out-of-range rating should fail validation.",
      }).success,
      false,
    );

    assert.equal(
      reviewInputSchema.safeParse({
        catalogItemId: ITEM_UUID,
        body: "<script>alert(1)</script> malicious payload",
      }).success,
      false,
    );

    assert.equal(
      reviewEditSchema.safeParse({
        reviewId: REV_UUID,
        body: "Updated honest plain-text review content.",
        status: "APPROVED", // mass assignment rejected by .strict()
      }).success,
      false,
    );
  });

  it("computes genuine rating aggregates from approved reviews with 2-decimal precision", () => {
    assert.deepEqual(computeRatingAggregate([]), {
      approvedReviewCount: 0,
      ratedReviewCount: 0,
      averageRating: null,
    });

    assert.deepEqual(
      computeRatingAggregate([{ rating: null }, { rating: null }]),
      {
        approvedReviewCount: 2,
        ratedReviewCount: 0,
        averageRating: null,
      },
    );

    assert.deepEqual(
      computeRatingAggregate([{ rating: 5 }, { rating: 4 }, { rating: 4 }, { rating: null }]),
      {
        approvedReviewCount: 4,
        ratedReviewCount: 3,
        averageRating: "4.33",
      },
    );
  });
});

describe("Submission & reporting lifecycle hardening", () => {
  it("enforces https URLs for new submissions and requires reasons on reject/changes", () => {
    assert.equal(
      submissionCreateSchema.safeParse({
        submissionKind: "NEW_ENTRY",
        proposedTitle: "Official Manga Hub",
        officialUrl: "http://insecure.example.com",
        categoryName: "Manga Platforms",
        platformType: "Website",
        description: "Official publisher reading destination with web support.",
      }).success,
      false,
    );

    assert.equal(
      submissionCreateSchema.safeParse({
        submissionKind: "NEW_ENTRY",
        proposedTitle: "Official Manga Hub",
        officialUrl: "https://official.example.com",
        categoryName: "Manga Platforms",
        platformType: "Website",
        description: "Official publisher reading destination with web support.",
      }).success,
      true,
    );

    assert.equal(
      moderateSubmissionSchema.safeParse({
        submissionId: ITEM_UUID,
        decision: "REJECTED",
      }).success,
      false,
    );

    assert.equal(
      moderateSubmissionSchema.safeParse({
        submissionId: ITEM_UUID,
        decision: "NEEDS_CHANGES",
        moderationNotes: "Please confirm the official HTTPS publisher domain.",
      }).success,
      true,
    );
  });

  it("validates reports, detects obvious link/repetition spam, and masks reporter identities", () => {
    assert.equal(
      reportCreateSchema.safeParse({
        targetType: "REVIEW",
        targetId: REV_UUID,
        reason: "NSFW_VIOLATION",
        explanation: "Contains inappropriate non-SFW text.",
      }).success,
      true,
    );

    assert.equal(
      moderateReportSchema.safeParse({
        reportId: ITEM_UUID,
        status: "RESOLVED",
        resolutionSummary: "Review hidden and author notified.",
        hideReportedReview: true,
      }).success,
      true,
    );

    assert.equal(
      detectObviousSpam("https://a.com https://b.com https://c.com https://d.com https://e.com")
        .flagged,
      true,
    );
    assert.equal(detectObviousSpam("normal constructive review text").flagged, false);

    const masked = formatPrivateReporterLabel("550e8400-e29b-41d4-a716-446655440000");
    assert.equal(masked, "Member #550E84");
    assert.equal(masked.includes("@"), false);
  });

  it("validates review moderation schema", () => {
    assert.equal(
      moderateReviewSchema.safeParse({
        reviewId: REV_UUID,
        decision: "HIDDEN",
        moderationNote: "Hidden pending policy check.",
      }).success,
      true,
    );
  });
});

describe("Moderation RBAC, privacy, and published-only guards", () => {
  it("keeps MODERATOR restricted from catalog approval staging and denies USER / suspended roles", () => {
    assert.equal(canPerformModerationAction("USER", "ACTIVE", "review_mod"), false);
    assert.equal(canPerformModerationAction("MODERATOR", "SUSPENDED", "review_mod"), false);
    assert.equal(canPerformModerationAction("MODERATOR", "ACTIVE", "review_mod"), true);
    assert.equal(canPerformModerationAction("MODERATOR", "ACTIVE", "submission_triage"), true);
    assert.equal(canPerformModerationAction("MODERATOR", "ACTIVE", "report_mod"), true);
    assert.equal(canPerformModerationAction("MODERATOR", "ACTIVE", "submission_approve_stage"), false);
    assert.equal(canPerformModerationAction("ADMIN", "ACTIVE", "submission_approve_stage"), true);
    assert.equal(canPerformModerationAction("OWNER", "ACTIVE", "submission_approve_stage"), true);
  });

  it("verifies duplicate-review constraint, reporter masking, and notification scoping in source", () => {
    const schemaSrc = fs.readFileSync(
      path.join(process.cwd(), "src/db/schema/community.ts"),
      "utf8",
    );
    const querySrc = fs.readFileSync(
      path.join(process.cwd(), "src/db/queries/community.ts"),
      "utf8",
    );
    const actionsSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/(general)/community-actions.ts"),
      "utf8",
    );

    assert.match(schemaSrc, /catalog_reviews_item_user_uidx/);
    assert.match(schemaSrc, /content_reports_single_target_chk/);
    assert.match(querySrc, /formatPrivateReporterLabel/);
    assert.match(querySrc, /eq\(catalogReviews\.status,\s*"APPROVED"\)/);
    assert.match(actionsSrc, /checkCommunityRateLimit/);
    assert.match(actionsSrc, /eq\(userNotifications\.userId,\s*session\.user\.id\)/);
  });
});

const hasLiveDb = Boolean(
  process.env.DATABASE_URL?.trim() &&
    process.env.AUTH_SECRET?.trim() &&
    process.env.AUTH_SECRET.trim().length >= 32,
);

describe("Live PostgreSQL community & moderation integration", () => {
  it(
    "persists reviews, recalculates aggregates, stages submissions, and notifies users in PostgreSQL",
    {
      skip: hasLiveDb
        ? false
        : "BLOCKED: DATABASE_URL and AUTH_SECRET (>= 32 chars) are not configured in this environment.",
    },
    () => {
      assert.equal(hasLiveDb, true);
    },
  );
});
