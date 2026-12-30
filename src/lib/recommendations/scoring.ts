import type {
  ExplicitRelationEdge,
  RecommendationCandidate,
  RecommendationExplanation,
  RecommendationReasonBreakdown,
  ScoredRecommendation,
  UserPreferenceProfile,
} from "./types";

/**
 * Transparent, deterministic weights for OtakuAtlas recommendations.
 * Zero AI APIs, zero machine learning claims, zero fabricated metrics.
 */
export const RECOMMENDATION_WEIGHTS = {
  explicitRelation: 40,
  sharedGenre: 14,
  sharedGenreCap: 42,
  sharedCategory: 12,
  sharedCategoryCap: 36,
  sharedTag: 8,
  sharedTagCap: 24,
  platformCompat: 10,
  platformCompatCap: 20,
  preferredContentType: 15,
  bookmarkGenreAffinity: 10,
  bookmarkCategoryAffinity: 8,
  bookmarkTagAffinity: 5,
  bookmarkAffinityCap: 30,
  editorialFeatured: 18,
  freshnessMax: 12,
  freshnessWindowDays: 90,
  crossMediumBonus: 10,
} as const;

function zeroBreakdown(): RecommendationReasonBreakdown {
  return {
    editorialRelation: 0,
    genres: 0,
    categories: 0,
    tags: 0,
    platforms: 0,
    contentType: 0,
    bookmarks: 0,
    editorialFeatured: 0,
    freshness: 0,
    crossMedium: 0,
  };
}

function sumBreakdown(b: RecommendationReasonBreakdown): number {
  return (
    b.editorialRelation +
    b.genres +
    b.categories +
    b.tags +
    b.platforms +
    b.contentType +
    b.bookmarks +
    b.editorialFeatured +
    b.freshness +
    b.crossMedium
  );
}

function countOverlap(a: readonly string[], bSet: ReadonlySet<string>): number {
  let count = 0;
  for (const id of a) {
    if (bSet.has(id)) count++;
  }
  return count;
}

function computeFreshnessScore(
  item: RecommendationCandidate,
  nowMs: number,
): number {
  const ref = item.publishedAt ?? item.createdAt;
  if (!ref) return 0;
  const ageDays = (nowMs - ref.getTime()) / (1000 * 60 * 60 * 24);
  if (ageDays < 0 || ageDays > RECOMMENDATION_WEIGHTS.freshnessWindowDays) return 0;
  const ratio = 1 - ageDays / RECOMMENDATION_WEIGHTS.freshnessWindowDays;
  return Math.round(ratio * RECOMMENDATION_WEIGHTS.freshnessMax);
}

/**
 * Returns true ONLY when the user explicitly consented to personalization AND
 * has at least one explicit preference or saved bookmark.
 */
export function hasSufficientPreferences(
  prefs: UserPreferenceProfile | null | undefined,
): boolean {
  if (!prefs || !prefs.personalizationEnabled) return false;
  return (
    prefs.preferredContentTypes.length > 0 ||
    prefs.preferredCategoryIds.length > 0 ||
    prefs.preferredGenreIds.length > 0 ||
    prefs.preferredTagIds.length > 0 ||
    prefs.preferredPlatformIds.length > 0 ||
    prefs.bookmarkedItemIds.length > 0
  );
}

/**
 * Applies duplicate prevention, exclusion IDs, and category/content-type caps
 * to keep recommendation rows diverse instead of repeating one genre/type.
 */
export function applyDiversitySelection(
  scored: readonly ScoredRecommendation[],
  options: {
    limit: number;
    excludeIds?: ReadonlySet<string>;
    maxPerCategory?: number;
    maxPerContentType?: number;
  },
): ScoredRecommendation[] {
  const exclude = options.excludeIds ?? new Set<string>();
  const maxCat = options.maxPerCategory ?? 2;
  const maxType = options.maxPerContentType ?? Math.max(2, Math.ceil(options.limit * 0.6));

  const seenIds = new Set<string>();
  const catCounts = new Map<string, number>();
  const typeCounts = new Map<string, number>();
  const selected: ScoredRecommendation[] = [];
  const deferred: ScoredRecommendation[] = [];

  for (const entry of scored) {
    if (seenIds.has(entry.item.id) || exclude.has(entry.item.id)) continue;
    if (entry.item.status !== "PUBLISHED") continue;
    seenIds.add(entry.item.id);

    const primaryCat = entry.item.categoryIds[0] ?? entry.item.subcategory;
    const catCount = catCounts.get(primaryCat) ?? 0;
    const typeCount = typeCounts.get(entry.item.contentType) ?? 0;

    if (catCount < maxCat && typeCount < maxType) {
      selected.push(entry);
      catCounts.set(primaryCat, catCount + 1);
      typeCounts.set(entry.item.contentType, typeCount + 1);
      if (selected.length >= options.limit) return selected;
    } else {
      deferred.push(entry);
    }
  }

  // Backfill only if strict diversity caps left the row underfilled.
  for (const entry of deferred) {
    if (selected.length >= options.limit) break;
    selected.push(entry);
  }
  return selected;
}

