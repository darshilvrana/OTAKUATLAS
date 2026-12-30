import { ArrowRight, ArrowUpRight, MonitorSmartphone } from "lucide-react";
import Link from "next/link";
import {
  PageContainer,
  SectionContainer,
} from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import { DIRECTORY_LISTINGS } from "@/lib/data/directory";
import { getSafeExternalHref } from "@/lib/security/url";
import { cn } from "@/lib/utils/cn";
import { ACCENT_STYLES } from "./accent-styles";
import { MotionReveal } from "./motion-primitives";

const FEATURED_SLUGS = [
  "anilist",
  "manga-plus",
  "webtoon",
  "j-novel-club",
  "steam",
  "pixiv",
] as const;

export function FeaturedDiscoveries() {
  const featured = FEATURED_SLUGS.map((slug) =>
    DIRECTORY_LISTINGS.find((i) => i.slug === slug),
  ).filter((i): i is NonNullable<typeof i> => i !== undefined);

  return (
    <SectionContainer
      id="featured"
      className="border-y border-border-subtle bg-bg-secondary/55"
    >
      <PageContainer className="space-y-8">
        <MotionReveal>
          <SectionHeading
            eyebrow="Verified Directory"
            title="Featured Discoveries"
            description="Explore real, curated destinations across anime, manga, webtoons, light novels, games, and illustration."
            action={
              <Link
                href="/explore"
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-surface-card px-4 text-sm font-medium text-text-primary transition hover:border-accent-cyan/60 hover:text-accent-cyan"
              >
                <span>Browse All ({DIRECTORY_LISTINGS.length})</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
        </MotionReveal>

        <MotionReveal delay={0.05}>
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-card/80 px-3.5 py-1.5 text-xs text-text-muted">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-accent-mint"
            />
            Editorial selection from {DIRECTORY_LISTINGS.length} unique General (SFW) destinations — not paid placements or live traffic rankings.
          </p>
        </MotionReveal>

        <div className="-mx-[max(var(--oa-space-gutter),var(--oa-safe-left))] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(var(--oa-space-gutter),var(--oa-safe-left))] pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
          {featured.map((item, idx) => {
            const accent = ACCENT_STYLES[item.accent];
            const safeHref = item.officialUrl
              ? getSafeExternalHref(item.officialUrl)
              : null;
            return (
              <MotionReveal
                key={item.id}
                delay={idx * 0.05}
                className="w-[min(85vw,340px)] shrink-0 snap-start md:w-auto md:max-w-none md:shrink"
              >
                <article
                  className={cn(
                    "group flex h-full flex-col rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition-all duration-200 ease-[var(--oa-ease-standard)] hover:-translate-y-0.5",
                    accent.borderHover,
                    accent.glowHover,
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-bold tracking-wider",
                          accent.softBg,
                          accent.ring,
                          accent.text,
                        )}
                      >
                        {item.monogram}
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] tracking-[0.14em] text-text-muted uppercase">
                          {item.category}
                        </p>
                        <h3 className="text-base leading-snug font-semibold text-text-primary">
                          <Link
                            href={`/item/${item.slug}`}
                            className="hover:text-accent-cyan"
                          >
                            {item.name}
                          </Link>
                        </h3>
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 flex-1 text-sm leading-relaxed text-text-secondary">
                    {item.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <MonitorSmartphone
                      className="mr-0.5 h-3.5 w-3.5 text-text-muted"
                      aria-hidden="true"
                    />
                    {item.supportedPlatforms.slice(0, 4).map((platform) => (
                      <span
                        key={platform}
                        className="rounded border border-border-subtle bg-bg-secondary px-2 py-0.5 font-mono text-[10px] text-text-secondary"
                      >
                        {platform}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-border-subtle pt-3.5">
                    <Badge
                      variant={
                        item.verificationStatus === "verified" ? "mint" : "warning"
                      }
                    >
                      {item.verificationStatus === "verified"
                        ? "Live Verified"
                        : "Manual Check"}
                    </Badge>
                    {safeHref ? (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-medium transition hover:underline",
                          accent.text,
                        )}
                      >
                        <span>Official Site</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        href={`/item/${item.slug}`}
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-medium transition hover:underline",
                          accent.text,
                        )}
                      >
                        <span>Details</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </article>
              </MotionReveal>
            );
          })}
        </div>
      </PageContainer>
    </SectionContainer>
  );
}
