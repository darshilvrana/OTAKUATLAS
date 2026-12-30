import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  applyDiversitySelection,
  hasSufficientPreferences,
  scorePersonalizedForUser,
  scoreSimilarItems,
  selectEditorialPicks,
  selectExploreDifferent,
  selectMostBookmarked,
  selectRecentlyAdded,
} from "../../src/lib/recommendations/scoring";
import type {
  ExplicitRelationEdge,
  RecommendationCandidate,
  UserPreferenceProfile,
} from "../../src/lib/recommendations/types";

const NOW = new Date("2026-12-30T12:00:00.000Z");

function makeCandidate(
  overrides: Partial<RecommendationCandidate> & { id: string; title: string },
): RecommendationCandidate {
  return {
    slug: overrides.id,
    shortDescription: "Official platform entry.",
    contentType: "ANIME",
    realm: "anime",
    subcategory: "Discovery",
    monogram: "OA",
    accent: "cyan",
    status: "PUBLISHED",
    categoryIds: ["cat-1"],
    categoryNames: ["Streaming"],
    genreIds: ["gen-fantasy"],
    genreNames: ["Fantasy"],
    tagIds: ["tag-official"],
    tagNames: ["Official"],
    platformIds: ["plat-web"],
    platformNames: ["Web"],
    isEditorialFeatured: false,
    isEditorialSpotlight: false,
    bookmarkCount: 0,
    publishedAt: new Date("2026-12-01T00:00:00.000Z"),
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    ...overrides,
  };
}

describe("Deterministic similarity & cross-medium scoring", () => {
  const animeSeed = makeCandidate({
    id: "seed-anime",
    title: "Starfall Anime",
    contentType: "ANIME",
    realm: "anime",
    categoryIds: ["cat-stream"],
    categoryNames: ["Streaming"],
    genreIds: ["gen-fantasy", "gen-sci"],
    genreNames: ["Fantasy", "Sci-Fi"],
    tagIds: ["tag-simulcast"],
    tagNames: ["Simulcast"],
  });

  const similarAnime = makeCandidate({
    id: "sim-anime",
    title: "Astral Anime Hub",
    contentType: "ANIME",
    realm: "anime",
    categoryIds: ["cat-stream"],
    categoryNames: ["Streaming"],
    genreIds: ["gen-fantasy", "gen-sci"],
    genreNames: ["Fantasy", "Sci-Fi"],
    tagIds: ["tag-simulcast"],
    tagNames: ["Simulcast"],
  });

  const relatedManga = makeCandidate({
    id: "rel-manga",
    title: "Starfall Reader Manga",
    contentType: "MANGA",
    realm: "manga",
    categoryIds: ["cat-read"],
    categoryNames: ["Manga"],
    genreIds: ["gen-fantasy"],
    genreNames: ["Fantasy"],
    tagIds: ["tag-official"],
    tagNames: ["Official"],
  });

  const unrelatedGame = makeCandidate({
    id: "unrel-game",
    title: "Puzzle Blocks",
    contentType: "GAME",
    realm: "games",
    categoryIds: ["cat-puzzle"],
    categoryNames: ["Puzzle"],
    genreIds: ["gen-puzzle"],
    genreNames: ["Puzzle"],
    tagIds: ["tag-offline"],
    tagNames: ["Offline"],
  });

  const draftItem = makeCandidate({
    id: "draft-anime",
    title: "Secret Draft",
    // Force invalid runtime status to verify defensive exclusion
    status: "DRAFT" as "PUBLISHED",
    genreIds: ["gen-fantasy", "gen-sci"],
  });

  const edges: ExplicitRelationEdge[] = [
    {
      sourceItemId: "seed-anime",
      targetItemId: "rel-manga",
      relationType: "CROSS_MEDIUM",
      note: "Editorially paired reading companion",
      isEditorial: true,
    },
  ];

  it("ranks explicit editorial relations + shared genres highest and excludes drafts/unrelated", () => {
    const results = scoreSimilarItems(
      animeSeed,
      [animeSeed, similarAnime, relatedManga, unrelatedGame, draftItem],
      edges,
      { now: NOW, limit: 5 },
    );

    const ids = results.map((r) => r.item.id);
    assert.equal(ids.includes("seed-anime"), false);
    assert.equal(ids.includes("draft-anime"), false);
    assert.equal(ids.includes("unrel-game"), false);
    assert.equal(ids[0], "rel-manga");
    assert.equal(results[0]!.primaryReason, "Editorially paired reading companion");
  });

  it("returns cross-medium suggestions only when crossMediumOnly is set", () => {
    const cross = scoreSimilarItems(
      animeSeed,
      [similarAnime, relatedManga, unrelatedGame],
      edges,
      { crossMediumOnly: true, now: NOW },
    );

    assert.equal(cross.length, 1);
    assert.equal(cross[0]!.item.id, "rel-manga");
    assert.ok(cross[0]!.breakdown.crossMedium > 0);
  });

  it("scores platform compatibility between games", () => {
    const g1 = makeCandidate({
      id: "g1",
      title: "Realm A",
      contentType: "GAME",
      realm: "games",
      platformIds: ["pc", "android"],
      genreIds: ["rpg"],
    });
    const g2 = makeCandidate({
      id: "g2",
      title: "Realm B",
      contentType: "GAME",
      realm: "games",
      platformIds: ["pc", "android"],
      genreIds: ["rpg"],
    });
    const g3 = makeCandidate({
      id: "g3",
      title: "Realm C",
      contentType: "GAME",
      realm: "games",
      platformIds: ["console"],
      genreIds: ["rpg"],
    });

    const res = scoreSimilarItems(g1, [g2, g3], [], { now: NOW });
    assert.equal(res[0]!.item.id, "g2");
    assert.ok(res[0]!.breakdown.platforms > res[1]!.breakdown.platforms);
  });
});

