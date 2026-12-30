import { ArrowRight, Compass, Layers, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  PageContainer,
  SectionContainer,
} from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { PROMO_MEDIA } from "@/lib/data/home";
import { MotionReveal } from "./motion-primitives";

const PILLARS = [
  {
    icon: Compass,
    title: "Curated Discovery",
    body: "Compare legitimate platforms, catalogs, and communities from a single calm hub.",
  },
  {
    icon: Layers,
    title: "No Account Required",
    body: "Browse publicly without signing up. Optional accounts will unlock bookmarks later.",
  },
  {
    icon: ShieldCheck,
    title: "General & SFW",
    body: "Focused strictly on safe, lawfully accessible destinations — never piracy or hosting.",
  },
] as const;

export function DiscoveryPromo() {
  return (
    <SectionContainer id="atlas-mission" className="scroll-mt-20">
      <PageContainer>
        <MotionReveal>
          <div className="relative isolate overflow-hidden rounded-2xl border border-border-strong/70 bg-bg-secondary shadow-card">
            <div className="pointer-events-none absolute inset-0 -z-20">
              <Image
                src={PROMO_MEDIA.src}
                alt={PROMO_MEDIA.alt}
                fill
                unoptimized
                sizes="(max-width: 1280px) 100vw, 1280px"
                className="object-cover object-center opacity-70 light:opacity-35"
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-bg-main/95 via-bg-main/80 to-bg-secondary/75"
            />
            <span
              aria-hidden="true"
              className="oa-gradient-brand absolute inset-x-0 top-0 h-1"
            />

            <div className="grid gap-8 p-5 sm:gap-10 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:p-12">
              <div className="space-y-5">
                <Badge variant="mint">The OtakuAtlas Mission</Badge>
                <h2 className="text-[length:var(--oa-text-h1)] leading-[1.08] font-bold tracking-tight text-text-primary">
                  One Atlas.{" "}
                  <span className="oa-text-gradient-brand">Endless Worlds.</span>
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
                  From your next favourite anime to an entirely new gaming
                  universe, discover destinations that match your interests.
                </p>
                <div className="pt-1">
                  <Link
                    href="/explore"
                    className="inline-flex h-11 min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-medium text-text-on-brand shadow-glow-indigo transition hover:bg-brand-primary-hover active:scale-[0.98] sm:w-auto"
                  >
                    <span>Explore OtakuAtlas</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="grid gap-3.5">
                {PILLARS.map(({ icon: Icon, title, body }) => (
                  <div
                    key={title}
                    className="oa-glass flex items-start gap-3.5 rounded-xl border border-border-subtle p-4"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-primary-soft text-accent-cyan"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-semibold text-text-primary">
                        {title}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                        {body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </MotionReveal>
      </PageContainer>
    </SectionContainer>
  );
}