/**
 * Computes item-to-item similar & cross-medium recommendations strictly from
 * explicit editorial relations and shared catalog metadata (never fabricated
 * adaptations/sequels).
 */
export function scoreSimilarItems(
  seed: RecommendationCandidate,
  candidates: readonly RecommendationCandidate[],
  relations: readonly ExplicitRelationEdge[],
  options: {
    limit?: number;
    crossMediumOnly?: boolean;
    now?: Date;
  } = {},
): ScoredRecommendation[] {
  const nowMs = (options.now ?? new Date()).getTime();
  const limit = options.limit ?? 6;
  const seedGenres = new Set(seed.genreIds);
  const seedCats = new Set(seed.categoryIds);
  const seedTags = new Set(seed.tagIds);
  const seedPlatforms = new Set(seed.platformIds);

  const relationMap = new Map<string, ExplicitRelationEdge>();
  for (const edge of relations) {
    if (edge.sourceItemId === seed.id) {
      relationMap.set(edge.targetItemId, edge);
    } else if (edge.targetItemId === seed.id) {
      relationMap.set(edge.sourceItemId, edge);
    }
  }

  const scored: ScoredRecommendation[] = [];

  for (const candidate of candidates) {
    if (candidate.id === seed.id) continue;
    if (candidate.status !== "PUBLISHED") continue;
    if (options.crossMediumOnly && candidate.contentType === seed.contentType) {
      continue;
    }

    const breakdown = zeroBreakdown();
    const explanations: RecommendationExplanation[] = [];

    const edge = relationMap.get(candidate.id);
    if (edge) {
      breakdown.editorialRelation = RECOMMENDATION_WEIGHTS.explicitRelation;
      explanations.push({
        kind: "editorial_relation",
        label: edge.note?.trim()
          ? edge.note.trim()
          : `Linked as related to ${seed.title}`,
      });
    }

    const genreMatches = countOverlap(candidate.genreIds, seedGenres);
    if (genreMatches > 0) {
      breakdown.genres = Math.min(
        RECOMMENDATION_WEIGHTS.sharedGenreCap,
        genreMatches * RECOMMENDATION_WEIGHTS.sharedGenre,
      );
      explanations.push({
        kind: "similar_genre",
        label: `Shares ${genreMatches} ${genreMatches === 1 ? "genre" : "genres"} with ${seed.title}`,
      });
    }

    const catMatches = countOverlap(candidate.categoryIds, seedCats);
    if (catMatches > 0) {
      breakdown.categories = Math.min(
        RECOMMENDATION_WEIGHTS.sharedCategoryCap,
        catMatches * RECOMMENDATION_WEIGHTS.sharedCategory,
      );
      explanations.push({
        kind: "similar_category",
        label: `In ${catMatches} matching ${catMatches === 1 ? "category" : "categories"}`,
      });
    }

    const tagMatches = countOverlap(candidate.tagIds, seedTags);
    if (tagMatches > 0) {
      breakdown.tags = Math.min(
        RECOMMENDATION_WEIGHTS.sharedTagCap,
        tagMatches * RECOMMENDATION_WEIGHTS.sharedTag,
      );
      explanations.push({
        kind: "similar_tag",
        label: `Shares ${tagMatches} ${tagMatches === 1 ? "tag" : "tags"} with ${seed.title}`,
      });
    }

    if (seed.contentType === "GAME" && candidate.contentType === "GAME") {
      const platMatches = countOverlap(candidate.platformIds, seedPlatforms);
      if (platMatches > 0) {
        breakdown.platforms = Math.min(
          RECOMMENDATION_WEIGHTS.platformCompatCap,
          platMatches * RECOMMENDATION_WEIGHTS.platformCompat,
        );
        explanations.push({
          kind: "preferred_platform",
          label: `Compatible across ${platMatches} shared ${platMatches === 1 ? "platform" : "platforms"}`,
        });
      }
    }

    const hasMetadataBridge =
      Boolean(edge) || genreMatches > 0 || catMatches > 0 || tagMatches > 0;
    if (!hasMetadataBridge) continue;

    if (candidate.contentType !== seed.contentType) {
      breakdown.crossMedium = RECOMMENDATION_WEIGHTS.crossMediumBonus;
      explanations.push({
        kind: "cross_medium",
        label: `Cross-medium ${candidate.realm} discovery sharing metadata with ${seed.title}`,
      });
    }

    if (candidate.isEditorialFeatured) {
      breakdown.editorialFeatured = Math.round(RECOMMENDATION_WEIGHTS.editorialFeatured * 0.5);
    }

    breakdown.freshness = Math.round(computeFreshnessScore(candidate, nowMs) * 0.5);

    const score = sumBreakdown(breakdown);
    scored.push({
      item: candidate,
      score,
      breakdown,
      explanations,
      primaryReason: explanations[0]?.label ?? `Related to ${seed.title}`,
    });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.item.title.localeCompare(b.item.title) ||
      a.item.id.localeCompare(b.item.id),
  );

  return applyDiversitySelection(scored, { limit });
}

