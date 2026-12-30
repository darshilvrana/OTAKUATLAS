import rawEntries from "../../../data/catalog/sources/entries.json";
import rawTaxonomy from "../../../data/catalog/categories/taxonomy.json";
import type { DirectoryListing } from "@/types/directory";
import type { CatalogSourceEntry } from "./schema";

const TAXONOMY_TITLE_MAP = new Map<string, string>(
  (rawTaxonomy as Array<{ slug: string; title: string }>).map((c) => [
    c.slug,
    c.title,
  ]),
);

/**
 * Single canonical source of truth mapping verified real directory entries from
 * `data/catalog/sources/entries.json` into the existing `DirectoryListing` contract.
 *
 * Honesty rules:
 * - Only entries with `publicationDecision === "PUBLISHED"` are exposed publicly.
 * - `lastCheckedAt` records the real verification date (YYYY-MM-DD).
 * - `createdAt` / `updatedAt` stay `null` in local preview mode until imported
 *   into PostgreSQL (never fabricated).
 * - `verificationStatus` honestly distinguishes `LIVE_VERIFIED` ("verified")
 *   from `MANUAL_VERIFICATION_REQUIRED` ("needs_review").
 */
export const REAL_CATALOG_ENTRIES: readonly CatalogSourceEntry[] = (
  rawEntries as CatalogSourceEntry[]
).filter((e) => e.publicationDecision === "PUBLISHED");

export const REAL_DIRECTORY_LISTINGS: readonly DirectoryListing[] =
  REAL_CATALOG_ENTRIES.map((entry) => ({
    id: entry.id,
    slug: entry.slug,
    name: entry.name,
    alternativeTitles: entry.alternativeTitles,
    description: entry.shortDescription,
    fullDescription: entry.description,
    officialUrl: entry.officialUrl,
    normalizedDomain: entry.normalizedDomain,
    realm: entry.realm,
    category:
      TAXONOMY_TITLE_MAP.get(entry.primaryCategory) ?? entry.primaryCategory,
    categories: entry.categorySlugs,
    subcategory: entry.subcategory,
    serviceType: entry.serviceType,
    logo: null,
    coverImage:
      entry.realm === "anime"
        ? "/images/discovery-anime.svg"
        : entry.realm === "manga"
          ? "/images/discovery-manga.svg"
          : entry.realm === "novels"
            ? "/images/discovery-novels.svg"
            : entry.realm === "games"
              ? "/images/discovery-games.svg"
              : "/images/collections-constellation.svg",
    monogram: entry.monogram,
    accent: entry.accent,
    supportedPlatforms: entry.supportedPlatforms,
    supportedLanguages: entry.supportedLanguages,
    supportedRegions: entry.supportedRegions,
    pricingModel: entry.pricingModel,
    pricingNote: entry.pricingNote,
    registrationRequired: entry.registrationRequired,
    ...(entry.playMode ? { playMode: entry.playMode } : {}),
    ...(entry.genre ? { genre: entry.genre } : {}),
    tags: entry.tags,
    features: entry.features,
    limitations: entry.limitations,
    verificationStatus:
      entry.operationalStatus === "LIVE_VERIFIED" ? "verified" : "needs_review",
    rightsStatus: entry.rightsStatus,
    sfwStatus: entry.sfwStatus,
    operationalStatus: entry.operationalStatus,
    evidenceUrls: entry.evidenceUrls,
    verificationNote: entry.verificationNote ?? null,
    isRealDirectory: true,
    lastCheckedAt: entry.lastVerifiedAt,
    createdAt: null,
    updatedAt: null,
  }));

export function getTaxonomyCategoryTitle(slug: string): string {
  return TAXONOMY_TITLE_MAP.get(slug) ?? slug;
}

export function getRealDirectoryStats() {
  let liveVerified = 0;
  let manualCheck = 0;
  for (const e of REAL_CATALOG_ENTRIES) {
    if (e.operationalStatus === "LIVE_VERIFIED") liveVerified++;
    else manualCheck++;
  }
  return {
    totalPublished: REAL_CATALOG_ENTRIES.length,
    liveVerified,
    manualCheck,
    categoriesCount: TAXONOMY_TITLE_MAP.size,
  };
}