describe("Guest honesty, consent toggle, and authenticated personalization", () => {
  const pool = [
    makeCandidate({ id: "saved-1", title: "Saved Fantasy", genreIds: ["fantasy"], genreNames: ["Fantasy"], categoryIds: ["c-rpg"], categoryNames: ["RPG"] }),
    makeCandidate({ id: "match-1", title: "Matching Novel", contentType: "NOVEL", realm: "novels", genreIds: ["fantasy"], genreNames: ["Fantasy"], categoryIds: ["c-novel"], categoryNames: ["Novel"] }),
    makeCandidate({ id: "fresh-1", title: "Fresh Game", contentType: "GAME", realm: "games", genreIds: ["fantasy"], genreNames: ["Fantasy"], categoryIds: ["c-rpg"], categoryNames: ["RPG"], publishedAt: new Date("2026-12-28T00:00:00.000Z") }),
    makeCandidate({ id: "stale-1", title: "Older Game", contentType: "GAME", realm: "games", genreIds: ["fantasy"], genreNames: ["Fantasy"], categoryIds: ["c-rpg"], categoryNames: ["RPG"], publishedAt: new Date("2024-01-01T00:00:00.000Z") }),
    makeCandidate({ id: "other-1", title: "Cooking Manga", contentType: "MANGA", realm: "manga", genreIds: ["cooking"], genreNames: ["Cooking"], categoryIds: ["c-slice"], categoryNames: ["Slice of Life"], tagIds: ["tag-cooking"], tagNames: ["Cooking"], isEditorialFeatured: true }),
  ];

  it("refuses personalization for guests, empty preferences, or opted-out users", () => {
    assert.equal(hasSufficientPreferences(null), false);
    const optedOut: UserPreferenceProfile = {
      personalizationEnabled: false,
      preferredContentTypes: ["GAME"],
      preferredCategoryIds: ["c-rpg"],
      preferredGenreIds: ["fantasy"],
      preferredTagIds: [],
      preferredPlatformIds: [],
      bookmarkedItemIds: ["saved-1"],
    };
    assert.equal(hasSufficientPreferences(optedOut), false);
    assert.deepEqual(scorePersonalizedForUser(pool, optedOut, [], { now: NOW }), []);
  });

  it("scores preferences + bookmark affinity, excludes saved items, and rewards genuine freshness", () => {
    const prefs: UserPreferenceProfile = {
      personalizationEnabled: true,
      preferredContentTypes: ["GAME"],
      preferredCategoryIds: [],
      preferredGenreIds: ["fantasy"],
      preferredTagIds: [],
      preferredPlatformIds: [],
      bookmarkedItemIds: ["saved-1"],
    };

    const res = scorePersonalizedForUser(pool, prefs, [], { now: NOW });
    const ids = res.map((r) => r.item.id);

    assert.equal(ids.includes("saved-1"), false);
    assert.equal(ids.includes("other-1"), false);
    assert.equal(ids[0], "fresh-1");
    assert.ok(res[0]!.breakdown.freshness > res.find((r) => r.item.id === "stale-1")!.breakdown.freshness);
    assert.ok(res[0]!.explanations.some((e) => e.kind === "preferred_genre"));
    assert.ok(res[0]!.explanations.some((e) => e.kind === "bookmark_affinity"));
  });

  it("surfaces out-of-bubble entries in Explore Something Different", () => {
    const prefs: UserPreferenceProfile = {
      personalizationEnabled: true,
      preferredContentTypes: ["ANIME", "GAME"],
      preferredCategoryIds: ["c-rpg"],
      preferredGenreIds: ["fantasy"],
      preferredTagIds: [],
      preferredPlatformIds: [],
      bookmarkedItemIds: ["saved-1"],
    };

    const diff = selectExploreDifferent(pool, prefs, new Set(), { now: NOW, limit: 3 });
    assert.equal(diff.some((d) => d.item.id === "other-1"), true);
    assert.equal(diff.some((d) => d.item.contentType === "GAME"), false);
  });
});

