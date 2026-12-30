import "server-only";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { listActiveCategories } from "@/db/queries/categories";
import { listPublishedCollections } from "@/db/queries/collections";
import {
  listPublishedCatalogItems,
  type CatalogItemSummary,
} from "@/db/queries/catalog";
import { isDatabaseConfigured } from "@/lib/config/env";
import {
  ALL_CATEGORIES,
  DIRECTORY_COLLECTIONS,
  DIRECTORY_LISTINGS,
} from "@/lib/data/directory";
import type { PillarAccent } from "@/lib/data/home";
import type {
  CategoryGroup,
  DirectoryCategory,
  DirectoryCollection,
  DirectoryListing,
  DiscoveryRealm,
  PlatformAvailability,
  PlayMode,
  PricingModel,
  RegistrationRequirement,
  VerificationStatus,
} from "@/types/directory";

export type DataSourceOrigin = "database" | "preview";
export type FallbackReason = "not_configured" | "unavailable";

export interface DataSourceResult<T> {
  source: DataSourceOrigin;
  reason?: FallbackReason;
  data: T;
}

const VALID_ACCENTS = new Set<PillarAccent>([
  "indigo",
  "violet",
  "cyan",
  "mint",
  "gold",
]);

function toAccent(value: string): PillarAccent {
  return VALID_ACCENTS.has(value as PillarAccent)
    ? (value as PillarAccent)
    : "cyan";
}

const CONTENT_TO_REALM: Record<string, DiscoveryRealm> = {
  ANIME: "anime",
  MANGA: "manga",
  NOVEL: "novels",
  GAME: "games",
};

const PRICING_TO_UI: Record<string, PricingModel> = {
  FREE: "Free",
  PAID: "Paid",
  FREE_TO_PLAY: "Free-to-play",
  FREEMIUM: "Freemium",
  SUBSCRIPTION: "Subscription",
  MIXED: "Mixed",
};

const REG_TO_UI: Record<string, RegistrationRequirement> = {
  NOT_REQUIRED: "Not required",
  OPTIONAL: "Optional",
  REQUIRED: "Required",
};

const VERIF_TO_UI: Record<string, VerificationStatus> = {
  ILLUSTRATIVE: "illustrative",
  PENDING: "pending",
  VERIFIED: "verified",
  NEEDS_REVIEW: "needs_review",
};

const PLAY_MODE_TO_UI: Record<string, PlayMode> = {
  SINGLE_PLAYER: "Single-player",
  MULTIPLAYER: "Multiplayer",
  BOTH: "Both",
};

const VALID_PLATFORMS = new Set<PlatformAvailability>([
  "Web",
  "Android",
  "iOS",
  "PC",
  "Browser",
  "Console",
  "E-Reader",
]);

/**
 * Pure adapter mapping a relational `CatalogItemSummary` into the existing
 * Phase 3 `DirectoryListing` UI contract.
 */
export function mapCatalogItemToDirectoryListing(
  row: CatalogItemSummary,
): DirectoryListing {
  return {
    id: row.id,
    slug: row.slug,
    name: row.title,
    description: row.shortDescription,
    officialUrl: row.officialWebsiteUrl ?? row.primaryExternalUrl,
    realm: CONTENT_TO_REALM[row.contentType] ?? "anime",
    category: row.categories[0]?.name ?? row.subcategory,
    categories: row.categories.map((c) => c.slug),
    subcategory: row.subcategory,
    logo: null,
    coverImage: row.coverImageUrl,
    monogram: row.monogram,
    accent: toAccent(row.accent),
    supportedPlatforms: row.platforms
      .map((p) => p.name as PlatformAvailability)
      .filter((p) => VALID_PLATFORMS.has(p)),
    supportedLanguages: row.supportedLanguages,
    pricingModel: PRICING_TO_UI[row.pricingModel] ?? "Free",
    registrationRequired: REG_TO_UI[row.registrationRequired] ?? "Optional",
    playMode: row.playMode ? PLAY_MODE_TO_UI[row.playMode] : undefined,
    genre: row.genres[0]?.name,
    tags: row.tags.map((t) => t.name),
    features: row.features,
    limitations: row.limitations,
    verificationStatus: VERIF_TO_UI[row.verificationStatus] ?? "illustrative",
    isRealDirectory: !row.isFixture,
    lastCheckedAt: row.lastCheckedAt ? row.lastCheckedAt.toISOString() : null,
    createdAt: row.isFixture ? null : row.createdAt.toISOString(),
    updatedAt: row.isFixture ? null : row.updatedAt.toISOString(),
  };
}

export interface PaginatedDataSourceResult<T> extends DataSourceResult<readonly T[]> {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
  isTruncated: boolean;
}

export interface DirectoryPaginationOptions {
  page?: number;
  pageSize?: number;
  contentType?: "ANIME" | "MANGA" | "NOVEL" | "GAME";
  categorySlug?: string;
  sort?: "featured" | "title_asc" | "title_desc" | "published_desc";
}

