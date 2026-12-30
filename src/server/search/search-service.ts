import "server-only";
import { unstable_cache } from "next/cache";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { listActiveCategories } from "@/db/queries/categories";
import { listPublishedCollections } from "@/db/queries/collections";
import { listActiveEditorialPlacements } from "@/db/queries/homepage";
import {
  listRecentPublishedCatalog,
  searchPublishedCatalog,
  suggestPublishedCatalog,
} from "@/db/queries/search";
import { isDatabaseConfigured } from "@/lib/config/env";
import {
  ALL_CATEGORIES,
  DIRECTORY_COLLECTIONS,
  DIRECTORY_LISTINGS,
} from "@/lib/data/directory";
import type { PillarAccent } from "@/lib/data/home";
import {
  buildEmptyFacets,
  searchPreviewListings,
  serializeSearchParams,
  suggestPreviewCatalog,
} from "@/lib/search/params";
import type {
  SearchParamsState,
  SearchResultPayload,
  SearchSourceState,
  SearchSuggestionsPayload,
} from "@/lib/search/types";
import { mapCatalogItemToDirectoryListing } from "@/server/catalog/data-source";
import type {
  CategoryGroup,
  DirectoryCategory,
  DirectoryCollection,
  DirectoryListing,
  DiscoveryRealm,
} from "@/types/directory";

export const CATALOG_CACHE_TAG = "catalog-search";

const VALID_ACCENTS = new Set<PillarAccent>([
  "indigo",
  "violet",
  "cyan",
  "mint",
  "gold",
]);

function toAccent(value: string): PillarAccent {
  return VALID_ACCENTS.has(value as PillarAccent) ? (value as PillarAccent) : "cyan";
}

/**
 * Cached database search runner invalidated immediately via
 * `updateTag(CATALOG_CACHE_TAG)` inside admin mutations.
 */
const runCachedDbSearch = unstable_cache(
  async (serializedKey: string, params: SearchParamsState) => {
    void serializedKey;
    const db = getDb();
    const res = await searchPublishedCatalog(db, params);
    return {
      ...res,
      items: res.items.map(mapCatalogItemToDirectoryListing),
    };
  },
  ["otakuatlas-public-search-v1"],
  { revalidate: 60, tags: [CATALOG_CACHE_TAG] },
);

const runCachedDbSuggestions = unstable_cache(
  async (query: string) => {
    const db = getDb();
    return suggestPublishedCatalog(db, query, 6);
  },
  ["otakuatlas-public-suggest-v1"],
  { revalidate: 60, tags: [CATALOG_CACHE_TAG] },
);

/**
 * Strict 3-state search entry point:
 * 1. `DATABASE_URL` missing -> `"preview"` (honest illustrative dataset).
 * 2. DB configured, 0 published rows -> `"database"` with `items: []` (NEVER substitutes preview).
 * 3. DB configured, connection/query error -> `"error"` (distinct from empty catalog).
 */
