"use client";

import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { SecondaryButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { SearchInput } from "@/components/ui/input";
import { ALL_CATEGORIES } from "@/lib/data/directory";
import { MOTION_SPRING } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";
import type { CategoryGroup } from "@/types/directory";
import { DiscoveryCategoryTile } from "./discovery-cards";

type FilterGroup = "All" | CategoryGroup;

const GROUP_OPTIONS: readonly FilterGroup[] = [
  "All",
  "Watch & Read",
  "Play",
  "Community & Tools",
];

const GROUP_ANCHORS: Record<CategoryGroup, string> = {
  "Watch & Read": "watch-read",
  Play: "play",
  "Community & Tools": "community-tools",
};

export function CategoriesDirectory({
  categories = ALL_CATEGORIES,
}: {
  categories?: readonly import("@/types/directory").DirectoryCategory[];
} = {}) {
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<FilterGroup>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories.filter((cat) => {
      if (activeGroup !== "All" && cat.group !== activeGroup) return false;
      if (!q) return true;
      return (
        cat.title.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.group.toLowerCase().includes(q)
      );
    });
  }, [categories, query, activeGroup]);

  const groupsToShow: CategoryGroup[] =
    activeGroup === "All"
      ? ["Watch & Read", "Play", "Community & Tools"]
      : [activeGroup];

  return (
    <div className="space-y-10">
      {/* Controls */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-bg-secondary/75 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full lg:max-w-md">
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={() => setQuery("")}
            placeholder="Search all 22 General categories..."
            aria-label="Search categories"
          />
        </div>
        <div
          role="group"
          aria-label="Filter category group"
          className="flex flex-wrap gap-2"
        >
          {GROUP_OPTIONS.map((group) => {
            const selected = activeGroup === group;
            return (
              <button
                key={group}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveGroup(group)}
                className={cn(
                  "relative min-h-[44px] cursor-pointer rounded-full border px-4 text-xs font-medium transition-colors sm:text-sm md:min-h-[38px]",
                  selected
                    ? "border-transparent text-text-on-brand"
                    : "border-border bg-surface-card text-text-secondary hover:border-border-strong hover:text-text-primary",
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="categories-group-pill"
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
      </div>

      {/* Grouped grids */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No categories found"
          description="Try a broader keyword or clear the active category filter."
          action={
            <SecondaryButton
              size="sm"
              onClick={() => {
                setQuery("");
                setActiveGroup("All");
              }}
            >
              Show All Categories
            </SecondaryButton>
          }
        />
      ) : (
        <div className="space-y-12">
          {groupsToShow.map((group) => {
            const items = filtered.filter((c) => c.group === group);
            if (items.length === 0) return null;
            return (
              <div
                key={group}
                id={GROUP_ANCHORS[group]}
                className="scroll-mt-24 space-y-5"
              >
                <div className="flex items-baseline justify-between gap-4 border-b border-border-subtle pb-3">
                  <h2 className="font-display text-2xl font-semibold text-text-primary">
                    {group}
                  </h2>
                  <span className="oa-tabular font-mono text-xs text-text-muted">
                    {items.length} {items.length === 1 ? "category" : "categories"}
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {items.map((category) => (
                    <DiscoveryCategoryTile key={category.id} category={category} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
