import { ArrowUpRight, Compass, Sparkles } from "lucide-react";
import Link from "next/link";
import { PreviewNoticeBanner } from "@/components/discovery/discovery-cards";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { Badge, EmptyState, ErrorState } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import type { HomeRecommendationsBundle } from "@/lib/recommendations/types";
import { cn } from "@/lib/utils/cn";
import { ACCENT_STYLES } from "./accent-styles";
import { MotionReveal } from "./motion-primitives";

const BASIS_BADGE: Record<
  HomeRecommendationsBundle["sections"][number]["basis"],
  { label: string; variant: "cyan" | "violet" | "mint" | "gold" | "neutral" }
> = {
  personalized_deterministic: { label: "Personalized", variant: "cyan" },
  similarity_deterministic: { label: "Similar Metadata", variant: "violet" },
  editorial_curated: { label: "Editorial Selection", variant: "gold" },
  recently_added: { label: "Recently Added", variant: "mint" },
  most_bookmarked: { label: "Most Bookmarked", variant: "mint" },
  explore_different: { label: "Explore Beyond", variant: "neutral" },
};

/**
 * Transparent, deterministic recommendation sections for the homepage.
 * Never labels guest results as personalized, never invents popularity metrics,
 * and clearly separates preview mode, empty DB, and DB error states.
 */
export function RecommendationsSection({
  bundle,
}: {
  bundle: HomeRecommendationsBundle;
}) {
  return (
    <SectionContainer
      id="recommendations"
      className="scroll-mt-20 border-t border-border-subtle bg-bg-secondary/35"
    >
      <PageContainer className="space-y-12">
        {bundle.source === "preview" && (
          <PreviewNoticeBanner message="DATABASE_URL is not configured — sections below demonstrate deterministic scoring over illustrative preview slots. Guest recommendations are never personalized or based on fabricated traffic." />
        )}

        {bundle.source === "error" ? (
          <ErrorState
            title="Recommendations temporarily unavailable"
            description={
              bundle.error ?? "Unable to load discovery suggestions right now."
            }
          />
        ) : bundle.sections.length === 0 ? (
          <EmptyState
            title="No published recommendations yet"
            description="The live database is connected, and no published catalog entries are available for recommendations yet."
          />
        ) : (
          bundle.sections.map((section) => {
            const badgeMeta = BASIS_BADGE[section.basis];
            return (
              <div key={section.id} className="space-y-6">
                <MotionReveal>
                  <SectionHeading
                    eyebrow={section.isPersonalized ? "Explicit Preferences" : "General Discovery"}
                    title={section.title}
                    description={section.description}
                    action={
                      <Badge
                        variant={badgeMeta.variant}
                        icon={
                          section.isPersonalized ? (
                            <Sparkles className="h-3 w-3" />
                          ) : (
                            <Compass className="h-3 w-3" />
                          )
                        }
                      >
                        {badgeMeta.label}
                      </Badge>
                    }
                  />
                </MotionReveal>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((rec, idx) => {
                    const accent = ACCENT_STYLES[rec.item.accent];
                    return (
                      <MotionReveal key={`${section.id}-${rec.item.id}`} delay={idx * 0.04}>
                        <article
                          className={cn(
                            "group flex h-full flex-col rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5",
                            accent.borderHover,
                            accent.glowHover,
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-bold tracking-wider",
                                  accent.softBg,
                                  accent.ring,
                                  accent.text,
                                )}
                              >
                                {rec.item.monogram}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
                                  {rec.item.subcategory}
                                </p>
                                <h3 className="line-clamp-1 text-base font-semibold text-text-primary">
                                  {rec.item.title}
                                </h3>
                              </div>
                            </div>
                          </div>

                          <p className="mt-3 flex-1 text-sm leading-relaxed text-text-secondary">
                            {rec.item.shortDescription}
                          </p>

                          <p className="mt-3 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs text-text-secondary">
                            <span className="font-medium text-text-primary">Why:</span>{" "}
                            {rec.primaryReason}
                          </p>

                          <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs">
                            <span className="font-mono text-[10px] text-text-muted uppercase">
                              /{rec.item.realm}
                            </span>
                            <Link
                              href={`/${rec.item.realm}?q=${encodeURIComponent(rec.item.title)}`}
                              className={cn(
                                "inline-flex items-center gap-1 font-medium hover:underline",
                                accent.text,
                              )}
                            >
                              Explore
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </article>
                      </MotionReveal>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}

        {!bundle.isPersonalized && bundle.source !== "error" && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-border-subtle bg-surface-card p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-text-primary">
                Want tailored matches based on your own explicit interests?
              </p>
              <p className="text-xs text-text-secondary">
                Guests always receive general discovery picks. Signing in is optional.
              </p>
            </div>
            <Link
              href="/account"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface-elevated px-4 text-xs font-medium text-text-primary transition hover:border-accent-cyan/60 hover:text-accent-cyan"
            >
              Manage preferences
            </Link>
          </div>
        )}
      </PageContainer>
    </SectionContainer>
  );
}
