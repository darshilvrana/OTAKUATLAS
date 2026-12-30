"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  moderateReportAction,
  moderateReviewAction,
  moderateSubmissionAction,
} from "@/app/admin/moderation-actions";
import { getSafeExternalHref } from "@/lib/security/url";
import {
  DestructiveButton,
  OutlineButton,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/overlay";
import { Card } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";

export interface ModerationDashboardProps {
  canApproveToCatalog: boolean;
  submissions: Array<{
    id: string;
    submissionKind: string;
    proposedTitle: string;
    contentType: string | null;
    officialUrl: string | null;
    categoryName: string;
    platformType: string;
    description: string;
    additionalInfo: string | null;
    status: string;
    moderationNotes: string | null;
    submitterLabel: string;
    createdAtIso: string;
  }>;
  reviews: Array<{
    id: string;
    rating: number | null;
    title: string | null;
    body: string;
    status: string;
    moderationNote: string | null;
    authorName: string;
    itemTitle: string;
    itemSlug: string;
    createdAtIso: string;
  }>;
  reports: Array<{
    id: string;
    reporterAlias: string;
    targetType: string;
    targetReviewId: string | null;
    targetCatalogItemId: string | null;
    reason: string;
    explanation: string | null;
    status: string;
    moderationNotes: string | null;
    resolutionSummary: string | null;
    createdAtIso: string;
  }>;
  history: Array<{
    id: string;
    actorRole: string;
    targetType: string;
    targetId: string;
    action: string;
    reason: string | null;
    createdAtIso: string;
  }>;
}

const BADGE_FOR = (status: string): "mint" | "warning" | "error" | "cyan" | "neutral" => {
  if (status === "APPROVED" || status === "RESOLVED") return "mint";
  if (status === "PENDING" || status === "UNDER_REVIEW" || status === "OPEN") return "warning";
  if (status === "REJECTED" || status === "HIDDEN") return "error";
  if (status === "NEEDS_CHANGES") return "cyan";
  return "neutral";
};

export function ModerationDashboard({
  canApproveToCatalog,
  submissions,
  reviews,
  reports,
  history,
}: ModerationDashboardProps) {
  const router = useRouter();
  const { push } = useToast();
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const noteFor = (id: string) => notesById[id]?.trim() || null;

  async function handleReview(id: string, decision: "APPROVED" | "HIDDEN" | "REJECTED") {
    setBusy(true);
    try {
      const res = await moderateReviewAction({
        reviewId: id,
        decision,
        moderationNote: noteFor(id),
      });
      if (!res.ok) {
        push({ title: "Moderation failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Review moderated", description: res.message, variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmission(
    id: string,
    decision: "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "NEEDS_CHANGES",
  ) {
    setBusy(true);
    try {
      const res = await moderateSubmissionAction({
        submissionId: id,
        decision,
        moderationNotes: noteFor(id),
      });
      if (!res.ok) {
        push({ title: "Action denied", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Submission updated", description: res.message, variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleReport(
    id: string,
    status: "UNDER_REVIEW" | "RESOLVED" | "DISMISSED",
    hideReportedReview = false,
  ) {
    setBusy(true);
    try {
      const res = await moderateReportAction({
        reportId: id,
        status,
        moderationNotes: noteFor(id),
        resolutionSummary: noteFor(id),
        hideReportedReview,
      });
      if (!res.ok) {
        push({ title: "Report update failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Report updated", description: res.message, variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Badge variant="violet">SFW Moderation Queue</Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Community & Moderation
        </h1>
        <p className="text-sm text-text-secondary">
          Review pending submissions, moderate reviews, resolve private reports,
          and inspect append-only moderation history.
        </p>
      </div>

      <Tabs
        items={[
          {
            id: "submissions",
            label: `Submissions (${submissions.length})`,
            content: (
              <div className="space-y-4">
                {submissions.length === 0 ? (
                  <Card className="py-8 text-center text-xs text-text-muted">
                    No catalog submissions in queue.
                  </Card>
                ) : (
                  submissions.map((sub) => {
                    const safeUrl = sub.officialUrl
                      ? getSafeExternalHref(sub.officialUrl)
                      : null;
                    return (
                      <Card key={sub.id} className="space-y-3 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="font-semibold text-text-primary">
                                {sub.proposedTitle}
                              </h2>
                              <Badge variant="neutral">{sub.submissionKind}</Badge>
                              <Badge variant={BADGE_FOR(sub.status)}>{sub.status}</Badge>
                            </div>
                            <p className="mt-1 text-xs text-text-muted">
                              By {sub.submitterLabel} · {sub.categoryName} · {sub.platformType} ·{" "}
                              {new Date(sub.createdAtIso).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <p className="whitespace-pre-wrap text-sm text-text-secondary">
                          {sub.description}
                        </p>
                        {safeUrl && (
                          <p className="break-all font-mono text-xs text-accent-cyan">
                            <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                              {safeUrl}
                            </a>
                          </p>
                        )}
                        <input
                          type="text"
                          placeholder="Moderation note / reason (required for reject or changes)..."
                          value={notesById[sub.id] ?? ""}
                          onChange={(e) =>
                            setNotesById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          className="h-10 w-full rounded-md border border-border bg-bg-secondary px-3 text-xs text-text-primary"
                        />
                        <div className="flex flex-wrap gap-2">
                          <OutlineButton
                            size="sm"
                            disabled={busy}
                            onClick={() => handleSubmission(sub.id, "UNDER_REVIEW")}
                          >
                            Mark Under Review
                          </OutlineButton>
                          <SecondaryButton
                            size="sm"
                            disabled={busy}
                            onClick={() => handleSubmission(sub.id, "NEEDS_CHANGES")}
                          >
                            Request Changes
                          </SecondaryButton>
                          <DestructiveButton
                            size="sm"
                            disabled={busy}
                            onClick={() => handleSubmission(sub.id, "REJECTED")}
                          >
                            Reject
                          </DestructiveButton>
                          {canApproveToCatalog && (
                            <PrimaryButton
                              size="sm"
                              disabled={busy}
                              onClick={() => handleSubmission(sub.id, "APPROVED")}
                            >
                              Approve (Stage Draft)
                            </PrimaryButton>
                          )}
                        </div>
                      </Card>
                    );
                  })
                )}
              </div>
            ),
          },
          {
            id: "reviews",
            label: `Reviews (${reviews.length})`,
            content: (
              <div className="space-y-4">
                {reviews.length === 0 ? (
                  <Card className="py-8 text-center text-xs text-text-muted">
                    No reviews in queue.
                  </Card>
                ) : (
                  reviews.map((rev) => (
                    <Card key={rev.id} className="space-y-3 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-text-primary">
                            {rev.itemTitle}
                          </span>
                          <span className="text-xs text-text-muted">
                            by {rev.authorName}
                          </span>
                          {rev.rating !== null && (
                            <Badge variant="gold">{rev.rating}/5</Badge>
                          )}
                          <Badge variant={BADGE_FOR(rev.status)}>{rev.status}</Badge>
                        </div>
                      </div>
                      {rev.title && (
                        <p className="text-sm font-medium text-text-primary">{rev.title}</p>
                      )}
                      <p className="whitespace-pre-wrap text-sm text-text-secondary">
                        {rev.body}
                      </p>
                      <input
                        type="text"
                        placeholder="Optional moderation note..."
                        value={notesById[rev.id] ?? ""}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [rev.id]: e.target.value }))
                        }
                        className="h-10 w-full rounded-md border border-border bg-bg-secondary px-3 text-xs text-text-primary"
                      />
                      <div className="flex flex-wrap gap-2">
                        <PrimaryButton
                          size="sm"
                          disabled={busy}
                          onClick={() => handleReview(rev.id, "APPROVED")}
                        >
                          Approve / Restore
                        </PrimaryButton>
                        <OutlineButton
                          size="sm"
                          disabled={busy}
                          onClick={() => handleReview(rev.id, "HIDDEN")}
                        >
                          Hide
                        </OutlineButton>
                        <DestructiveButton
                          size="sm"
                          disabled={busy}
                          onClick={() => handleReview(rev.id, "REJECTED")}
                        >
                          Reject
                        </DestructiveButton>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            ),
          },
          {
            id: "reports",
            label: `Reports (${reports.length})`,
            content: (
              <div className="space-y-4">
                {reports.length === 0 ? (
                  <Card className="py-8 text-center text-xs text-text-muted">
                    No content reports submitted.
                  </Card>
                ) : (
                  reports.map((rep) => (
                    <Card key={rep.id} className="space-y-3 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="cyan">{rep.targetType}</Badge>
                          <span className="text-sm font-semibold text-text-primary">
                            {rep.reason.replace(/_/g, " ")}
                          </span>
                          <Badge variant={BADGE_FOR(rep.status)}>{rep.status}</Badge>
                        </div>
                        <span className="font-mono text-[11px] text-text-muted">
                          Reporter: {rep.reporterAlias} (masked)
                        </span>
                      </div>
                      {rep.explanation && (
                        <p className="text-sm text-text-secondary">{rep.explanation}</p>
                      )}
                      <input
                        type="text"
                        placeholder="Resolution summary / notes..."
                        value={notesById[rep.id] ?? ""}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [rep.id]: e.target.value }))
                        }
                        className="h-10 w-full rounded-md border border-border bg-bg-secondary px-3 text-xs text-text-primary"
                      />
                      <div className="flex flex-wrap gap-2">
                        <OutlineButton
                          size="sm"
                          disabled={busy}
                          onClick={() => handleReport(rep.id, "UNDER_REVIEW")}
                        >
                          Under Review
                        </OutlineButton>
                        {rep.targetReviewId && (
                          <DestructiveButton
                            size="sm"
                            disabled={busy}
                            onClick={() => handleReport(rep.id, "RESOLVED", true)}
                          >
                            Resolve & Hide Review
                          </DestructiveButton>
                        )}
                        <PrimaryButton
                          size="sm"
                          disabled={busy}
                          onClick={() => handleReport(rep.id, "RESOLVED", false)}
                        >
                          Resolve
                        </PrimaryButton>
                        <SecondaryButton
                          size="sm"
                          disabled={busy}
                          onClick={() => handleReport(rep.id, "DISMISSED")}
                        >
                          Dismiss
                        </SecondaryButton>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            ),
          },
          {
            id: "history",
            label: `History (${history.length})`,
            content: (
              <Card className="space-y-2 p-5">
                {history.length === 0 ? (
                  <p className="py-6 text-center text-xs text-text-muted">
                    No moderation actions recorded yet.
                  </p>
                ) : (
                  history.map((h) => (
                    <div
                      key={h.id}
                      className="flex flex-col gap-1 border-b border-border-subtle py-2.5 text-xs last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <span className="font-mono text-accent-cyan">{h.action}</span>{" "}
                        <span className="text-text-muted">({h.actorRole})</span>
                        {h.reason && (
                          <span className="text-text-secondary"> — {h.reason}</span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-text-muted">
                        {new Date(h.createdAtIso).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}
