/**
 * Deterministic development fixture builders derived from the existing Phase 3
 * illustrative datasets so frontend and database share one canonical model.
 *
 * Honesty rules:
 * - Every seeded catalog item & collection sets `isFixture: true`.
 * - Verification status remains `ILLUSTRATIVE` (never silently elevated to VERIFIED).
 * - External URLs, release dates, publication dates, ratings, and popularity
 *   counts are strictly null/omitted.
 */

import {
  ALL_CATEGORIES,
  DIRECTORY_COLLECTIONS,
  DIRECTORY_LISTINGS,
} from "../../lib/data/directory";
import type {
  ContentType,
  PlatformTypeDb,
  PlayModeDb,
  PricingModelDb,
  RegistrationRequirementDb,
} from "../schema/enums";
import type {
  CatalogItemInput,
  CategoryInput,
  CollectionInput,
} from "../validation";

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const REALM_TO_CONTENT_TYPE: Record<string, ContentType> = {
  anime: "ANIME",
  manga: "MANGA",
  novels: "NOVEL",
  games: "GAME",
};

const PRICING_MAP: Record<string, PricingModelDb> = {
  Free: "FREE",
  Paid: "PAID",
  "Free-to-play": "FREE_TO_PLAY",
  Freemium: "FREEMIUM",
  Subscription: "SUBSCRIPTION",
  Mixed: "MIXED",
};

const REGISTRATION_MAP: Record<string, RegistrationRequirementDb> = {
  "Not required": "NOT_REQUIRED",
  Optional: "OPTIONAL",
  Required: "REQUIRED",
};

const PLAY_MODE_MAP: Record<string, PlayModeDb> = {
  "Single-player": "SINGLE_PLAYER",
  Multiplayer: "MULTIPLAYER",
  Both: "BOTH",
};

const PLATFORM_TYPE_MAP: Record<string, PlatformTypeDb> = {
  Web: "WEB",
  Android: "MOBILE",
  iOS: "MOBILE",
  PC: "DESKTOP",
  Browser: "BROWSER",
  Console: "CONSOLE",
  "E-Reader": "E_READER",
};

export interface PlatformFixture {
  slug: string;
  name: string;
  platformType: PlatformTypeDb;
  description: string;
}

export interface SimpleTaxonomyFixture {
  slug: string;
  name: string;
  description: string;
}

