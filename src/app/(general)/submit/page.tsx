import type { Metadata } from "next";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { PageHero } from "@/components/discovery/page-hero";
import { SubmissionForm } from "@/components/discovery/submission-form";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { SectionHeading } from "@/components/ui/surface";
import { getCurrentUser } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/config/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Submit a Discovery",
  description:
    "Preview the OtakuAtlas submission interface and validation rules for suggesting legitimate, official General (SFW) entertainment destinations.",
  openGraph: {
    title: "Submit a Discovery | OtakuAtlas",
    description:
      "Preview the OtakuAtlas submission interface and validation rules for suggesting legitimate, official General (SFW) entertainment destinations.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Submit a Discovery | OtakuAtlas",
    description:
      "Preview the OtakuAtlas submission interface and validation rules for suggesting legitimate, official General (SFW) entertainment destinations.",
  },
};

const ACCEPT_GUIDELINES = [
  "Official HTTPS URLs pointing directly to legitimate destinations",
  "Licensed anime, manga, manhwa, manhua, novel, and gaming platforms",
  "Moderated SFW communities, illustration hubs, and tracking tools",
  "Clear, concise descriptions without promotional exaggerations",
] as const;

const DECLINE_GUIDELINES = [
  "Content piracy, unauthorized re-uploads, or mirror sites",
  "Tools designed to bypass logins, paywalls, or anti-bot protections",
  "NSFW or adult-only platforms (strictly outside General)",
  "Suspicious redirects, embedded credentials, or unsafe links",
] as const;

export default async function SubmitPage() {
  const isLiveDatabase = isDatabaseConfigured();
  const viewer = isLiveDatabase ? await getCurrentUser() : null;

  return (
    <>
      <PageHero
        variant="grid"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Submit a Discovery" },
        ]}
        eyebrow={
          isLiveDatabase
            ? "Community Submissions · Moderated"
            : "Submission Preview · Client Validation Only"
        }
        eyebrowVariant="cyan"
        title={
          <>
            Know Somewhere{" "}
            <span className="oa-text-gradient-brand">Worth Discovering?</span>
          </>
        }
        description="Help expand the OtakuAtlas universe by suggesting an entertainment destination or reporting corrections."
      />

      <SectionContainer>
        <PageContainer className="grid gap-8 lg:grid-cols-[1.4fr_0.9fr] lg:items-start">
          <div className="space-y-6">
            <SectionHeading
              eyebrow={isLiveDatabase ? "Submit Entry" : "Form Preview"}
              title="Destination Details"
              description={
                isLiveDatabase
                  ? "Submissions are queued for human SFW moderation and never publish directly."
                  : "Validate your suggestion against our Zod schema right in the browser."
              }
            />
            <SubmissionForm
              isLiveDatabase={isLiveDatabase}
              isAuthenticated={Boolean(viewer)}
            />
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24">
            <div className="rounded-xl border border-border bg-surface-card p-6 shadow-subtle">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-text-primary">
                <CheckCircle2 className="h-4 w-4 text-accent-mint" aria-hidden="true" />
                What Fits OtakuAtlas General
              </h2>
              <ul className="mt-3.5 space-y-2.5 text-xs leading-relaxed text-text-secondary sm:text-sm">
                {ACCEPT_GUIDELINES.map((g) => (
                  <li key={g} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-mint"
                    />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-status-error/25 bg-status-error-soft p-6">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-text-primary">
                <ShieldAlert className="h-4 w-4 text-status-error" aria-hidden="true" />
                Not Accepted
              </h2>
              <ul className="mt-3.5 space-y-2.5 text-xs leading-relaxed text-text-secondary sm:text-sm">
                {DECLINE_GUIDELINES.map((g) => (
                  <li key={g} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-status-error"
                    />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </PageContainer>
      </SectionContainer>
    </>
  );
}
