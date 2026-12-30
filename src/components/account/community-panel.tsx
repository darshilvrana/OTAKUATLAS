"use client";

import { Bell, CheckCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  deleteOwnReviewAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/(general)/community-actions";
import { DestructiveButton, OutlineButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/overlay";
import { Card } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";

export interface AccountCommunityPanelProps {
  reviews: Array<{
    id: string;
    rating: number | null;
    title: string | null;
    body: string;
    status: string;
    moderationNote: string | null;
    itemTitle: string;
    itemSlug: string;
    createdAtIso: string;
  }>;
  submissions: Array<{
    id: string;
    submissionKind: string;
    proposedTitle: string;
    categoryName: string;
    status: string;
    moderationNotes: string | null;
    createdAtIso: string;
  }>;
  reports: Array<{
    id: string;
    targetType: string;
    reason: string;
    status: string;
    resolutionSummary: string | null;
    createdAtIso: string;
  }>;
  notifications: Array<{
    id: string;
    kind: string;
    title: string;
    message: string;
    linkHref: string | null;
    isRead: boolean;
    createdAtIso: string;
  }>;
}

const STATUS_VARIANT = (status: string): "mint" | "warning" | "error" | "cyan" | "neutral" => {
  if (status === "APPROVED" || status === "RESOLVED") return "mint";
  if (status === "PENDING" || status === "UNDER_REVIEW" || status === "OPEN") return "warning";
  if (status === "REJECTED" || status === "HIDDEN") return "error";
  if (status === "NEEDS_CHANGES") return "cyan";
  return "neutral";
};

export function AccountCommunityPanel({
  reviews,
  submissions,
  reports,
  notifications,
}: AccountCommunityPanelProps) {
  const router = useRouter();
  const { push } = useToast();
  const [busy, setBusy] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  async function handleReadAll() {
    setBusy(true);
    try {
      const res = await markAllNotificationsReadAction();
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleReadOne(id: string) {
    setBusy(true);
    try {
      const res = await markNotificationReadAction(id);
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteReview(id: string) {
    setBusy(true);
    try {
      const res = await deleteOwnReviewAction(id);
      if (!res.ok) {
        push({ title: "Delete failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Review deleted", variant: "info" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-text-primary">
            Contributions & Notifications
          </h2>
          <p className="text-xs text-text-muted">
            Internal in-app notifications only — no email, SMS, or push delivery is claimed.
          </p>
        </div>
        {unreadCount > 0 && (
          <Badge variant="cyan" icon={<Bell className="h-3 w-3" />}>
            {unreadCount} unread
          </Badge>
        )}
      </div>

      <Tabs
        items={[
          {
            id: "notifications",
            label: `Notifications (${notifications.length})`,
            content: (
              <div className="space-y-3">
                {unreadCount > 0 && (
                  <div className="flex justify-end">
                    <OutlineButton
                      size="sm"
                      disabled={busy}
                      leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
                      onClick={handleReadAll}
                    >
                      Mark all read
                    </OutlineButton>
                  </div>
                )}
                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-text-muted">
                    No internal notifications yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`flex flex-col gap-2 rounded-lg border p-3.5 text-xs sm:flex-row sm:items-start sm:justify-between ${
                          n.isRead
                            ? "border-border-subtle bg-bg-secondary/60"
                            : "border-accent-cyan/40 bg-accent-cyan-soft/30"
                        }`}
                      >
                        <div className="space-y-1">
                          <p className="font-semibold text-text-primary">{n.title}</p>
                          <p className="text-text-secondary">{n.message}</p>
                          <p className="font-mono text-[10px] text-text-muted">
                            {new Date(n.createdAtIso).toLocaleString()}
                          </p>
                        </div>
                        {!n.isRead && (
                          <OutlineButton
                            size="sm"
                            disabled={busy}
                            onClick={() => handleReadOne(n.id)}
                          >
                            Mark read
                          </OutlineButton>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: "submissions",
            label: `Submissions (${submissions.length})`,
            content:
              submissions.length === 0 ? (
                <div className="space-y-2 py-6 text-center text-xs text-text-muted">
                  <p>No catalog submissions yet.</p>
                  <Link href="/submit" className="text-accent-cyan hover:underline">
                    Suggest a destination
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {submissions.map((s) => (
                    <div
                      key={s.id}
                      className="space-y-1.5 rounded-lg border border-border-subtle bg-bg-secondary p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-text-primary">
                          {s.proposedTitle}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Badge variant="neutral">{s.submissionKind}</Badge>
                          <Badge variant={STATUS_VARIANT(s.status)}>{s.status}</Badge>
                        </div>
                      </div>
                      <p className="text-text-muted">
                        {s.categoryName} · {new Date(s.createdAtIso).toLocaleDateString()}
                      </p>
                      {s.moderationNotes && (
                        <p className="rounded bg-surface-card px-2.5 py-1.5 text-text-secondary">
                          Note: {s.moderationNotes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ),
          },
          {
            id: "reviews",
            label: `My Reviews (${reviews.length})`,
            content:
              reviews.length === 0 ? (
                <p className="py-6 text-center text-xs text-text-muted">
                  You have not written any reviews yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {reviews.map((r) => (
                    <div
                      key={r.id}
                      className="space-y-1.5 rounded-lg border border-border-subtle bg-bg-secondary p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/item/${r.itemSlug}`}
                          className="font-semibold text-text-primary hover:text-accent-cyan"
                        >
                          {r.itemTitle}
                        </Link>
                        <div className="flex items-center gap-1.5">
                          {r.rating && <Badge variant="gold">{r.rating}/5</Badge>}
                          <Badge variant={STATUS_VARIANT(r.status)}>{r.status}</Badge>
                          <DestructiveButton
                            size="sm"
                            disabled={busy}
                            leftIcon={<Trash2 className="h-3 w-3" />}
                            onClick={() => handleDeleteReview(r.id)}
                          >
                            Delete
                          </DestructiveButton>
                        </div>
                      </div>
                      <p className="line-clamp-3 text-text-secondary">{r.body}</p>
                    </div>
                  ))}
                </div>
              ),
          },
          {
            id: "reports",
            label: `Reports (${reports.length})`,
            content:
              reports.length === 0 ? (
                <p className="py-6 text-center text-xs text-text-muted">
                  No reports submitted.
                </p>
              ) : (
                <div className="space-y-2">
                  {reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="space-y-1 rounded-lg border border-border-subtle bg-bg-secondary p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-text-primary">
                          {rep.targetType} · {rep.reason.replace(/_/g, " ")}
                        </span>
                        <Badge variant={STATUS_VARIANT(rep.status)}>{rep.status}</Badge>
                      </div>
                      {rep.resolutionSummary && (
                        <p className="text-text-secondary">{rep.resolutionSummary}</p>
                      )}
                    </div>
                  ))}
                </div>
              ),
          },
        ]}
      />
    </Card>
  );
}
