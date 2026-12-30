import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PageContainer, SectionContainer } from "@/components/layout/containers";

export interface PageCtaProps {
  eyebrow?: string;
  title: string;
  description: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

export function PageCta({
  eyebrow = "Continue Exploring",
  title,
  description,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
}: PageCtaProps) {
  return (
    <SectionContainer className="border-t border-border-subtle">
      <PageContainer>
        <div className="oa-gradient-card relative overflow-hidden rounded-2xl border border-border-strong/70 p-6 text-center shadow-card sm:p-12">
          <span
            aria-hidden="true"
            className="oa-gradient-brand absolute inset-x-0 top-0 h-1"
          />
          <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-accent-cyan uppercase">
            {eyebrow}
          </p>
          <h2 className="mt-3 text-[length:var(--oa-text-h2)] font-bold tracking-tight text-text-primary">
            {title}
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
            {description}
          </p>
          <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href={primaryHref}
              className="inline-flex h-11 min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-medium text-text-on-brand shadow-glow-indigo transition hover:bg-brand-primary-hover active:scale-[0.98] sm:w-auto"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {secondaryLabel && secondaryHref && (
              <Link
                href={secondaryHref}
                className="inline-flex h-11 min-h-[44px] w-full items-center justify-center rounded-lg border border-border-strong bg-surface-card px-6 text-sm font-medium text-text-primary transition hover:border-accent-cyan/60 hover:text-accent-cyan active:scale-[0.98] sm:w-auto"
              >
                {secondaryLabel}
              </Link>
            )}
          </div>
        </div>
      </PageContainer>
    </SectionContainer>
  );
}
