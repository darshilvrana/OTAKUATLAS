import "server-only";
import { unstable_cache } from "next/cache";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import {
  loadPublishedRecommendationPool,
  loadUserPreferenceProfile,
} from "@/db/queries/recommendations";
import { isDatabaseConfigured } from "@/lib/config/env";
import { DIRECTORY_LISTINGS } from "@/lib/data/directory";
import {
  hasSufficientPreferences,
  scorePersonalizedForUser,
  scoreSimilarItems,
  selectEditorialPicks,
  selectExploreDifferent,
  selectMostBookmarked,
  selectRecentlyAdded,
} from "@/lib/recommendations/scoring";
import type {
  HomeRecommendationsBundle,
  RecommendationCandidate,
  RecommendationSectionData,
  ScoredRecommendation,
} from "@/lib/recommendations/types";
import { CATALOG_CACHE_TAG } from "@/server/search/search-service";
import type { ContentType } from "@/db/schema/enums";
import type { DiscoveryRealm } from "@/types/directory";

const REALM_TO_TYPE: Partial<Record<DiscoveryRealm, ContentType>> = {
  anime: "ANIME",
  manga: "MANGA",
  novels: "NOVEL",
  games: "GAME",
};

const getCachedRecommendationPool = unstable_cache(
  async () => loadPublishedRecommendationPool(getDb()),
  ["otakuatlas-recommendation-pool-v1"],
  { revalidate: 60, tags: [CATALOG_CACHE_TAG] },
);

/**
 * Maps Phase 3 illustrative listings into `RecommendationCandidate` ONLY when
 * `DATABASE_URL` is absent. Dates remain null and bookmarkCount remains 0.
 */
const EDITORIAL_SPOTLIGHT_SLUGS = new Set([
  "manga-plus",
  "anilist",
  "webtoon",
  "j-novel-club",
  "steam",
  "itch-io",
  "genshin-impact",
  "final-fantasy-xiv",
  "backloggd",
  "pixiv",
  "royal-road",
  "wuxiaworld",
]);

function buildPreviewCandidates(): RecommendationCandidate[] {
  return DIRECTORY_LISTINGS.flatMap((item) => {
    const contentType = REALM_TO_TYPE[item.realm];
    if (!contentType) return [];
    const catIds =
      item.categories && item.categories.length > 0
        ? [...item.categories]
        : [item.category];
    const tagList = item.tags && item.tags.length > 0 ? item.tags : item.features;
    return [
      {
        id: item.id,
        slug: item.slug,
        title: item.name,
        shortDescription: item.description,
        contentType,
        realm: item.realm,
        subcategory: item.subcategory,
        monogram: item.monogram,
        accent: item.accent,
        status: "PUBLISHED" as const,
        categoryIds: catIds,
        categoryNames: catIds,
        genreIds: item.genre ? [item.genre] : [],
        genreNames: item.genre ? [item.genre] : [],
        tagIds: tagList.slice(0, 5),
        tagNames: tagList.slice(0, 5),
        platformIds: item.supportedPlatforms,
        platformNames: item.supportedPlatforms,
        isEditorialFeatured: EDITORIAL_SPOTLIGHT_SLUGS.has(item.slug),
        isEditorialSpotlight: EDITORIAL_SPOTLIGHT_SLUGS.has(item.slug),
        bookmarkCount: 0,
        publishedAt: null,
        createdAt: null,
      },
    ];
  });
}

function buildGuestSections(
  candidates: readonly RecommendationCandidate[],
): RecommendationSectionData[] {
  const sections: RecommendationSectionData[] = [];

  const editorial = selectEditorialPicks(candidates, 6);
  if (editorial.length > 0) {
    sections.push({
      id: "editors-picks",
      title: "Editor's Picks",
      description:
        "Curated starting points across General realms — not personalized to you and not based on fabricated traffic.",
      basis: "editorial_curated",
      isPersonalized: false,
      items: editorial,
    });
  }

  const mostBookmarked = selectMostBookmarked(candidates, 6);
  if (mostBookmarked.length > 0) {
    sections.push({
      id: "most-bookmarked",
      title: "Most Bookmarked",
      description:
        "Published destinations saved most often by members using real bookmark counts.",
      basis: "most_bookmarked",
      isPersonalized: false,
      items: mostBookmarked,
    });
  }

  const recent = selectRecentlyAdded(candidates, 6);
  if (recent.length > 0) {
    sections.push({
      id: "recently-added",
      title: "Recently Added",
      description: "Newest published catalog entries ordered by real timestamps.",
      basis: "recently_added",
      isPersonalized: false,
      items: recent,
    });
  }

  const editorialIds = new Set(editorial.map((e) => e.item.id));
  const explore = selectExploreDifferent(candidates, null, editorialIds, { limit: 3 });
  if (explore.length > 0) {
    sections.push({
      id: "explore-different",
      title: "Explore Something Different",
      description: "Diverse realms to broaden what you discover next.",
      basis: "explore_different",
      isPersonalized: false,
      items: explore,
    });
  }

  return sections;
}

