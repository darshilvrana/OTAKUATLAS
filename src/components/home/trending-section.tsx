import { ArrowUpRight, Flame } from "lucide-react";
import Link from "next/link";
import {
  PageContainer,
  SectionContainer,
} from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import { DIRECTORY_LISTINGS } from "@/lib/data/directory";
import { cn } from "@/lib/utils/cn";
import { ACCENT_STYLES } from "./accent-styles";
import { MotionReveal } from "./motion-primitives";

const SPOTLIGHT_SLUGS = [
  "livechart",
  "bookwalker-global",
  "itch-io",
  "genshin-impact",
  "backloggd",
] as const;

export function TrendingSection() {
  const entries = SPOTLIGHT_SLUGS.map((slug, idx) => {
    const item = DIRECTORY_LISTINGS.find((i) => i.slug === slug);
    if (!item) return null;
    return {
      item,
      slot: String(idx + 1).padStart(2, "0"),
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  const lead = entries[0];

  return (
    <SectionContainer id="trending" className="scroll-mt-20">
      <PageContainer className="space-y-8">
        <MotionReveal>
          <SectionHeading
            eyebrow="Spotlight Board"
            title="Editorial Spotlight"
            description="Hand-picked real destinations across General realms. Order indicates editorial display position — never fabricated traffic or rankings."
            action={
              <Badge variant="violet" icon={<Flame className="h-3 w-3" />}>
                Editorial Selection
              </Badge>
            }
          />
        </MotionReveal>

        <div className="grid gap-4 lg:grid-cols-12">
          {lead && (
            <MotionReveal className="lg:col-span-5">
              <Link
                href={`/item/${lead.item.slug}`}
                className="oa-gradient-card group relative flex h-full min-h-[220px] flex-col justify-between overflow-hidden rounded-xl border border-border-strong/70 p-5 shadow-card transition-all duration-250 hover:border-accent-cyan/60 hover:shadow-glow-cyan active:scale-[0.99] sm:min-h-[260px] sm:p-7 [@media(hover:hover)]:hover:-translate-y-0.5"
              >
                <span
                  aria-hidden="true"
                  className="oa-gradient-brand absolute inset-x-0 top-0 h-1"
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="oa-tabular font-display text-4xl font-bold text-text-primary/25 transition-colors group-hover:text-accent-cyan/50">
                    {lead.slot}
                  </span>
                  <Badge variant="cyan">{lead.item.category}</Badge>
                </div>

                <div className="mt-8 space-y-2.5">
                  <p className="font-mono text-[10px] tracking-[0.14em] text-text-muted uppercase">
                    Editorial Pick · {lead.item.normalizedDomain ?? lead.item.subcategory}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-text-primary">
                    {lead.item.name}
                  </h3>
                  <p className="text-sm leading-relaxed text-text-secondary">
                    {lead.item.description}
                  </p>
                </div>

                <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent-cyan">
                  <span>Inspect Destination</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </MotionReveal>
          )}

          <div className="flex flex-col gap-3 lg:col-span-7">
            {entries.slice(1).map(({ item, slot }, idx) => {
              const accent = ACCENT_STYLES[item.accent];
              return (
                <MotionReveal key={item.id} delay={0.04 + idx * 0.05}>
                  <Link
                    href={`/item/${item.slug}`}
                    className={cn(
                      "group flex items-start gap-4 rounded-xl border border-border bg-surface-card p-4 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 sm:items-center sm:p-5",
                      accent.borderHover,
                    )}
                  >
                    <span
                      className={cn(
                        "oa-tabular flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border font-display text-base font-bold",
                        accent.softBg,
                        accent.ring,
                        accent.text,
                      )}
                    >
                      {slot}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
                          {item.category}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-1 w-1 rounded-full bg-border-strong"
                        />
                        <span className="text-[11px] text-text-muted">
                          {item.normalizedDomain ?? item.serviceType}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-text-primary sm:text-base">
                        {item.name}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary sm:text-sm">
                        {item.description}
                      </p>
                    </div>

                    <ArrowUpRight
                      className={cn(
                        "mt-1 hidden h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 min-[360px]:block sm:mt-0",
                        accent.text,
                      )}
                      aria-hidden="true"
                    />
                  </Link>
                </MotionReveal>
              );
            })}
          </div>
        </div>
      </PageContainer>
    </SectionContainer>
  );
}
