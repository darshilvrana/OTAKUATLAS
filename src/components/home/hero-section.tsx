"use client";

import { ArrowRight, Compass, Sparkles } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { PageContainer } from "@/components/layout/containers";
import { MagneticWrapper } from "@/components/motion/primitives";
import { Badge } from "@/components/ui/feedback";
import { HERO_MEDIA } from "@/lib/data/home";
import { AtlasCanvas } from "./atlas-canvas";
import { HeroReveal } from "./motion-primitives";

const QUICK_JUMP = [
  { label: "Anime", href: "#adventures" },
  { label: "Manga", href: "#adventures" },
  { label: "Novels", href: "#adventures" },
  { label: "Games", href: "#adventures" },
] as const;

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  // Subtle GPU-composited scroll parallax (automatically neutralized under reduced-motion)
  const artY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const artScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.09]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-heading"
      className="relative isolate flex min-h-[min(82svh,44rem)] items-center overflow-hidden border-b border-border-subtle bg-bg-main lg:min-h-[min(86svh,52rem)]"
    >
      {/* Full-bleed original cosmic artwork with subtle scroll parallax */}
      <motion.div
        style={{ y: artY, scale: artScale }}
        className="pointer-events-none absolute inset-0 -z-20 will-change-transform"
      >
        <Image
          src={HERO_MEDIA.src}
          alt={HERO_MEDIA.alt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_48%] sm:object-[68%_45%]"
        />
      </motion.div>

      {/* Atmosphere & contrast scrims calibrated for crisp text in dark & light themes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[var(--oa-bg-main)] via-[var(--oa-bg-main)]/85 to-[var(--oa-bg-main)]/25 dark:via-[var(--oa-bg-main)]/80 dark:to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-[var(--oa-bg-main)] via-transparent to-[var(--oa-bg-main)]/40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-bg-main/30 light:bg-bg-main/60"
      />

      {/* Lightweight 3D-projected orbital starfield & portal rings */}
      <AtlasCanvas className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-95 light:opacity-55" />

      <PageContainer className="relative py-14 sm:py-22 lg:py-28">
        <div className="max-w-2xl space-y-6">
          <HeroReveal delay={0.04} y={14}>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge
                variant="cyan"
                icon={<Sparkles className="h-3 w-3" />}
                className="backdrop-blur-md"
              >
                General Discovery Platform
              </Badge>
              <span className="font-mono text-[11px] tracking-[0.14em] text-text-secondary uppercase">
                OtakuAtlas · SFW
              </span>
            </div>
          </HeroReveal>

          <HeroReveal delay={0.12}>
            <h1
              id="hero-heading"
              className="text-[length:var(--oa-text-display)] leading-[1.04] font-bold tracking-tight text-text-primary"
            >
              Discover Your{" "}
              <span className="oa-text-gradient-brand">Next World.</span>
            </h1>
          </HeroReveal>

          <HeroReveal delay={0.2}>
            <p className="max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
              Explore anime, manga, novels, games and incredible entertainment
              destinations — all in one place.
            </p>
          </HeroReveal>

          <HeroReveal delay={0.28}>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <MagneticWrapper strength={4} className="w-full sm:w-auto">
                <Link
                  href="#adventures"
                  className="inline-flex h-12 min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-medium whitespace-nowrap text-text-on-brand shadow-glow-indigo transition-all duration-150 hover:bg-brand-primary-hover active:scale-[0.98] sm:w-auto"
                >
                  <span>Start Exploring</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </MagneticWrapper>
              <Link
                href="#categories"
                className="oa-glass inline-flex h-12 min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-border-strong px-6 text-sm font-medium whitespace-nowrap text-text-primary transition-all duration-150 hover:border-accent-cyan/70 hover:text-accent-cyan active:scale-[0.98] sm:w-auto"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Explore Categories</span>
              </Link>
            </div>
          </HeroReveal>

          <HeroReveal delay={0.36} y={12}>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border-subtle/80 pt-6 text-xs text-text-secondary">
              <span className="font-mono text-[11px] tracking-[0.14em] text-text-muted uppercase">
                Realms:
              </span>
              {QUICK_JUMP.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-accent-cyan"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-accent-cyan/80"
                  />
                  {item.label}
                </Link>
              ))}
            </div>
          </HeroReveal>
        </div>
      </PageContainer>
    </section>
  );
}