/**
 * Generates transparent personalized recommendations for authenticated users
 * who have opted in and provided explicit preferences or saved bookmarks.
 */
export function scorePersonalizedForUser(
  candidates: readonly RecommendationCandidate[],
  prefs: UserPreferenceProfile,
  relations: readonly ExplicitRelationEdge[],
  options: { limit?: number; now?: Date } = {},
): ScoredRecommendation[] {
  if (!hasSufficientPreferences(prefs)) return [];

  const nowMs = (options.now ?? new Date()).getTime();
  const limit = options.limit ?? 6;

  const prefTypes = new Set(prefs.preferredContentTypes);
  const prefGenres = new Set(prefs.preferredGenreIds);
  const prefCats = new Set(prefs.preferredCategoryIds);
  const prefTags = new Set(prefs.preferredTagIds);
  const prefPlatforms = new Set(prefs.preferredPlatformIds);
  const bookmarkedIds = new Set(prefs.bookmarkedItemIds);

  // Derive affinity strictly from explicit saved bookmarks (no hidden inference).
  const bmGenres = new Map<string, string>();
  const bmCats = new Map<string, string>();
  const bmTags = new Set<string>();
  const relatedToBookmark = new Map<string, string>();

  for (const item of candidates) {
    if (!bookmarkedIds.has(item.id)) continue;
    item.genreIds.forEach((id, i) => bmGenres.set(id, item.genreNames[i] ?? "this genre"));
    item.categoryIds.forEach((id, i) => bmCats.set(id, item.categoryNames[i] ?? "this category"));
    item.tagIds.forEach((id) => bmTags.add(id));

    for (const edge of relations) {
      if (edge.sourceItemId === item.id) relatedToBookmark.set(edge.targetItemId, item.title);
      if (edge.targetItemId === item.id) relatedToBookmark.set(edge.sourceItemId, item.title);
    }
  }

  const scored: ScoredRecommendation[] = [];

  for (const candidate of candidates) {
    if (candidate.status !== "PUBLISHED") continue;
    if (bookmarkedIds.has(candidate.id)) continue;

    const breakdown = zeroBreakdown();
    const explanations: RecommendationExplanation[] = [];

    const relTitle = relatedToBookmark.get(candidate.id);
    if (relTitle) {
      breakdown.editorialRelation = RECOMMENDATION_WEIGHTS.explicitRelation;
      explanations.push({
        kind: "editorial_relation",
        label: `Related to "${relTitle}" in your bookmarks`,
      });
    }

    const prefGenreMatches = countOverlap(candidate.genreIds, prefGenres);
    if (prefGenreMatches > 0) {
      breakdown.genres = Math.min(
        RECOMMENDATION_WEIGHTS.sharedGenreCap,
        prefGenreMatches * RECOMMENDATION_WEIGHTS.sharedGenre,
      );
      explanations.push({
        kind: "preferred_genre",
        label: `Matches ${prefGenreMatches} of your preferred ${prefGenreMatches === 1 ? "genre" : "genres"}`,
      });
    }

    const prefCatMatches = countOverlap(candidate.categoryIds, prefCats);
    if (prefCatMatches > 0) {
      breakdown.categories = Math.min(
        RECOMMENDATION_WEIGHTS.sharedCategoryCap,
        prefCatMatches * RECOMMENDATION_WEIGHTS.sharedCategory,
      );
      explanations.push({
        kind: "preferred_category",
        label: `Matches ${prefCatMatches} of your selected ${prefCatMatches === 1 ? "category" : "categories"}`,
      });
    }

    const prefTagMatches = countOverlap(candidate.tagIds, prefTags);
    if (prefTagMatches > 0) {
      breakdown.tags = Math.min(
        RECOMMENDATION_WEIGHTS.sharedTagCap,
        prefTagMatches * RECOMMENDATION_WEIGHTS.sharedTag,
      );
      explanations.push({
        kind: "preferred_tag",
        label: `Matches ${prefTagMatches} of your selected ${prefTagMatches === 1 ? "tag" : "tags"}`,
      });
    }

    const prefPlatMatches = countOverlap(candidate.platformIds, prefPlatforms);
    if (prefPlatMatches > 0) {
      breakdown.platforms = Math.min(
        RECOMMENDATION_WEIGHTS.platformCompatCap,
        prefPlatMatches * RECOMMENDATION_WEIGHTS.platformCompat,
      );
      explanations.push({
        kind: "preferred_platform",
        label: `Available on your preferred ${prefPlatMatches === 1 ? "platform" : "platforms"}`,
      });
    }

    if (prefTypes.has(candidate.contentType)) {
      breakdown.contentType = RECOMMENDATION_WEIGHTS.preferredContentType;
      explanations.push({
        kind: "preferred_type",
        label: `Matches your preferred ${candidate.realm} medium`,
      });
    }

    // Bookmark affinity (only if not already fully covered by explicit genre/cat)
    let bmScore = 0;
    let bmLabel: string | null = null;
    for (const gid of candidate.genreIds) {
      const gName = bmGenres.get(gid);
      if (gName) {
        bmScore += RECOMMENDATION_WEIGHTS.bookmarkGenreAffinity;
        bmLabel ??= `Because you bookmarked another title in ${gName}`;
      }
    }
    for (const cid of candidate.categoryIds) {
      const cName = bmCats.get(cid);
      if (cName) {
        bmScore += RECOMMENDATION_WEIGHTS.bookmarkCategoryAffinity;
        bmLabel ??= `Because you bookmarked another title in ${cName}`;
      }
    }
    bmScore += countOverlap(candidate.tagIds, bmTags) * RECOMMENDATION_WEIGHTS.bookmarkTagAffinity;
    if (bmScore > 0) {
      breakdown.bookmarks = Math.min(
        RECOMMENDATION_WEIGHTS.bookmarkAffinityCap,
        bmScore,
      );
      if (bmLabel) {
        explanations.push({ kind: "bookmark_affinity", label: bmLabel });
      }
    }

    // Only keep items with at least one real personalization signal.
    const personalSignal =
      breakdown.editorialRelation +
      breakdown.genres +
      breakdown.categories +
      breakdown.tags +
      breakdown.platforms +
      breakdown.contentType +
      breakdown.bookmarks;

    if (personalSignal === 0) continue;

    if (candidate.isEditorialFeatured) {
      breakdown.editorialFeatured = Math.round(RECOMMENDATION_WEIGHTS.editorialFeatured * 0.6);
      explanations.push({
        kind: "editorial_featured",
        label: "Selected by the OtakuAtlas editorial team",
      });
    }

    const freshness = computeFreshnessScore(candidate, nowMs);
    if (freshness >= 6) {
      breakdown.freshness = freshness;
      explanations.push({
        kind: "recent_addition",
        label: "Recently added to the directory",
      });
    } else {
      breakdown.freshness = freshness;
    }

    const score = sumBreakdown(breakdown);
    scored.push({
      item: candidate,
      score,
      breakdown,
      explanations,
      primaryReason: explanations[0]?.label ?? "Matches your selected interests",
    });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.item.title.localeCompare(b.item.title) ||
      a.item.id.localeCompare(b.item.id),
  );

  return applyDiversitySelection(scored, {
    limit,
    excludeIds: bookmarkedIds,
    maxPerCategory: 2,
  });
}

