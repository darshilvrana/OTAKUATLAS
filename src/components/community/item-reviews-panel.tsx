"use client";

import { Flag, Pencil, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  deleteOwnReviewAction,
  editOwnReviewAction,
  submitContentReportAction,
  submitReviewAction,
} from "@/app/(general)/community-actions";
import { REPORT_REASONS } from "@/lib/validation/community";
import {
  DestructiveButton,
  OutlineButton,
  PrimaryButton,
} from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { Select, Textarea, TextInput } from "@/components/ui/input";
import { Dialog } from "@/components/ui/overlay";
import { Card } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";

export interface PublicReviewItem {
  id: string;
  rating: number | null;
  title: string | null;
  body: string;
  authorName: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface MyReviewSnapshot {
  id: string;
  rating: number | null;
  title: string | null;
  body: string;
  status: string;
  moderationNote: string | null;
}

export interface ItemReviewsPanelProps {
  catalogItemId: string;
  catalogTitle: string;
  isLiveDatabase: boolean;
  isAuthenticated: boolean;
  aggregate: {
    approvedReviewCount: number;
    ratedReviewCount: number;
    averageRating: string | null;
  };
  reviews: PublicReviewItem[];
  myReview: MyReviewSnapshot | null;
}

export function ItemReviewsPanel({
  catalogItemId,
  catalogTitle,
  isLiveDatabase,
  isAuthenticated,
  aggregate,
  reviews,
  myReview,
}: ItemReviewsPanelProps) {
  const router = useRouter();
  const { push } = useToast();

  const [rating, setRating] = useState<string>(myReview?.rating ? String(myReview.rating) : "");
  const [title, setTitle] = useState(myReview?.title ?? "");
  const [body, setBody] = useState(myReview?.body ?? "");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [reportTarget, setReportTarget] = useState<null | {
    type: "REVIEW" | "CATALOG_ITEM";
    id: string;
    label: string;
  }>(null);
  const [reportReason, setReportReason] = useState<string>("INCORRECT_INFO");
  const [reportExplanation, setReportExplanation] = useState("");
  const [reporting, setReporting] = useState(false);

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const numericRating = rating ? Number(rating) : null;
      const res =
        myReview && editing
          ? await editOwnReviewAction({
              reviewId: myReview.id,
              rating: numericRating,
              title: title.trim() || null,
              body,
            })
          : await submitReviewAction({
              catalogItemId,
              rating: numericRating,
              title: title.trim() || null,
              body,
            });
      if (!res.ok) {
        push({ title: "Review not saved", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Review received", description: res.message, variant: "success" });
      setEditing(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMine() {
    if (!myReview) return;
    setSaving(true);
    try {
      const res = await deleteOwnReviewAction(myReview.id);
      if (!res.ok) {
        push({ title: "Delete failed", description: res.error, variant: "error" });
        return;
      }
      setRating("");
      setTitle("");
      setBody("");
      setEditing(false);
      push({ title: "Review deleted", description: res.message, variant: "info" });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleSendReport(e: FormEvent) {
    e.preventDefault();
    if (!reportTarget) return;
    setReporting(true);
    try {
      const res = await submitContentReportAction({
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        reason: reportReason,
        explanation: reportExplanation.trim() || null,
      });
      if (!res.ok) {
        push({ title: "Report failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Report submitted", description: res.message, variant: "success" });
      setReportTarget(null);
      setReportExplanation("");
    } finally {
      setReporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Genuine aggregate summary */}
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-accent-gold/40 bg-accent-gold-soft text-accent-gold">
            <Star className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            {aggregate.averageRating !== null ? (
              <>
                <p className="font-display text-2xl font-bold tabular-nums text-text-primary">
                  {aggregate.averageRating} / 5.00
                </p>
                <p className="text-xs text-text-secondary">
                  From {aggregate.ratedReviewCount} approved{" "}
                  {aggregate.ratedReviewCount === 1 ? "rating" : "ratings"} (
                  {aggregate.approvedReviewCount} approved{" "}
                  {aggregate.approvedReviewCount === 1 ? "review" : "reviews"})
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-lg font-semibold text-text-primary">
                  No approved ratings yet
                </p>
                <p className="text-xs text-text-muted">
                  Ratings appear only after genuine user reviews pass SFW moderation.
                </p>
              </>
            )}
          </div>
        </div>

        {isLiveDatabase && isAuthenticated && (
          <OutlineButton
            size="sm"
            leftIcon={<Flag className="h-3.5 w-3.5" />}
            onClick={() =>
              setReportTarget({
                type: "CATALOG_ITEM",
                id: catalogItemId,
                label: catalogTitle,
              })
            }
          >
            Report listing issue
          </OutlineButton>
        )}
      </Card>

      {/* Review submission / edit area */}
      {!isLiveDatabase ? (
        <Card className="p-5 text-xs text-text-secondary">
          DATABASE_URL is not configured in this environment — persistent reviews,
          ratings, and reporting require PostgreSQL. No fake reviews or placeholder
          ratings are displayed.
        </Card>
      ) : !isAuthenticated ? (
        <Card className="flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-text-primary">
              Sign in to write a review or report an issue
            </p>
            <p className="text-xs text-text-secondary">
              Approved public reviews are readable without an account.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-brand-primary px-4 text-xs font-medium text-text-on-brand hover:bg-brand-primary-hover"
          >
            Sign in
          </Link>
        </Card>
      ) : myReview && !editing ? (
        <Card className="space-y-3 border-brand-primary/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-text-primary">
                Your Review
              </span>
              <Badge
                variant={
                  myReview.status === "APPROVED"
                    ? "mint"
                    : myReview.status === "PENDING"
                      ? "warning"
                      : "error"
                }
              >
                {myReview.status}
              </Badge>
              {myReview.rating && (
                <Badge variant="gold">{myReview.rating} / 5</Badge>
              )}
            </div>
            <div className="flex gap-2">
              <OutlineButton
                size="sm"
                leftIcon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => setEditing(true)}
              >
                Edit
              </OutlineButton>
              <DestructiveButton
                size="sm"
                isLoading={saving}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={handleDeleteMine}
              >
                Delete
              </DestructiveButton>
            </div>
          </div>
          {myReview.title && (
            <p className="text-sm font-medium text-text-primary">{myReview.title}</p>
          )}
          <p className="whitespace-pre-wrap text-sm text-text-secondary">
            {myReview.body}
          </p>
          {myReview.moderationNote && (
            <p className="rounded-md bg-bg-secondary px-3 py-2 text-xs text-text-muted">
              Moderation note: {myReview.moderationNote}
            </p>
          )}
        </Card>
      ) : (
        <Card className="p-5 sm:p-6">
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-text-primary">
              {editing ? "Edit your review" : `Write a review for ${catalogTitle}`}
            </h3>
            <p className="text-xs text-text-muted">
              All submissions are plain text only and pass SFW moderation before
              appearing publicly.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Rating (optional)"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                options={[
                  { value: "", label: "No numerical rating" },
                  { value: "5", label: "5 — Excellent" },
                  { value: "4", label: "4 — Very good" },
                  { value: "3", label: "3 — Solid" },
                  { value: "2", label: "2 — Mixed" },
                  { value: "1", label: "1 — Poor" },
                ]}
              />
              <TextInput
                label="Headline (optional)"
                placeholder="Concise summary..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <Textarea
              label="Review"
              required
              rows={4}
              placeholder="Share honest, constructive SFW feedback..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />

            <div className="flex flex-wrap gap-2">
              <PrimaryButton type="submit" isLoading={saving}>
                {editing ? "Save changes" : "Submit for moderation"}
              </PrimaryButton>
              {editing && (
                <OutlineButton type="button" onClick={() => setEditing(false)}>
                  Cancel
                </OutlineButton>
              )}
            </div>
          </form>
        </Card>
      )}

      {/* Approved public reviews */}
      <div className="space-y-4">
        <h3 className="font-display text-xl font-semibold text-text-primary">
          Community Reviews ({reviews.length})
        </h3>
        {reviews.length === 0 ? (
          <EmptyState
            title="No approved reviews yet"
            description="Be the first authenticated member to share a constructive SFW review once PostgreSQL is connected."
          />
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <Card key={rev.id} className="space-y-2.5 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-text-primary">
                      {rev.authorName}
                    </span>
                    {rev.rating !== null && (
                      <Badge variant="gold">{rev.rating} / 5</Badge>
                    )}
                    <span className="font-mono text-[11px] text-text-muted">
                      {new Date(rev.createdAtIso).toLocaleDateString()}
                    </span>
                  </div>
                  {isLiveDatabase && isAuthenticated && (
                    <button
                      type="button"
                      onClick={() =>
                        setReportTarget({
                          type: "REVIEW",
                          id: rev.id,
                          label: `review by ${rev.authorName}`,
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 text-xs text-text-muted hover:text-status-error"
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      Report
                    </button>
                  )}
                </div>
                {rev.title && (
                  <h4 className="text-sm font-semibold text-text-primary">
                    {rev.title}
                  </h4>
                )}
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
                  {rev.body}
                </p>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Private report modal */}
      <Dialog
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        title="Report Content"
        description={`Privately report ${reportTarget?.label ?? "this item"}. Your identity is never displayed publicly.`}
        size="sm"
      >
        <form onSubmit={handleSendReport} className="space-y-4">
          <Select
            label="Reason"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            options={REPORT_REASONS.map((r) => ({
              value: r,
              label: r.replace(/_/g, " "),
            }))}
          />
          <Textarea
            label="Explanation (optional)"
            rows={3}
            placeholder="Share concise details to assist moderators..."
            value={reportExplanation}
            onChange={(e) => setReportExplanation(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <OutlineButton type="button" onClick={() => setReportTarget(null)}>
              Cancel
            </OutlineButton>
            <PrimaryButton type="submit" isLoading={reporting}>
              Submit private report
            </PrimaryButton>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
