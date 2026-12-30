import Image from "next/image";
import type { ReactNode } from "react";
import { PageContainer } from "@/components/layout/containers";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/navigation/breadcrumbs";
import { Badge, type BadgeVariant } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";
import { PageHeroAmbient, PageHeroContent } from "./page-hero-motion";

export type PageHeroVariant =
  | "cosmos"
  | "aurora"
  | "editorial"
  | "archive"
  | "grid"
  | "manifesto";

export interface PageHeroProps {
  breadcrumbs: readonly BreadcrumbItem[];
  eyebrow: string;
  eyebrowVariant?: BadgeVariant;
  title: ReactNode;
  description: string;
  actions?: ReactNode;
  aside?: ReactNode;
  imageSrc?: string;
  imageAlt?: string;
  variant?: PageHeroVariant;
  className?: string;
}

const VARIANT_SURFACE: Record<PageHeroVariant, string> = {
  cosmos: "oa-gradient-cosmic",
  aurora: "bg-bg-secondary",
  editorial: "bg-bg-secondary",
  archive: "bg-bg-main",
  grid: "bg-bg-main",
  manifesto: "oa-gradient-cosmic",
};

const VARIANT_GLOW: Record<PageHeroVariant, string> = {
  cosmos: "from-brand-primary/20 via-brand-secondary/10 to-transparent",
  aurora: "from-accent-cyan/20 via-brand-primary/10 to-transparent",
  editorial: "from-brand-secondary/20 via-accent-cyan/8 to-transparent",
  archive: "from-accent-gold/18 via-brand-secondary/10 to-transparent",
  grid: "from-brand-primary/22 via-accent-cyan/14 to-transparent",
  manifesto: "from-accent-mint/14 via-brand-primary/14 to-transparent",
};

export function PageHero({
  breadcrumbs,
  eyebrow,
  eyebrowVariant = "cyan",
  title,
  description,
  actions,
  aside,
  imageSrc,
  imageAlt,
  variant = "cosmos",
  className,
}: PageHeroProps) {
  const isSvg = imageSrc?.endsWith(".svg");
  const showAmbient = variant === "cosmos" || variant === "grid";

  return (
    <section
      className={cn(
        "relative isolate overflow-hidden border-b border-border-subtle",
        VARIANT_SURFACE[variant],
        className,
      )}
    >
      {imageSrc && (
        <div className="pointer-events-none absolute inset-0 -z-20">
          <Image
            src={imageSrc}
            alt={imageAlt ?? ""}
            fill
            priority
            unoptimized={isSvg}
            sizes="100vw"
            className={cn(
              "object-cover object-center",
              isSvg ? "opacity-55 light:opacity-25" : "opacity-65 light:opacity-28",
            )}
          />
        </div>
      )}

      {/* Atmospheric tinted scrim preserving dark & light legibility */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br",
          VARIANT_GLOW[variant],
        )}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-bg-main/95 via-bg-main/84 to-bg-main/45 light:from-bg-main/96 light:via-bg-main/90 light:to-bg-main/72"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-bg-main via-transparent to-bg-main/30"
      />

      {variant === "grid" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--oa-border-subtle)_1px,transparent_1px),linear-gradient(to_bottom,var(--oa-border-subtle)_1px,transparent_1px)] bg-[size:44px_44px] opacity-25"
        />
      )}

      {showAmbient && <PageHeroAmbient density={18} />}

      {variant === "editorial" && (
        <span
          aria-hidden="true"
          className="oa-gradient-brand absolute inset-x-0 bottom-0 h-[2px] opacity-60"
        />
      )}

      <PageContainer className="py-12 sm:py-16 lg:py-20">
        <Breadcrumbs items={breadcrumbs} />

        <div
          className={cn(
            "mt-6 grid gap-8 lg:items-center",
            aside ? "lg:grid-cols-[1.25fr_0.9fr]" : "max-w-3xl",
          )}
        >
          <PageHeroContent className="space-y-4 sm:space-y-5">
            <Badge variant={eyebrowVariant}>{eyebrow}</Badge>

            <h1 className="text-[length:var(--oa-text-display)] leading-[1.05] font-bold tracking-tight text-text-primary">
              {title}
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-base lg:text-lg">
              {description}
            </p>

            {actions && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {actions}
              </div>
            )}
          </PageHeroContent>

          {aside && (
            <PageHeroContent className="min-w-0">{aside}</PageHeroContent>
          )}
        </div>
      </PageContainer>
    </section>
  );
}