/**
 * Generates homepage recommendation sections for either a guest or an
 * authenticated user.
 *
 * Honesty rules:
 * - Never labels guest results as personalized.
 * - Never substitutes preview slots when DB is configured and empty.
 * - Never fabricates popularity, view counts, or adaptations.
 */
export async function getHomeRecommendations(
  userId?: string | null,
): Promise<HomeRecommendationsBundle> {
  if (!isDatabaseConfigured()) {
    const previewCandidates = buildPreviewCandidates();
    return {
      source: "preview",
      isPersonalized: false,
      sections: buildGuestSections(previewCandidates),
    };
  }

  try {
    const { candidates, relations } = await getCachedRecommendationPool();
    if (candidates.length === 0) {
      return { source: "database", isPersonalized: false, sections: [] };
    }

    if (userId) {
      const prefs = await loadUserPreferenceProfile(getDb(), userId);
      if (hasSufficientPreferences(prefs)) {
        const sections: RecommendationSectionData[] = [];
        const personalized = scorePersonalizedForUser(candidates, prefs, relations, {
          limit: 6,
        });
        if (personalized.length > 0) {
          sections.push({
            id: "recommended-for-you",
            title: "Recommended for You",
            description:
              "Deterministic matches computed strictly from your explicit preferences and saved bookmarks.",
            basis: "personalized_deterministic",
            isPersonalized: true,
            items: personalized,
          });
        }

        // "Because You Like This" anchored to the user's first saved bookmark present in pool
        const anchorItem = candidates.find((c) => prefs.bookmarkedItemIds.includes(c.id));
        if (anchorItem) {
          const similar = scoreSimilarItems(anchorItem, candidates, relations, {
            limit: 4,
          }).filter((s) => !prefs.bookmarkedItemIds.includes(s.item.id));
          if (similar.length > 0) {
            sections.push({
              id: "because-you-like",
              title: `Because You Saved ${anchorItem.title}`,
              description:
                "Related destinations sharing verified genres, categories, tags, or editorial links.",
              basis: "similarity_deterministic",
              isPersonalized: true,
              anchorTitle: anchorItem.title,
              items: similar,
            });
          }
        }

        const usedIds = new Set(personalized.map((p) => p.item.id));
        const exploreDiff = selectExploreDifferent(candidates, prefs, usedIds, { limit: 3 });
        if (exploreDiff.length > 0) {
          sections.push({
            id: "explore-different",
            title: "Explore Something Different",
            description: "Published entries outside your usual selected categories and types.",
            basis: "explore_different",
            isPersonalized: true,
            items: exploreDiff,
          });
        }

        const editorial = selectEditorialPicks(candidates, 4);
        if (editorial.length > 0) {
          sections.push({
            id: "editors-picks",
            title: "Editor's Picks",
            description: "Curated General-edition highlights from OtakuAtlas editors.",
            basis: "editorial_curated",
            isPersonalized: false,
            items: editorial,
          });
        }

        if (sections.length > 0) {
          return {
            source: "database",
            isPersonalized: sections.some((s) => s.isPersonalized),
            sections,
          };
        }
      }
    }

    return {
      source: "database",
      isPersonalized: false,
      sections: buildGuestSections(candidates),
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[recommendations:home] Failed:", safe.code, safe.message);
    return {
      source: "error",
      error: "Recommendations are temporarily unavailable.",
      isPersonalized: false,
      sections: [],
    };
  }
}

export async function getSimilarRecommendationsForItem(
  itemId: string,
  options: { crossMedium?: boolean; limit?: number } = {},
): Promise<{
  source: "database" | "preview" | "error";
  error?: string;
  anchorTitle?: string;
  items: ScoredRecommendation[];
}> {
  if (!isDatabaseConfigured()) {
    const pool = buildPreviewCandidates();
    const seed = pool.find((c) => c.id === itemId);
    if (!seed) return { source: "preview", items: [] };
    return {
      source: "preview",
      anchorTitle: seed.title,
      items: scoreSimilarItems(seed, pool, [], {
        crossMediumOnly: options.crossMedium,
        limit: options.limit ?? 6,
      }),
    };
  }

  try {
    const { candidates, relations } = await getCachedRecommendationPool();
    const seed = candidates.find((c) => c.id === itemId);
    if (!seed) return { source: "database", items: [] };
    return {
      source: "database",
      anchorTitle: seed.title,
      items: scoreSimilarItems(seed, candidates, relations, {
        crossMediumOnly: options.crossMedium,
        limit: options.limit ?? 6,
      }),
    };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[recommendations:similar] Failed:", safe.code, safe.message);
    return {
      source: "error",
      error: "Similar recommendations are temporarily unavailable.",
      items: [],
    };
  }
}
