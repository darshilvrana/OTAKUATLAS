import { ArrowRight, ArrowUpRight, MonitorSmartphone } from "lucide-react";
import Link from "next/link";
import {
  PageContainer,
  SectionContainer,
} from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import { FEATURED_DISCOVERIES } from "@/lib/data/home";
import { cn } from "@/lib/utils/cn";
import { ACCENT_STYLES } from "./accent-styles";
import { MotionReveal } from "./motion-primitives";

export function FeaturedDiscoveries() {
  return (
    <SectionContainer
      id="featured"
      className="border-y border-border-subtle bg-bg-secondary/55"
    >
      <PageContainer className="space-y-8">
        <MotionReveal>
          <SectionHeading
            eyebrow="Preview Directory"
            title="Featured Discoveries"
            description="Explore interesting destinations from across the entertainment universe."
            action={
              <Link
                href="/explore"
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-surface-card px-4 text-sm font-medium text-text-primary transition hover:border-accent-cyan/60 hover:text-accent-cyan"
              >
                <span>Browse All</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
        </MotionReveal>

        <MotionReveal delay={0.05}>
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-card/80 px-3.5 py-1.5 text-xs text-text-muted">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-accent-gold"
            />
            Illustrative preview slots — verified directory listings will populate
            when the catalog backend connects.
          </p>
        </MotionReveal>

        {/* Responsive grid on md+, flush-aligned horizontal snap track on narrow mobile */}
        <div className="-mx-[max(var(--oa-space-gutter),var(--oa-safe-left))] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(var(--oa-space-gutter),var(--oa-safe-left))] pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
          {FEATURED_DISCOVERIES.map((item, idx) => {
            const accent = ACCENT_STYLES[item.accent];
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
                          {item.name}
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
                    {item.platforms.map((platform) => (
                      <span
                        key={platform}
                        className="rounded border border-border-subtle bg-bg-secondary px-2 py-0.5 font-mono text-[10px] text-text-secondary"
                      >
                        {platform}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3.5">
                    <Badge variant="neutral">Illustrative</Badge>
                    <Link
                      href={item.href}
                      className={cn(
                        "inline-flex items-center gap-1 text-xs font-medium transition hover:underline",
                        accent.text,
                      )}
                    >
                      <span>Explore Realm</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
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
