"use client";

import {
  ArrowUpRight,
  BookOpen,
  Globe,
  Library,
  MessageSquare,
  Monitor,
  Palette,
  Smartphone,
  Sparkles,
  Swords,
  Tv,
  Users,
  Wrench,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState, type ComponentType } from "react";
import {
  PageContainer,
  SectionContainer,
} from "@/components/layout/containers";
import { SectionHeading } from "@/components/ui/surface";
import { GENERAL_CATEGORIES, type CategoryTile } from "@/lib/data/home";
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";
import { ACCENT_STYLES } from "./accent-styles";
import { MotionReveal } from "./motion-primitives";

const ICON_MAP: Record<
  CategoryTile["iconKey"],
  ComponentType<{ className?: string }>
> = {
  tv: Tv,
  bookOpen: BookOpen,
  library: Library,
  monitor: Monitor,
  smartphone: Smartphone,
  globe: Globe,
  swords: Swords,
  users: Users,
  sparkles: Sparkles,
  messageSquare: MessageSquare,
  palette: Palette,
  wrench: Wrench,
};

type GroupFilter = "All" | CategoryTile["group"];

const GROUPS: readonly GroupFilter[] = [
  "All",
  "Watch & Read",
  "Play",
  "Community & Tools",
];

export function CategoryExplorer() {
  const [activeGroup, setActiveGroup] = useState<GroupFilter>("All");

  const visible =
    activeGroup === "All"
      ? GENERAL_CATEGORIES
      : GENERAL_CATEGORIES.filter((cat) => cat.group === activeGroup);

  return (
    <SectionContainer
      id="categories"
      className="scroll-mt-20 border-y border-border-subtle bg-bg-secondary/50"
    >
      <PageContainer className="space-y-8">
        <MotionReveal>
          <SectionHeading
            eyebrow="General Directory · SFW"
            title="Explore Your Interests"
            description="Twelve core destinations covering licensed watch and read platforms, games, communities, and discovery tools."
          />
        </MotionReveal>

        <MotionReveal delay={0.04}>
          <div
            role="group"
            aria-label="Filter categories by interest group"
            className="flex flex-wrap gap-2"
          >
            {GROUPS.map((group) => {
              const selected = activeGroup === group;
              return (
                <button
                  key={group}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveGroup(group)}
                  className={cn(
                    "relative inline-flex min-h-[44px] cursor-pointer items-center rounded-full border px-4 text-xs font-medium transition-colors duration-150 sm:text-sm md:min-h-[38px]",
                    selected
                      ? "border-transparent text-text-on-brand"
                      : "border-border bg-surface-card text-text-secondary hover:border-border-strong hover:text-text-primary",
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId="home-category-active-pill"
                      transition={MOTION_SPRING.snappy}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-brand-primary shadow-subtle"
                    />
                  )}
                  <span className="relative z-10">{group}</span>
                </button>
              );
            })}
          </div>
        </MotionReveal>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((category, idx) => {
            const Icon = ICON_MAP[category.iconKey];
            const accent = ACCENT_STYLES[category.accent];
            return (
              <motion.div
                key={`${activeGroup}-${category.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: MOTION_DURATION.standard,
                  delay: Math.min(idx * 0.028, 0.24),
                  ease: MOTION_EASE.emphasized,
                }}
                className="h-full"
              >
                <Link
                  href={category.href}
                  className={cn(
                    "group flex h-full flex-col rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99]",
                    accent.borderHover,
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border",
                        accent.softBg,
                        accent.ring,
                        accent.text,
                      )}
                      aria-hidden="true"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <ArrowUpRight
                      className={cn(
                        "h-4 w-4 text-text-muted transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
                        accent.text,
                      )}
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="mt-4 font-display text-base font-semibold text-text-primary">
                    {category.title}
                  </h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-text-secondary sm:text-sm">
                    {category.description}
                  </p>

                  <span className="mt-4 font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
                    {category.group}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </PageContainer>
    </SectionContainer>
  );
}