export function buildPlatformFixtures(): PlatformFixture[] {
  const seen = new Set<string>();
  const out: PlatformFixture[] = [];

  for (const item of DIRECTORY_LISTINGS) {
    for (const p of item.supportedPlatforms) {
      const slug = toSlug(p);
      if (seen.has(slug)) continue;
      seen.add(slug);
      out.push({
        slug,
        name: p,
        platformType: PLATFORM_TYPE_MAP[p] ?? "WEB",
        description: `Supported delivery platform: ${p}.`,
      });
    }
  }

  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export function buildCategoryFixtures(): CategoryInput[] {
  return ALL_CATEGORIES.map((cat, idx) => ({
    slug: cat.slug,
    name: cat.title,
    description: cat.description,
    icon: cat.iconKey,
    groupName: cat.group,
    accent: cat.accent,
    href: cat.href,
    displayOrder: idx,
    isActive: true,
    parentId: null,
  }));
}

export function buildGenreFixtures(): SimpleTaxonomyFixture[] {
  const seen = new Set<string>();
  const out: SimpleTaxonomyFixture[] = [];

  for (const item of DIRECTORY_LISTINGS) {
    if (!item.genre) continue;
    const slug = toSlug(item.genre);
    if (seen.has(slug)) continue;
    seen.add(slug);
    out.push({
      slug,
      name: item.genre,
      description: `Editorial genre classification: ${item.genre}.`,
    });
  }

  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export function buildTagFixtures(): SimpleTaxonomyFixture[] {
  const seen = new Set<string>();
  const out: SimpleTaxonomyFixture[] = [];

  for (const item of DIRECTORY_LISTINGS) {
    for (const feature of item.features) {
      const slug = toSlug(feature);
      if (seen.has(slug)) continue;
      seen.add(slug);
      out.push({
        slug,
        name: feature,
        description: `Catalog discovery attribute: ${feature}.`,
      });
    }
  }

  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export function buildCatalogFixtures(): CatalogItemInput[] {
  return DIRECTORY_LISTINGS.map((item) => {
    const contentType = REALM_TO_CONTENT_TYPE[item.realm] ?? "ANIME";
    const categorySlug = toSlug(item.category);

    return {
      slug: item.slug,
      title: item.name,
      alternativeTitles: [],
      shortDescription: item.description.slice(0, 320),
      description: item.description,
      contentType,
      status: "PUBLISHED",
      pricingModel: PRICING_MAP[item.pricingModel] ?? "FREE",
      registrationRequired:
        REGISTRATION_MAP[item.registrationRequired] ?? "OPTIONAL",
      playMode: item.playMode ? (PLAY_MODE_MAP[item.playMode] ?? null) : null,
      verificationStatus: "ILLUSTRATIVE",
      monogram: item.monogram,
      accent: item.accent,
      subcategory: item.subcategory,
      supportedLanguages: [...item.supportedLanguages],
      features: [...item.features],
      limitations: [...item.limitations],
      coverImageUrl: item.coverImage,
      bannerImageUrl: null,
      primaryExternalUrl: null,
      officialWebsiteUrl: null,
      isFixture: true,
      releaseDate: null,
      publicationDate: null,
      categorySlugs: [categorySlug],
      tagSlugs: item.features.map(toSlug),
      genreSlugs: item.genre ? [toSlug(item.genre)] : [],
      platformSlugs: item.supportedPlatforms.map(toSlug),
    };
  });
}

export function buildCollectionFixtures(): CollectionInput[] {
  return DIRECTORY_COLLECTIONS.map((col, idx) => ({
    slug: col.slug,
    title: col.title,
    description: col.description,
    categoryLabel: col.category,
    realm: col.realm,
    coverImageUrl: col.coverImage,
    coverAlt: col.coverAlt,
    accent: col.accent,
    focusTags: [...col.focusTags],
    targetHref: col.targetHref,
    status: "PUBLISHED",
    isFixture: true,
    displayOrder: idx,
  }));
}

export const EDITORIAL_PLACEMENT_FIXTURES = [
  {
    sectionKey: "FEATURED_DISCOVERIES" as const,
    catalogSlug: "simulcast-streaming-slot",
    displayOrder: 0,
  },
  {
    sectionKey: "FEATURED_DISCOVERIES" as const,
    catalogSlug: "official-manga-publisher-slot",
    displayOrder: 1,
  },
  {
    sectionKey: "FEATURED_DISCOVERIES" as const,
    catalogSlug: "serialized-web-novel-slot",
    displayOrder: 2,
  },
  {
    sectionKey: "FEATURED_DISCOVERIES" as const,
    catalogSlug: "anime-rpg-universe-slot",
    displayOrder: 3,
  },
  {
    sectionKey: "TRENDING_EDITORIAL" as const,
    catalogSlug: "anime-catalog-tracker-slot",
    displayOrder: 0,
  },
  {
    sectionKey: "TRENDING_EDITORIAL" as const,
    catalogSlug: "vertical-manhwa-platform-slot",
    displayOrder: 1,
  },
  {
    sectionKey: "NEW_DISCOVERIES" as const,
    catalogSlug: "indie-game-collective-slot",
    displayOrder: 0,
  },
] as const;

export const COLLECTION_MEMBERSHIP_FIXTURES: ReadonlyArray<{
  collectionSlug: string;
  catalogSlugs: readonly string[];
}> = [
  {
    collectionSlug: "beginner-friendly-anime-destinations",
    catalogSlugs: ["simulcast-streaming-slot", "anime-catalog-tracker-slot"],
  },
  {
    collectionSlug: "explore-the-world-of-manhwa",
    catalogSlugs: ["vertical-manhwa-platform-slot", "official-manga-publisher-slot"],
  },
  {
    collectionSlug: "discover-new-gaming-universes",
    catalogSlugs: ["pc-game-storefront-slot", "persistent-mmorpg-slot", "instant-browser-game-slot"],
  },
  {
    collectionSlug: "web-novel-discovery",
    catalogSlugs: ["serialized-web-novel-slot", "official-light-novel-imprint-slot"],
  },
  {
    collectionSlug: "anime-gaming-adventures",
    catalogSlugs: ["anime-rpg-universe-slot", "visual-novel-showcase-slot"],
  },
  {
    collectionSlug: "communities-for-entertainment-fans",
    catalogSlugs: ["anime-discussion-community-slot", "reading-tracker-community-slot", "gaming-community-hub-slot"],
  },
  {
    collectionSlug: "discover-independent-games",
    catalogSlugs: ["indie-game-collective-slot", "instant-browser-game-slot"],
  },
  {
    collectionSlug: "digital-reading-destinations",
    catalogSlugs: ["digital-comics-storefront-slot", "graphic-novel-archive-slot", "digital-books-store-slot"],
  },
];
