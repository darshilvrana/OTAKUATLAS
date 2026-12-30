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

/**
 * Reads published catalog items from PostgreSQL when configured, otherwise
 * returns the Phase 3 illustrative preview dataset explicitly labeled as `"preview"`.
 */
export async function loadDirectoryListings(): Promise<
  DataSourceResult<readonly DirectoryListing[]>
> {
  if (!isDatabaseConfigured()) {
    return {
      source: "preview",
      reason: "not_configured",
      data: DIRECTORY_LISTINGS,
    };
  }

  try {
    const db = getDb();
    const result = await listPublishedCatalogItems(db, {
      page: 1,
      pageSize: 100,
    });
    return {
      source: "database",
      data: result.items.map(mapCatalogItemToDirectoryListing),
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[data-source:listings] Falling back to preview:", safe.code, safe.message);
    return {
      source: "preview",
      reason: "unavailable",
      data: DIRECTORY_LISTINGS,
    };
  }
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
