"use client";

import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { ContentType } from "@/db/schema/enums";
import { useRecentSearches } from "@/hooks/use-recent-searches";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion/config";
import {
  SEARCH_SORT_OPTIONS,
  serializeSearchParams,
} from "@/lib/search/params";
import type {
  SearchParamsState,
  SearchResultPayload,
  SearchSortKey,
} from "@/lib/search/types";
import { SecondaryButton } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { SearchInput, Select, TextInput } from "@/components/ui/input";
import { DirectoryListingCard, PreviewNoticeBanner } from "./discovery-cards";

export interface UrlCatalogBrowserProps {
  basePath: string;
  lockedType?: ContentType;
  result: SearchResultPayload;
  searchPlaceholder?: string;
  showTypeFilter?: boolean;
  showDateFilter?: boolean;
}

/**
 * URL-state-backed, server-fetched discovery browser.
 *
 * - Reflects search, filters, sorting, and pagination cleanly in URL query params.
 * - Preserves shareable links and browser back/forward history.
 * - Displays only filter facets that have meaningful available data.
 * - Clearly differentiates preview fallback, genuine empty DB, and DB errors.
 */
export function UrlCatalogBrowser({
  basePath,
  lockedType,
  result,
  searchPlaceholder = "Search titles, alternate names, categories, tags...",
  showTypeFilter = false,
  showDateFilter = false,
}: UrlCatalogBrowserProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { addSearch } = useRecentSearches();
  const [draftQuery, setDraftQuery] = useState(result.applied.q);
  const [prevAppliedQ, setPrevAppliedQ] = useState(result.applied.q);

  if (result.applied.q !== prevAppliedQ) {
    setPrevAppliedQ(result.applied.q);
    setDraftQuery(result.applied.q);
  }

  const navigate = (patch: Partial<SearchParamsState>, resetPage = true) => {
    const next: SearchParamsState = {
      ...result.applied,
      ...patch,
      ...(lockedType ? { type: lockedType } : {}),
      page: resetPage ? 1 : (patch.page ?? result.applied.page),
    };
    const qs = serializeSearchParams(next, { lockedType });
    const currentQs = serializeSearchParams(result.applied, { lockedType });
    if (qs === currentQs) return;
    if (next.q && patch.q !== undefined) addSearch(next.q);
    startTransition(() => {
      router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    });
  };

  // Debounced search URL update
  useEffect(() => {
    if (draftQuery.trim() === result.applied.q.trim()) return;
    const timer = window.setTimeout(() => {
      navigate({
        q: draftQuery.trim(),
        sort: draftQuery.trim() ? "relevance" : result.applied.sort === "relevance" ? "alpha_asc" : result.applied.sort,
      });
    }, 320);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftQuery]);

  const resetAll = () => {
    setDraftQuery("");
    startTransition(() => {
      router.push(basePath, { scroll: false });
    });
  };

  const activeFilters: Array<{ label: string; clear: () => void }> = [];
  if (result.applied.q) {
    activeFilters.push({
      label: `Search: "${result.applied.q}"`,
      clear: () => {
        setDraftQuery("");
        navigate({ q: "", sort: result.applied.sort === "relevance" ? "alpha_asc" : result.applied.sort });
      },
    });
  }
  if (!lockedType && result.applied.type) {
    activeFilters.push({
      label: `Type: ${result.applied.type}`,
      clear: () => navigate({ type: undefined }),
    });
  }
  if (result.applied.category) {
    activeFilters.push({
      label: `Category: ${result.applied.category}`,
      clear: () => navigate({ category: undefined }),
    });
  }
  if (result.applied.genre) {
    activeFilters.push({
      label: `Genre: ${result.applied.genre}`,
      clear: () => navigate({ genre: undefined }),
    });
  }
  if (result.applied.tag) {
    activeFilters.push({
      label: `Tag: ${result.applied.tag}`,
      clear: () => navigate({ tag: undefined }),
    });
  }
  if (result.applied.platform) {
    activeFilters.push({
      label: `Platform: ${result.applied.platform}`,
      clear: () => navigate({ platform: undefined }),
    });
  }
  if (result.applied.serviceType) {
    activeFilters.push({
      label: `Service: ${result.applied.serviceType}`,
      clear: () => navigate({ serviceType: undefined }),
    });
  }
  if (result.applied.language) {
    activeFilters.push({
      label: `Language: ${result.applied.language}`,
      clear: () => navigate({ language: undefined }),
    });
  }
  if (result.applied.region) {
    activeFilters.push({
      label: `Region: ${result.applied.region}`,
      clear: () => navigate({ region: undefined }),
    });
  }
  if (result.applied.pricing) {
    activeFilters.push({
      label: `Access: ${result.applied.pricing}`,
      clear: () => navigate({ pricing: undefined }),
    });
  }
  if (result.applied.registration) {
    activeFilters.push({
      label: `Account: ${result.applied.registration}`,
      clear: () => navigate({ registration: undefined }),
    });
  }
  if (result.applied.playMode) {
    activeFilters.push({
      label: `Play mode: ${result.applied.playMode}`,
      clear: () => navigate({ playMode: undefined }),
    });
  }
  if (result.applied.dateFrom || result.applied.dateTo) {
    activeFilters.push({
      label: `Date: ${result.applied.dateFrom ?? "any"} – ${result.applied.dateTo ?? "any"}`,
      clear: () => navigate({ dateFrom: undefined, dateTo: undefined }),
    });
  }

  const buildPageHref = (pageNum: number) => {
    const qs = serializeSearchParams(
      { ...result.applied, page: pageNum },
      { lockedType },
    );
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const { facets } = result;
  const hasRealDateSort = result.source === "database";
  const sortOptions = hasRealDateSort
    ? SEARCH_SORT_OPTIONS
    : SEARCH_SORT_OPTIONS.filter(
        (opt) =>
          opt.value === "relevance" ||
          opt.value === "alpha_asc" ||
          opt.value === "alpha_desc",
      );

  return (
    <div className="space-y-6" aria-busy={isPending}>
      {result.source === "preview" && (
        <PreviewNoticeBanner message="Serving the verified OtakuAtlas real directory dataset (local JSON mode prior to Neon PostgreSQL connection). Accounts, persistent reviews, and admin mutations remain disabled until DATABASE_URL is connected." />
      )}

      {/* Search & Combined Filter Toolbar */}
      <div className="rounded-xl border border-border bg-bg-secondary/75 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <SearchInput
            value={draftQuery}
            onChange={(e) => setDraftQuery(e.target.value)}
            onClear={() => {
              setDraftQuery("");
              navigate({ q: "" });
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
          <Select
            aria-label="Sort results"
            value={result.applied.sort}
            onChange={(e) => navigate({ sort: e.target.value as SearchSortKey })}
            options={sortOptions}
          />
        </div>

        {/* Dynamic Facets — rendered only when supported options exist */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {showTypeFilter && !lockedType && facets.contentTypes.length > 1 && (
            <Select
              label="Content type"
              value={result.applied.type ?? ""}
              onChange={(e) =>
                navigate({
                  type: (e.target.value || undefined) as ContentType | undefined,
                })
              }
              options={[
                { value: "", label: "All types" },
                ...facets.contentTypes.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.categories.length > 1 && (
            <Select
              label="Category"
              value={result.applied.category ?? ""}
              onChange={(e) => navigate({ category: e.target.value || undefined })}
              options={[
                { value: "", label: "All categories" },
                ...facets.categories.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.genres.length > 1 && (
            <Select
              label="Genre"
              value={result.applied.genre ?? ""}
              onChange={(e) => navigate({ genre: e.target.value || undefined })}
              options={[
                { value: "", label: "All genres" },
                ...facets.genres.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.tags.length > 1 && (
            <Select
              label="Tag"
              value={result.applied.tag ?? ""}
              onChange={(e) => navigate({ tag: e.target.value || undefined })}
              options={[
                { value: "", label: "All tags" },
                ...facets.tags.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.platforms.length > 1 && (
            <Select
              label="Platform"
              value={result.applied.platform ?? ""}
              onChange={(e) => navigate({ platform: e.target.value || undefined })}
              options={[
                { value: "", label: "All platforms" },
                ...facets.platforms.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.serviceTypes && facets.serviceTypes.length > 1 && (
            <Select
              label="Service type"
              value={result.applied.serviceType ?? ""}
              onChange={(e) =>
                navigate({ serviceType: e.target.value || undefined })
              }
              options={[
                { value: "", label: "All service types" },
                ...facets.serviceTypes.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.languages && facets.languages.length > 1 && (
            <Select
              label="Language"
              value={result.applied.language ?? ""}
              onChange={(e) => navigate({ language: e.target.value || undefined })}
              options={[
                { value: "", label: "All languages" },
                ...facets.languages.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.regions && facets.regions.length > 1 && (
            <Select
              label="Region"
              value={result.applied.region ?? ""}
              onChange={(e) => navigate({ region: e.target.value || undefined })}
              options={[
                { value: "", label: "All regions" },
                ...facets.regions.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.pricingModels.length > 1 && (
            <Select
              label="Access model"
              value={result.applied.pricing ?? ""}
              onChange={(e) => navigate({ pricing: e.target.value || undefined })}
              options={[
                { value: "", label: "All access models" },
                ...facets.pricingModels.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.registrationOptions.length > 1 && (
            <Select
              label="Account requirement"
              value={result.applied.registration ?? ""}
              onChange={(e) =>
                navigate({ registration: e.target.value || undefined })
              }
              options={[
                { value: "", label: "Any requirement" },
                ...facets.registrationOptions.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}

          {facets.playModes.length > 1 && (
            <Select
              label="Play mode"
              value={result.applied.playMode ?? ""}
              onChange={(e) => navigate({ playMode: e.target.value || undefined })}
              options={[
                { value: "", label: "All play modes" },
                ...facets.playModes.map((o) => ({
                  value: o.value,
                  label: `${o.label} (${o.count})`,
                })),
              ]}
            />
          )}
        </div>

        {showDateFilter && result.source === "database" && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:max-w-md">
            <TextInput
              label="Release / pub. from"
              type="date"
              value={result.applied.dateFrom ?? ""}
              onChange={(e) => navigate({ dateFrom: e.target.value || undefined })}
            />
            <TextInput
              label="Release / pub. to"
              type="date"
              value={result.applied.dateTo ?? ""}
              onChange={(e) => navigate({ dateTo: e.target.value || undefined })}
            />
          </div>
        )}

        {/* Active Filters & Result Count */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3.5 text-xs">
          <p className="oa-tabular inline-flex items-center gap-1.5 text-text-muted">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            {result.source === "error" ? (
              <span>Search temporarily unavailable</span>
            ) : (
              <>
                Showing{" "}
                <span className="font-medium text-text-primary">
                  {result.items.length}
                </span>{" "}
                of{" "}
                <span className="font-medium text-text-primary">
                  {result.total}
                </span>{" "}
                {result.source === "database"
                  ? `published ${result.total === 1 ? "entry" : "entries"}`
                  : `verified directory ${result.total === 1 ? "entry" : "entries"}`}
              </>
            )}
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
                Clear all
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Distinct 3-state rendering: error vs genuine empty vs results */}
      {result.source === "error" ? (
        <ErrorState
          title="Search temporarily unavailable"
          description={
            result.error ??
            "The catalog database could not be reached. Please try again shortly."
          }
        />
      ) : result.items.length === 0 ? (
        <EmptyState
          title={
            result.source === "database" && activeFilters.length === 0
              ? "No published entries yet"
              : "No matching destinations found"
          }
          description={
            result.source === "database" && activeFilters.length === 0
              ? "The live database is connected, and no published entries exist in this view yet. Preview placeholders are never substituted for an empty catalog."
              : "Try broadening your search keywords or removing one or more active filters."
          }
          action={
            activeFilters.length > 0 ? (
              <SecondaryButton size="sm" onClick={resetAll}>
                Clear Filters
              </SecondaryButton>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: MOTION_DURATION.standard,
                  delay: Math.min(idx * 0.03, 0.18),
                  ease: MOTION_EASE.emphasized,
                }}
                className="h-full"
              >
                <DirectoryListingCard item={item} />
              </motion.div>
            ))}
          </div>

          {result.totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-5 text-xs text-text-secondary"
            >
              <span className="oa-tabular">
                Page {result.page} of {result.totalPages} ({result.total} total)
              </span>
              <div className="flex items-center gap-2">
                <Link
                  aria-disabled={result.page <= 1}
                  href={result.page <= 1 ? "#" : buildPageHref(result.page - 1)}
                  scroll={false}
                  className={`inline-flex h-10 items-center gap-1 rounded-md border border-border bg-surface-card px-3.5 font-medium transition ${
                    result.page <= 1
                      ? "pointer-events-none opacity-40"
                      : "hover:border-accent-cyan/60 hover:text-accent-cyan"
                  }`}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Link>
                <Link
                  aria-disabled={result.page >= result.totalPages}
                  href={
                    result.page >= result.totalPages
                      ? "#"
                      : buildPageHref(result.page + 1)
                  }
                  scroll={false}
                  className={`inline-flex h-10 items-center gap-1 rounded-md border border-border bg-surface-card px-3.5 font-medium transition ${
                    result.page >= result.totalPages
                      ? "pointer-events-none opacity-40"
                      : "hover:border-accent-cyan/60 hover:text-accent-cyan"
                  }`}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