function paginatePreviewListings(
  options: DirectoryPaginationOptions = {},
): PaginatedDataSourceResult<DirectoryListing> {
  const safePageSize = Math.max(1, Math.min(100, Math.floor(options.pageSize ?? 24)));
  const requestedPage = Math.max(1, Math.floor(options.page ?? 1));

  const realmByType: Record<string, DiscoveryRealm> = {
    ANIME: "anime",
    MANGA: "manga",
    NOVEL: "novels",
    GAME: "games",
  };

  let filtered = DIRECTORY_LISTINGS.filter((item) => {
    if (options.contentType && item.realm !== realmByType[options.contentType]) {
      return false;
    }
    if (
      options.categorySlug &&
      !(item.categories?.includes(options.categorySlug) ?? false)
    ) {
      return false;
    }
    return true;
  });

  if (options.sort === "title_asc") {
    filtered = [...filtered].sort(
      (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
    );
  } else if (options.sort === "title_desc") {
    filtered = [...filtered].sort(
      (a, b) => b.name.localeCompare(a.name) || a.id.localeCompare(b.id),
    );
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(requestedPage, totalPages);
  const start = (safePage - 1) * safePageSize;
  const pageItems = filtered.slice(start, start + safePageSize);

  return {
    source: "preview",
    reason: "not_configured",
    data: pageItems,
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
    hasMore: safePage < totalPages,
    isTruncated: total > pageItems.length,
  };
}

/**
 * Paginated directory loader supporting both PostgreSQL and Preview mode with
 * identical bounds, deterministic ordering, accurate total counts, and zero
 * silent 100-row truncation.
 */
export async function loadPaginatedDirectoryListings(
  options: DirectoryPaginationOptions = {},
): Promise<PaginatedDataSourceResult<DirectoryListing>> {
  const safePageSize = Math.max(1, Math.min(100, Math.floor(options.pageSize ?? 24)));
  const requestedPage = Math.max(1, Math.floor(options.page ?? 1));

  if (!isDatabaseConfigured()) {
    return paginatePreviewListings({
      ...options,
      page: requestedPage,
      pageSize: safePageSize,
    });
  }

  try {
    const db = getDb();
    const result = await listPublishedCatalogItems(db, {
      page: requestedPage,
      pageSize: safePageSize,
      ...(options.contentType ? { contentType: options.contentType } : {}),
      ...(options.categorySlug ? { categorySlug: options.categorySlug } : {}),
      ...(options.sort ? { sort: options.sort } : {}),
    });
    const items = result.items.map(mapCatalogItemToDirectoryListing);
    return {
      source: "database",
      data: items,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasMore: result.page < result.totalPages,
      isTruncated: result.total > items.length,
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[data-source:listings] Falling back to preview:", safe.code, safe.message);
    const fallback = paginatePreviewListings({
      ...options,
      page: requestedPage,
      pageSize: safePageSize,
    });
    return { ...fallback, reason: "unavailable" };
  }
}

/**
 * Reads a paginated slice of published catalog items from PostgreSQL when
 * configured (never silently pretending a 100-row page is the full catalog).
 * Callers needing arbitrary pages should use `loadPaginatedDirectoryListings`
 * or `executeCatalogSearch`.
 */
export async function loadDirectoryListings(
  options: DirectoryPaginationOptions = {},
): Promise<PaginatedDataSourceResult<DirectoryListing>> {
  return loadPaginatedDirectoryListings(options);
}

export async function loadDirectoryCategories(): Promise<
  DataSourceResult<readonly DirectoryCategory[]>
> {
  if (!isDatabaseConfigured()) {
    return {
      source: "preview",
      reason: "not_configured",
      data: ALL_CATEGORIES,
    };
  }

  try {
    const db = getDb();
    const rows = await listActiveCategories(db);
    return {
      source: "database",
      data: rows.map((row) => ({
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
    console.error("[data-source:categories] Falling back to preview:", safe.code, safe.message);
    return {
      source: "preview",
      reason: "unavailable",
      data: ALL_CATEGORIES,
    };
  }
}

export async function loadDirectoryCollections(): Promise<
  DataSourceResult<readonly DirectoryCollection[]>
> {
  if (!isDatabaseConfigured()) {
    return {
      source: "preview",
      reason: "not_configured",
      data: DIRECTORY_COLLECTIONS,
    };
  }

  try {
    const db = getDb();
    const rows = await listPublishedCollections(db);
    return {
      source: "database",
      data: rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        description: row.description,
        category: row.categoryLabel,
        realm: row.realm as DiscoveryRealm,
        coverImage: row.coverImageUrl ?? "/images/collections-constellation.svg",
        coverAlt: row.coverAlt ?? row.title,
        accent: toAccent(row.accent),
        focusTags: row.focusTags,
        entryCount: row.isFixture ? null : Number(row.entryCount),
        statusLabel: row.isFixture ? "Concept" : "Published",
        targetHref: row.targetHref,
      })),
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[data-source:collections] Falling back to preview:", safe.code, safe.message);
    return {
      source: "preview",
      reason: "unavailable",
      data: DIRECTORY_COLLECTIONS,
    };
  }
}
