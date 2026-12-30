"use client";

import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { motion } from "motion/react";
import { useId, useMemo, useState } from "react";
import { EmptyState } from "@/components/ui/feedback";
import { SearchInput, Select } from "@/components/ui/input";
import { OutlineButton, SecondaryButton } from "@/components/ui/button";
import { getUniqueOptions } from "@/lib/data/directory-utils";
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";
import type { DirectoryListing, DirectorySortKey } from "@/types/directory";
import { DirectoryListingCard } from "./discovery-cards";

export interface FilterableDirectoryProps {
  items: readonly DirectoryListing[];
  searchPlaceholder?: string;
  showSubcategoryFilter?: boolean;
  showPlatformFilter?: boolean;
  showLanguageFilter?: boolean;
  showPricingFilter?: boolean;
  showRegistrationFilter?: boolean;
  showPlayModeFilter?: boolean;
  showGenreFilter?: boolean;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function FilterableDirectory({
  items,
  searchPlaceholder = "Search directory entries...",
  showSubcategoryFilter = true,
  showPlatformFilter = true,
  showLanguageFilter = false,
  showPricingFilter = true,
  showRegistrationFilter = false,
  showPlayModeFilter = false,
  showGenreFilter = false,
  pageSize = 6,
  emptyTitle = "No matching destinations",
  emptyDescription = "Adjust or clear your filters to browse all verified destinations in this view.",
}: FilterableDirectoryProps) {
  const pillGroupId = useId();
  const [query, setQuery] = useState("");
  const [subcategory, setSubcategory] = useState("all");
  const [platform, setPlatform] = useState("all");
  const [language, setLanguage] = useState("all");
  const [pricing, setPricing] = useState("all");
  const [registration, setRegistration] = useState("all");
  const [playMode, setPlayMode] = useState("all");
  const [genre, setGenre] = useState("all");
  const [sort, setSort] = useState<DirectorySortKey>("featured");
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const subcategories = useMemo(
    () => getUniqueOptions(items, (i) => i.subcategory),
    [items],
  );
  const platforms = useMemo(
    () => getUniqueOptions(items, (i) => i.supportedPlatforms),
    [items],
  );
  const languages = useMemo(
    () => getUniqueOptions(items, (i) => i.supportedLanguages),
    [items],
  );
  const pricingModels = useMemo(
    () => getUniqueOptions(items, (i) => i.pricingModel),
    [items],
  );
  const registrations = useMemo(
    () => getUniqueOptions(items, (i) => i.registrationRequired),
    [items],
  );
  const playModes = useMemo(
    () => getUniqueOptions(items, (i) => i.playMode),
    [items],
  );
  const genres = useMemo(
    () => getUniqueOptions(items, (i) => i.genre),
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (q) {
        const hay = `${item.name} ${item.category} ${item.subcategory} ${item.description} ${item.features.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (subcategory !== "all" && item.subcategory !== subcategory) return false;
      if (platform !== "all" && !item.supportedPlatforms.includes(platform as never)) {
        return false;
      }
      if (language !== "all" && !item.supportedLanguages.includes(language)) {
        return false;
      }
      if (pricing !== "all" && item.pricingModel !== pricing) return false;
      if (registration !== "all" && item.registrationRequired !== registration) {
        return false;
      }
      if (playMode !== "all" && item.playMode !== playMode) return false;
      if (genre !== "all" && item.genre !== genre) return false;
      return true;
    });

    if (sort === "name-asc") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sort === "name-desc") {
      return [...list].sort((a, b) => b.name.localeCompare(a.name));
    }
    return list;
  }, [
    items,
    query,
    subcategory,
    platform,
    language,
    pricing,
    registration,
    playMode,
    genre,
    sort,
  ]);

  const activeFilters: Array<{ label: string; clear: () => void }> = [];
  if (query.trim()) activeFilters.push({ label: `Query: "${query.trim()}"`, clear: () => setQuery("") });
  if (subcategory !== "all") activeFilters.push({ label: subcategory, clear: () => setSubcategory("all") });
  if (platform !== "all") activeFilters.push({ label: platform, clear: () => setPlatform("all") });
  if (language !== "all") activeFilters.push({ label: language, clear: () => setLanguage("all") });
  if (pricing !== "all") activeFilters.push({ label: pricing, clear: () => setPricing("all") });
  if (registration !== "all") activeFilters.push({ label: `Account: ${registration}`, clear: () => setRegistration("all") });
  if (playMode !== "all") activeFilters.push({ label: playMode, clear: () => setPlayMode("all") });
  if (genre !== "all") activeFilters.push({ label: genre, clear: () => setGenre("all") });

  const resetAll = () => {
    setQuery("");
    setSubcategory("all");
    setPlatform("all");
    setLanguage("all");
    setPricing("all");
    setRegistration("all");
    setPlayMode("all");
    setGenre("all");
    setSort("featured");
    setVisibleCount(pageSize);
  };

  const displayed = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="rounded-xl border border-border bg-bg-secondary/75 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_200px]">
          <SearchInput
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(pageSize);
            }}
            onClear={() => setQuery("")}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
          <Select
            aria-label="Sort preview entries"
            value={sort}
            onChange={(e) => setSort(e.target.value as DirectorySortKey)}
            options={[
              { value: "featured", label: "Preview Order" },
              { value: "name-asc", label: "Name (A–Z)" },
              { value: "name-desc", label: "Name (Z–A)" },
            ]}
          />
        </div>

        {/* Filter chips for subcategories */}
        {showSubcategoryFilter && subcategories.length > 1 && (
          <div
            role="group"
            aria-label="Filter by type"
            className="mt-4 flex flex-wrap gap-2"
          >
            <button
              type="button"
              aria-pressed={subcategory === "all"}
              onClick={() => {
                setSubcategory("all");
                setVisibleCount(pageSize);
              }}
              className={cn(
                "relative min-h-[40px] cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-colors md:min-h-[34px]",
                subcategory === "all"
                  ? "border-transparent text-text-on-brand"
                  : "border-border bg-surface-card text-text-secondary hover:border-border-strong hover:text-text-primary",
              )}
            >
              {subcategory === "all" && (
                <motion.span
                  layoutId={`${pillGroupId}-type-pill`}
                  transition={MOTION_SPRING.snappy}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-brand-primary shadow-subtle"
                />
              )}
              <span className="relative z-10">All Types</span>
            </button>
            {subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                aria-pressed={subcategory === sub}
                onClick={() => {
                  setSubcategory(sub);
                  setVisibleCount(pageSize);
                }}
                className={cn(
                  "relative min-h-[40px] cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-colors md:min-h-[34px]",
                  subcategory === sub
                    ? "border-transparent text-text-on-brand"
                    : "border-border bg-surface-card text-text-secondary hover:border-border-strong hover:text-text-primary",
                )}
              >
                {subcategory === sub && (
                  <motion.span
                    layoutId={`${pillGroupId}-type-pill`}
                    transition={MOTION_SPRING.snappy}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-brand-primary shadow-subtle"
                  />
                )}
                <span className="relative z-10">{sub}</span>
              </button>
            ))}
          </div>
        )}

        {/* Facet dropdowns — only rendered when data has >1 option */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {showPlatformFilter && platforms.length > 1 && (
            <Select
              label="Platform"
              value={platform}
              onChange={(e) => {
                setPlatform(e.target.value);
                setVisibleCount(pageSize);
              }}
              options={[
                { value: "all", label: "All platforms" },
                ...platforms.map((p) => ({ value: p, label: p })),
              ]}
            />
          )}
          {showLanguageFilter && languages.length > 1 && (
            <Select
              label="Language"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setVisibleCount(pageSize);
              }}
              options={[
                { value: "all", label: "All languages" },
                ...languages.map((l) => ({ value: l, label: l })),
              ]}
            />
          )}
          {showPricingFilter && pricingModels.length > 1 && (
            <Select
              label="Access Model"
              value={pricing}
              onChange={(e) => {
                setPricing(e.target.value);
                setVisibleCount(pageSize);
              }}
              options={[
                { value: "all", label: "All models" },
                ...pricingModels.map((p) => ({ value: p, label: p })),
              ]}
            />
          )}
          {showRegistrationFilter && registrations.length > 1 && (
            <Select
              label="Registration"
              value={registration}
              onChange={(e) => {
                setRegistration(e.target.value);
                setVisibleCount(pageSize);
              }}
              options={[
                { value: "all", label: "Any requirement" },
                ...registrations.map((r) => ({ value: r, label: r })),
              ]}
            />
          )}
          {showPlayModeFilter && playModes.length > 1 && (
            <Select
              label="Play Mode"
              value={playMode}
              onChange={(e) => {
                setPlayMode(e.target.value);
                setVisibleCount(pageSize);
              }}
              options={[
                { value: "all", label: "All modes" },
                ...playModes.map((m) => ({ value: m, label: m })),
              ]}
            />
          )}
          {showGenreFilter && genres.length > 1 && (
            <Select
              label="Genre"
              value={genre}
              onChange={(e) => {
                setGenre(e.target.value);
                setVisibleCount(pageSize);
              }}
              options={[
                { value: "all", label: "All genres" },
                ...genres.map((g) => ({ value: g, label: g })),
              ]}
            />
          )}
        </div>

        {/* Status & active filters */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3.5 text-xs">
          <p className="oa-tabular inline-flex items-center gap-1.5 text-text-muted">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Showing <span className="font-medium text-text-primary">{displayed.length}</span>{" "}
            of <span className="font-medium text-text-primary">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "destination" : "destinations"}
          </p>

          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilters.map((af) => (
                <button
                  key={af.label}
                  type="button"
                  onClick={af.clear}
                  className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border border-accent-cyan/40 bg-accent-cyan-soft px-3 py-1 text-[11px] font-medium text-accent-cyan"
                >
                  <span>{af.label}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-text-secondary hover:text-text-primary"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Results grid or empty state */}
      {displayed.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={
            <SecondaryButton size="sm" onClick={resetAll}>
              Clear Filters
            </SecondaryButton>
          }
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {displayed.map((item, idx) => (
              <motion.div
                key={`${subcategory}-${platform}-${pricing}-${item.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: MOTION_DURATION.standard,
                  delay: Math.min(idx * 0.035, 0.2),
                  ease: MOTION_EASE.emphasized,
                }}
                className="h-full"
              >
                <DirectoryListingCard item={item} />
              </motion.div>
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <OutlineButton
                onClick={() => setVisibleCount((prev) => prev + pageSize)}
              >
                Load More ({filtered.length - displayed.length} remaining)
              </OutlineButton>
            </div>
          )}
        </>
      )}
    </div>
  );
}