/**
 * Surfaces published items *outside* the user's explicit preferred types/categories
 * (or diverse realms for guests) to prevent filter bubbles.
 */
export function selectExploreDifferent(
  candidates: readonly RecommendationCandidate[],
  prefs: UserPreferenceProfile | null,
  excludeIds: ReadonlySet<string>,
  options: { limit?: number; now?: Date } = {},
): ScoredRecommendation[] {
  const nowMs = (options.now ?? new Date()).getTime();
  const limit = options.limit ?? 3;
  const prefTypes = new Set(prefs?.preferredContentTypes ?? []);
  const prefCats = new Set(prefs?.preferredCategoryIds ?? []);
  const bmIds = new Set(prefs?.bookmarkedItemIds ?? []);

  const pool = candidates
    .filter((c) => {
      if (c.status !== "PUBLISHED") return false;
      if (excludeIds.has(c.id) || bmIds.has(c.id)) return false;
      if (prefTypes.size > 0 && prefTypes.has(c.contentType)) return false;
      if (prefCats.size > 0 && c.categoryIds.some((id) => prefCats.has(id))) {
        return false;
      }
      return true;
    })
    .map((item) => {
      const breakdown = zeroBreakdown();
      const explanations: RecommendationExplanation[] = [];

      if (item.isEditorialFeatured) {
        breakdown.editorialFeatured = RECOMMENDATION_WEIGHTS.editorialFeatured;
        explanations.push({
          kind: "editorial_featured",
          label: "Selected by the OtakuAtlas editorial team",
        });
      }
      breakdown.freshness = computeFreshnessScore(item, nowMs);
      if (breakdown.freshness >= 6) {
        explanations.push({
          kind: "recent_addition",
          label: "Recently added to the directory",
        });
      }
      explanations.push({
        kind: "explore_different",
        label:
          prefTypes.size > 0
            ? `Outside your usual ${item.realm === "games" ? "picks" : "medium"} — explore something new`
            : `Discover the ${item.realm} realm`,
      });

      return {
        item,
        score: sumBreakdown(breakdown),
        breakdown,
        explanations,
        primaryReason: explanations[0]?.label ?? `Explore ${item.realm}`,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.item.title.localeCompare(b.item.title) ||
        a.item.id.localeCompare(b.item.id),
    );

  return applyDiversitySelection(pool, { limit, maxPerCategory: 1, maxPerContentType: 1 });
}

/**
 * General non-personalized editorial picks for guests or sparse-preference users.
 */
export function selectEditorialPicks(
  candidates: readonly RecommendationCandidate[],
  limit = 6,
): ScoredRecommendation[] {
  const picks = candidates
    .filter((c) => c.status === "PUBLISHED" && (c.isEditorialFeatured || c.isEditorialSpotlight))
    .map((item) => {
      const breakdown = zeroBreakdown();
      breakdown.editorialFeatured = RECOMMENDATION_WEIGHTS.editorialFeatured;
      const explanations: RecommendationExplanation[] = [
        {
          kind: "editorial_featured",
          label: "Selected by the OtakuAtlas editorial team",
        },
      ];
      return {
        item,
        score: sumBreakdown(breakdown),
        breakdown,
        explanations,
        primaryReason: explanations[0]!.label,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.item.title.localeCompare(b.item.title) ||
        a.item.id.localeCompare(b.item.id),
    );

  return applyDiversitySelection(picks, { limit, maxPerCategory: 2 });
}

/**
 * Honest Most Bookmarked ranking using strictly real `COUNT(user_bookmarks)` > 0.
 * Returns [] when zero real bookmarks exist — never fabricates popularity!
 */
export function selectMostBookmarked(
  candidates: readonly RecommendationCandidate[],
  limit = 6,
): ScoredRecommendation[] {
  const ranked = candidates
    .filter((c) => c.status === "PUBLISHED" && c.bookmarkCount > 0)
    .sort(
      (a, b) =>
        b.bookmarkCount - a.bookmarkCount ||
        a.title.localeCompare(b.title) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, limit)
    .map((item) => ({
      item,
      score: item.bookmarkCount,
      breakdown: zeroBreakdown(),
      explanations: [
        {
          kind: "most_bookmarked" as const,
          label: `Saved by ${item.bookmarkCount} ${item.bookmarkCount === 1 ? "member" : "members"}`,
        },
      ],
      primaryReason: `Saved by ${item.bookmarkCount} ${item.bookmarkCount === 1 ? "member" : "members"}`,
    }));

  return ranked;
}

/**
 * Genuine Recently Added selection using real `publishedAt` / `createdAt`.
 */
export function selectRecentlyAdded(
  candidates: readonly RecommendationCandidate[],
  limit = 6,
): ScoredRecommendation[] {
  return candidates
    .filter((c) => c.status === "PUBLISHED" && Boolean(c.publishedAt ?? c.createdAt))
    .sort((a, b) => {
      const aTime = (a.publishedAt ?? a.createdAt)!.getTime();
      const bTime = (b.publishedAt ?? b.createdAt)!.getTime();
      return bTime - aTime || a.title.localeCompare(b.title);
    })
    .slice(0, limit)
    .map((item) => ({
      item,
      score: 1,
      breakdown: zeroBreakdown(),
      explanations: [{ kind: "recent_addition", label: "Recently added to the directory" }],
      primaryReason: "Recently added to the directory",
    }));
}
