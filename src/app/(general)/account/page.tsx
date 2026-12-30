import { AlertTriangle, Bookmark, Compass, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountCommunityPanel } from "@/components/account/community-panel";
import { PreferencesPanel } from "@/components/account/preferences-panel";
import { AccountDashboard } from "@/components/auth/account-dashboard";
import { PageContainer } from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { Card } from "@/components/ui/surface";
import { getDb } from "@/db";
import { loadUserCommunityActivity } from "@/db/queries/community";
import {
  loadPreferenceTaxonomyOptions,
  loadUserPreferenceProfile,
} from "@/db/queries/recommendations";
import { getCurrentSession } from "@/lib/auth/session";
import { isAuthConfigured, isEmailDeliveryConfigured } from "@/lib/config/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account",
  description: "Manage your optional OtakuAtlas General account settings.",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const configured = isAuthConfigured();

  if (!configured) {
    return (
      <PageContainer className="py-12 sm:py-16">
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="space-y-2">
            <Badge variant="cyan" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
              Optional Account
            </Badge>
            <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
              Account Settings
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary">
              Accounts are optional on OtakuAtlas. You can explore every General
              discovery route without creating an account.
            </p>
          </div>

          <Card className="space-y-4 border-status-warning/40 bg-surface-card p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-status-warning"
                aria-hidden="true"
              />
              <div className="space-y-1.5 text-sm">
                <p className="font-semibold text-text-primary">
                  Authentication infrastructure is not configured yet
                </p>
                <p className="text-xs leading-relaxed text-text-secondary">
                  To activate accounts, profiles, and server-side sessions in this
                  deployment, provision PostgreSQL, run Drizzle migrations, and set{" "}
                  <code className="font-mono text-[11px]">DATABASE_URL</code> and{" "}
                  <code className="font-mono text-[11px]">AUTH_SECRET</code> (32+
                  characters).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/explore"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-medium text-text-on-brand transition hover:bg-brand-primary-hover md:h-10"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Explore directory
              </Link>
              <Link
                href="/bookmarks"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-surface-elevated px-4 text-sm font-medium text-text-primary transition hover:border-border-strong md:h-10"
              >
                <Bookmark className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                Local bookmarks
              </Link>
            </div>
          </Card>
        </div>
      </PageContainer>
    );
  }

  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=/account");
  }

  let preferences = {
    personalizationEnabled: true,
    preferredContentTypes: [] as Array<"ANIME" | "MANGA" | "NOVEL" | "GAME">,
    preferredCategoryIds: [] as string[],
    preferredGenreIds: [] as string[],
    preferredTagIds: [] as string[],
    preferredPlatformIds: [] as string[],
  };
  let taxonomyOptions: {
    categories: Array<{ id: string; name: string }>;
    genres: Array<{ id: string; name: string }>;
    tags: Array<{ id: string; name: string }>;
    platforms: Array<{ id: string; name: string }>;
  } = { categories: [], genres: [], tags: [], platforms: [] };

  let communityActivity: {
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
  } = { reviews: [], submissions: [], reports: [], notifications: [] };

  try {
    const db = getDb();
    const [loadedPrefs, loadedOptions, loadedCommunity] = await Promise.all([
      loadUserPreferenceProfile(db, session.user.id),
      loadPreferenceTaxonomyOptions(db),
      loadUserCommunityActivity(db, session.user.id),
    ]);
    preferences = {
      personalizationEnabled: loadedPrefs.personalizationEnabled,
      preferredContentTypes: [...loadedPrefs.preferredContentTypes],
      preferredCategoryIds: [...loadedPrefs.preferredCategoryIds],
      preferredGenreIds: [...loadedPrefs.preferredGenreIds],
      preferredTagIds: [...loadedPrefs.preferredTagIds],
      preferredPlatformIds: [...loadedPrefs.preferredPlatformIds],
    };
    taxonomyOptions = loadedOptions;
    communityActivity = {
      reviews: loadedCommunity.reviews.map((r) => ({
        ...r,
        createdAtIso: r.createdAt.toISOString(),
      })),
      submissions: loadedCommunity.submissions.map((s) => ({
        ...s,
        createdAtIso: s.createdAt.toISOString(),
      })),
      reports: loadedCommunity.reports.map((rep) => ({
        ...rep,
        createdAtIso: rep.createdAt.toISOString(),
      })),
      notifications: loadedCommunity.notifications.map((n) => ({
        ...n,
        createdAtIso: n.createdAt.toISOString(),
      })),
    };
  } catch {
    // Render account settings cleanly even if recommendation/community tables aren't migrated yet.
  }

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <Badge variant="cyan" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            Optional Account
          </Badge>
          <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
            Account Settings
          </h1>
          <p className="text-sm text-text-secondary">
            Manage your profile, password, discovery preferences, community
            contributions, and session security.
          </p>
        </div>

        <AccountDashboard
          user={{
            id: session.user.id,
            name: session.user.name,
            email: session.user.email,
            emailVerified: session.user.emailVerified,
            role: session.user.role,
            status: session.user.status,
            lastLoginAtIso: session.user.lastLoginAt
              ? session.user.lastLoginAt.toISOString()
              : null,
          }}
          emailDeliveryConfigured={isEmailDeliveryConfigured()}
        />

        <PreferencesPanel
          initialPreferences={preferences}
          options={taxonomyOptions}
        />

        <AccountCommunityPanel
          reviews={communityActivity.reviews}
          submissions={communityActivity.submissions}
          reports={communityActivity.reports}
          notifications={communityActivity.notifications}
        />
      </div>
    </PageContainer>
  );
}
