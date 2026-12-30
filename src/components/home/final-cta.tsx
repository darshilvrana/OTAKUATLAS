import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import {
  PageContainer,
  SectionContainer,
} from "@/components/layout/containers";
import { MotionReveal } from "./motion-primitives";

export function FinalCta() {
  return (
    <SectionContainer className="relative overflow-hidden border-t border-border-subtle">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 mx-auto h-64 w-full max-w-3xl -translate-y-1/2 rounded-full bg-brand-primary/15 blur-[72px] sm:h-72 sm:blur-[110px]"
      />
      <PageContainer>
        <MotionReveal>
          <div className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-border-strong/70 bg-surface-card/75 px-5 py-10 text-center shadow-card backdrop-blur-sm sm:px-12 sm:py-16">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-cyan/30 bg-accent-cyan-soft px-3 py-1 font-mono text-[11px] font-medium tracking-[0.14em] text-accent-cyan uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Ready To Explore
            </span>

            <h2 className="text-[length:var(--oa-text-h1)] leading-[1.08] font-bold tracking-tight text-text-primary">
              Your Next Adventure{" "}
              <span className="oa-text-gradient-brand">Starts Here.</span>
            </h2>

            <p className="mx-auto max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
              Explore new destinations, discover new interests and find your
              next favourite world.
            </p>

            <div className="flex flex-col items-stretch justify-center gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href="#adventures"
                className="inline-flex h-12 min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-7 text-sm font-medium text-text-on-brand shadow-glow-indigo transition-all duration-150 hover:bg-brand-primary-hover active:scale-[0.98] sm:w-auto"
              >
                <span>Start Discovering</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#categories"
                className="inline-flex h-12 min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface-elevated px-6 text-sm font-medium text-text-primary transition hover:border-accent-cyan/60 hover:text-accent-cyan active:scale-[0.98] sm:w-auto"
              >
                Browse Categories
              </Link>
            </div>
          </div>
        </MotionReveal>
      </PageContainer>
    </SectionContainer>
  );
}