export async function executeCatalogSearch(
  params: SearchParamsState,
): Promise<SearchResultPayload> {
  if (!isDatabaseConfigured()) {
    return searchPreviewListings(DIRECTORY_LISTINGS, params);
  }

  try {
    const key = serializeSearchParams(params);
    const res = await runCachedDbSearch(key, params);
    return {
      source: "database",
      items: res.items,
      total: res.total,
      page: res.page,
      pageSize: res.pageSize,
      totalPages: res.totalPages,
      facets: res.facets,
      applied: { ...params, page: res.page },
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[search:query] Database search failed:", safe.code, safe.message);
    return {
      source: "error",
      reason: "unavailable",
      error: "Live search is temporarily unavailable. Please try again shortly.",
      items: [],
      total: 0,
      page: 1,
      pageSize: params.pageSize,
      totalPages: 1,
      facets: buildEmptyFacets(),
      applied: params,
    };
  }
}

export async function executeCatalogSuggestions(
  query: string,
): Promise<SearchSuggestionsPayload> {
  if (!isDatabaseConfigured()) {
    return suggestPreviewCatalog(DIRECTORY_LISTINGS, ALL_CATEGORIES, query);
  }

  try {
    const res = await runCachedDbSuggestions(query);
    return {
      source: "database",
      items: res.items,
      categories: res.categories,
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[search:suggest] Database suggestion failed:", safe.code, safe.message);
    return {
      source: "error",
      error: "Suggestions are temporarily unavailable.",
      items: [],
      categories: [],
    };
  }
}

export interface TrendingPagePayload {
  source: SearchSourceState;
  error?: string;
  placements: Array<{
    id: string;
    title: string;
    description: string;
    categoryLabel: string;
    realm: DiscoveryRealm;
    accent: PillarAccent;
    isEditorialCuration: boolean;
    monogram: string;
    slug: string;
  }>;
  categories: readonly DirectoryCategory[];
  collections: readonly DirectoryCollection[];
}

export async function loadTrendingPageData(): Promise<TrendingPagePayload> {
  if (!isDatabaseConfigured()) {
    const spotlightSlugs = [
      "anilist",
      "manga-plus",
      "webtoon",
      "j-novel-club",
      "genshin-impact",
      "backloggd",
      "itch-io",
      "pixiv",
    ];
    const picked = spotlightSlugs
      .map((s) => DIRECTORY_LISTINGS.find((i) => i.slug === s))
      .filter((x): x is NonNullable<typeof x> => x !== undefined);
    return {
      source: "preview",
      placements: picked.map((i) => ({
        id: i.id,
        title: i.name,
        description: i.description,
        categoryLabel: i.category,
        realm: i.realm,
        accent: i.accent,
        isEditorialCuration: true,
        monogram: i.monogram,
        slug: i.slug,
      })),
      categories: ALL_CATEGORIES.filter((c) =>
        [
          "anime-streaming-platforms",
          "manhwa-platforms",
          "anime-rpgs",
          "web-novel-platforms",
        ].includes(c.id),
      ),
      collections: DIRECTORY_COLLECTIONS.slice(0, 3),
    };
  }

  try {
    const db = getDb();
    const [rawPlacements, catRows, colRows] = await Promise.all([
      listActiveEditorialPlacements(db, "TRENDING_EDITORIAL"),
      listActiveCategories(db),
      listPublishedCollections(db),
    ]);

    const placements = rawPlacements
      .map((p) => {
        if (p.catalogItem?.id) {
          const ctMap: Record<string, DiscoveryRealm> = {
            ANIME: "anime",
            MANGA: "manga",
            NOVEL: "novels",
            GAME: "games",
          };
          return {
            id: p.id,
            title: p.titleOverride ?? p.catalogItem.title,
            description: p.summaryOverride ?? p.catalogItem.shortDescription,
            categoryLabel: p.catalogItem.subcategory,
            realm: ctMap[p.catalogItem.contentType] ?? "anime",
            accent: toAccent(p.catalogItem.accent),
            isEditorialCuration: p.isEditorialCuration,
            monogram: p.catalogItem.monogram,
            slug: p.catalogItem.slug,
          };
        }
        return null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      source: "database",
      placements,
      categories: catRows.slice(0, 4).map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.name,
        description: r.description,
        group: r.groupName as CategoryGroup,
        href: r.href,
        accent: toAccent(r.accent),
        iconKey: r.icon as DirectoryCategory["iconKey"],
      })),
      collections: colRows.slice(0, 3).map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        description: r.description,
        category: r.categoryLabel,
        realm: r.realm as DiscoveryRealm,
        coverImage: r.coverImageUrl ?? "/images/collections-constellation.svg",
        coverAlt: r.coverAlt ?? r.title,
        accent: toAccent(r.accent),
        focusTags: r.focusTags,
        entryCount: r.isFixture ? null : Number(r.entryCount),
        statusLabel: r.isFixture ? "Concept" : "Published",
        targetHref: r.targetHref,
      })),
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[trending:load] Database failed:", safe.code, safe.message);
    return {
      source: "error",
      error: "Editorial spotlight data is temporarily unavailable.",
      placements: [],
      categories: [],
      collections: [],
    };
  }
}

