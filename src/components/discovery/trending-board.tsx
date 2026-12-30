"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { ACCENT_STYLES } from "@/components/home/accent-styles";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";
import type { PillarAccent } from "@/lib/data/home";
import type { DiscoveryRealm } from "@/types/directory";
import { LocalBookmarkButton } from "./discovery-cards";

type FilterRealm = "all" | DiscoveryRealm;

const REALM_FILTERS: Array<{ id: FilterRealm; label: string }> = [
  { id: "all", label: "All Realms" },
  { id: "anime", label: "Anime" },
  { id: "manga", label: "Manga" },
  { id: "novels", label: "Novels" },
  { id: "games", label: "Games" },
];

export interface TrendingPlacementItem {
  id: string;
  title: string;
  description: string;
  categoryLabel: string;
  realm: DiscoveryRealm;
  accent: PillarAccent;
  isEditorialCuration: boolean;
  monogram: string;
  slug: string;
}

export function TrendingBoard({
  items,
  isPreview = false,
}: {
  items: readonly TrendingPlacementItem[];
  isPreview?: boolean;
}) {
  const [realm, setRealm] = useState<FilterRealm>("all");

  const board = (
    realm === "all" ? items : items.filter((i) => i.realm === realm)
  ).slice(0, 12);

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label="Filter spotlight entries by realm"
        className="flex flex-wrap gap-2"
      >
        {REALM_FILTERS.map((rf) => {
          const active = realm === rf.id;
          return (
            <button
              key={rf.id}
              type="button"
              aria-pressed={active}
              onClick={() => setRealm(rf.id)}
              className={cn(
                "relative min-h-[44px] cursor-pointer rounded-full border px-4 text-xs font-medium transition-colors sm:text-sm md:min-h-[36px]",
                active
                  ? "border-transparent text-white"
                  : "border-border bg-surface-card text-text-secondary hover:border-border-strong hover:text-text-primary",
              )}
            >
              {active && (
                <motion.span
                  layoutId="trending-realm-pill"
                  transition={MOTION_SPRING.snappy}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-brand-secondary shadow-subtle"
                />
              )}
              <span className="relative z-10">{rf.label}</span>
            </button>
          );
        })}
      </div>

      {board.length === 0 ? (
        <EmptyState
          title="No editorial spotlight entries in this realm"
          description={
            isPreview
              ? "No illustrative spotlight slots matched this filter."
              : "No active editorial spotlight selections have been placed in this realm yet."
          }
        />
      ) : (
        <div className="space-y-3.5">
          {board.map((item, idx) => {
            const accent = ACCENT_STYLES[item.accent];
            const label = String(idx + 1).padStart(2, "0");
            return (
              <motion.div
                key={`${realm}-${item.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: MOTION_DURATION.standard,
                  delay: Math.min(idx * 0.04, 0.2),
                  ease: MOTION_EASE.emphasized,
                }}
              >
                <article
                  className={cn(
                    "flex flex-col gap-4 rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 sm:flex-row sm:items-center",
                    accent.borderHover,
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "oa-tabular flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border font-display text-lg font-bold",
                      accent.softBg,
                      accent.ring,
                      accent.text,
                    )}
                  >
                    {label}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
                        {item.categoryLabel}
                      </span>
                      <Badge variant="violet">
                        {isPreview ? "Editorial Preview" : "Editorial Selection"}
                      </Badge>
                    </div>
                    <h3 className="text-base font-semibold text-text-primary">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-text-secondary">
                      {item.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                    <LocalBookmarkButton listingId={item.id} listingName={item.title} />
                  </div>
                </article>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