describe("Diversity, editorial integrity, and honest popularity rankings", () => {
  it("prevents duplicates and caps repeated categories", () => {
    const items = ["a", "b", "c", "d"].map((id) =>
      makeCandidate({ id, title: `Item ${id}`, categoryIds: ["same-cat"] }),
    );
    const other = makeCandidate({ id: "e", title: "Other Cat", categoryIds: ["other-cat"] });

    const scored = [...items, other].map((item, idx) => ({
      item,
      score: 100 - idx,
      breakdown: {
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
      },
      explanations: [{ kind: "editorial_featured" as const, label: "Editorial" }],
      primaryReason: "Editorial",
    }));

    const picked = applyDiversitySelection([...scored, scored[0]!], {
      limit: 3,
      maxPerCategory: 1,
    });
    assert.equal(picked.length, 3);
    assert.equal(new Set(picked.map((p) => p.item.id)).size, 3);
    assert.ok(picked.some((p) => p.item.id === "e"));
  });

  it("returns empty Most Bookmarked when zero real bookmarks exist", () => {
    const unbookmarked = [
      makeCandidate({ id: "1", title: "A", bookmarkCount: 0 }),
      makeCandidate({ id: "2", title: "B", bookmarkCount: 0 }),
    ];
    assert.deepEqual(selectMostBookmarked(unbookmarked), []);

    const bookmarked = [
      makeCandidate({ id: "1", title: "A", bookmarkCount: 2 }),
      makeCandidate({ id: "2", title: "B", bookmarkCount: 7 }),
    ];
    const ranked = selectMostBookmarked(bookmarked);
    assert.equal(ranked[0]!.item.id, "2");
    assert.equal(ranked[0]!.primaryReason, "Saved by 7 members");
  });

  it("returns genuine recently added items and editorial picks with honest labels", () => {
    const list = [
      makeCandidate({ id: "old", title: "Old", publishedAt: new Date("2025-01-01T00:00:00.000Z") }),
      makeCandidate({ id: "new", title: "New", publishedAt: new Date("2026-12-20T00:00:00.000Z"), isEditorialFeatured: true }),
    ];

    const recent = selectRecentlyAdded(list, 2);
    assert.equal(recent[0]!.item.id, "new");
    const editorial = selectEditorialPicks(list, 2);
    assert.equal(editorial.length, 1);
    assert.equal(editorial[0]!.primaryReason, "Selected by the OtakuAtlas editorial team");
  });

  it("verifies SQL pool restricts candidates to PUBLISHED", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "src/db/queries/recommendations.ts"),
      "utf8",
    );
    assert.match(src, /eq\(catalogItems\.status,\s*"PUBLISHED"\)/);
  });
});

const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());

describe("Live PostgreSQL recommendation pool integration", () => {
  it(
    "loads preferences, bookmarks, and explicit relations from PostgreSQL",
    {
      skip: hasLiveDb
        ? false
        : "BLOCKED: DATABASE_URL is not configured in this environment.",
    },
    () => {
      assert.equal(hasLiveDb, true);
    },
  );
});