export interface NewPagePayload {
  source: SearchSourceState;
  error?: string;
  recentlyAdded: readonly DirectoryListing[];
  recentlyUpdated: readonly DirectoryListing[];
  categories: readonly DirectoryCategory[];
  collections: readonly DirectoryCollection[];
}

export async function loadNewPageData(): Promise<NewPagePayload> {
  if (!isDatabaseConfigured()) {
    const addedSlugs = [
      "omoi",
      "balor-games",
      "infinity-nikki",
      "akiba-pass-tv",
      "cara",
      "hardcover",
    ];
    const updatedSlugs = [
      "bookwalker-global",
      "comic-meteor",
      "artfol",
      "magma",
    ];
    const pick = (slugs: string[]) =>
      slugs
        .map((s) => DIRECTORY_LISTINGS.find((i) => i.slug === s))
        .filter((x): x is NonNullable<typeof x> => x !== undefined);
    return {
      source: "preview",
      recentlyAdded: pick(addedSlugs),
      recentlyUpdated: pick(updatedSlugs),
      categories: ALL_CATEGORIES.slice(-4),
      collections: DIRECTORY_COLLECTIONS.slice(4, 7),
    };
  }

  try {
    const db = getDb();
    const [recent, catRows, colRows] = await Promise.all([
      listRecentPublishedCatalog(db, 6),
      listActiveCategories(db),
      listPublishedCollections(db),
    ]);

    return {
      source: "database",
      recentlyAdded: recent.recentlyAdded.map(mapCatalogItemToDirectoryListing),
      recentlyUpdated: recent.recentlyUpdated.map(mapCatalogItemToDirectoryListing),
      categories: catRows.slice(-4).map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.name,
        description: r.description,
        group: r.groupName as CategoryGroup,
        href: r.href,
        accent: toAccent(r.accent),
        iconKey: r.icon as DirectoryCategory["iconKey"],
      })),
      collections: colRows.slice(0, 3).map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        description: r.description,
        category: r.categoryLabel,
        realm: r.realm as DiscoveryRealm,
        coverImage: r.coverImageUrl ?? "/images/collections-constellation.svg",
        coverAlt: r.coverAlt ?? r.title,
        accent: toAccent(r.accent),
        focusTags: r.focusTags,
        entryCount: r.isFixture ? null : Number(r.entryCount),
        statusLabel: r.isFixture ? "Concept" : "Published",
        targetHref: r.targetHref,
      })),
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[new:load] Database failed:", safe.code, safe.message);
    return {
      source: "error",
      error: "Recently added catalog data is temporarily unavailable.",
      recentlyAdded: [],
      recentlyUpdated: [],
      categories: [],
      collections: [],
    };
  }
}

export async function loadStrictDirectoryCategories(): Promise<{
  source: SearchSourceState;
  error?: string;
  categories: readonly DirectoryCategory[];
}> {
  if (!isDatabaseConfigured()) {
    return { source: "preview", categories: ALL_CATEGORIES };
  }

  try {
    const rows = await listActiveCategories(getDb());
    return {
      source: "database",
      categories: rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.name,
        description: row.description,
        group: row.groupName as CategoryGroup,
        href: row.href,
        accent: toAccent(row.accent),
        iconKey: row.icon as DirectoryCategory["iconKey"],
      })),
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[categories:load] Database failed:", safe.code, safe.message);
    return {
      source: "error",
      error: "Categories are temporarily unavailable.",
      categories: [],
    };
  }
}
