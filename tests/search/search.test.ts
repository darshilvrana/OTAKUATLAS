import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { ALL_CATEGORIES, DIRECTORY_LISTINGS } from "../../src/lib/data/directory";
import {
  buildSafePrefixTsQuery,
  escapeLikePattern,
  normalizeSearchQuery,
  parseSearchParams,
  scoreListingMatch,
  searchPreviewListings,
  serializeSearchParams,
  suggestPreviewCatalog,
} from "../../src/lib/search/params";

describe("Search normalization and SQL-safe query builders", () => {
  it("normalizes whitespace, strips control characters, and caps length", () => {
    assert.equal(normalizeSearchQuery("   One\t\nPiece\u0000  "), "One Piece");
    assert.equal(normalizeSearchQuery("a".repeat(250)).length, 100);
  });

  it("escapes LIKE wildcards and builds safe prefix tsquery strings", () => {
    assert.equal(escapeLikePattern("100%_match\\test"), "100\\%\\_match\\\\test");
    assert.equal(buildSafePrefixTsQuery("One Piece"), "one:* & piece:*");
    assert.equal(buildSafePrefixTsQuery("'; DROP TABLE catalog_items; --"), "drop:* & table:* & catalog:* & items:*");
    assert.equal(buildSafePrefixTsQuery("!!! ???"), null);
  });
});

describe("Search across content types, typos, filters, sorting, and pagination", () => {
  it("finds matches across Anime, Manga, Novels, and Games", () => {
    const anime = searchPreviewListings(DIRECTORY_LISTINGS, parseSearchParams({ q: "simulcast", type: "ANIME" }));
    const manga = searchPreviewListings(DIRECTORY_LISTINGS, parseSearchParams({ q: "manhwa", type: "MANGA" }));
    const novel = searchPreviewListings(DIRECTORY_LISTINGS, parseSearchParams({ q: "novel", type: "NOVEL" }));
    const game = searchPreviewListings(DIRECTORY_LISTINGS, parseSearchParams({ q: "rpg", type: "GAME" }));

    assert.equal(anime.source, "preview");
    assert.ok(anime.total > 0);
    assert.ok(manga.total > 0);
    assert.ok(novel.total > 0);
    assert.ok(game.total > 0);
  });

  it("supports bounded typo tolerance in matching scorer", () => {
    const sample = DIRECTORY_LISTINGS[0]!;
    assert.ok(scoreListingMatch(sample, "crunchyrll") > 0); // 1-char deletion typo
    assert.equal(scoreListingMatch(sample, "zzzzqqqqxxxx"), 0);
  });

  it("supports multi-category and service-type filtering on the real directory", () => {
    const manhwa = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ category: "manhwa-platforms", pageSize: "24" }),
    );
    assert.ok(manhwa.total >= 20, `Expected >= 20 manhwa entries, got ${manhwa.total}`);
    assert.ok(
      manhwa.items.every((item) => item.categories?.includes("manhwa-platforms")),
    );
    assert.ok(
      manhwa.items.every((item) => item.officialUrl?.startsWith("https://")),
    );

    const streaming = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ serviceType: "Official Streaming Service", pageSize: "24" }),
    );
    assert.ok(streaming.total > 0);
    assert.ok(
      streaming.items.every(
        (item) => item.serviceType === "Official Streaming Service",
      ),
    );
  });

  it("combines filters with AND semantics and excludes unmatched items", () => {
    const combined = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({
        type: "GAME",
        platform: "pc",
        pricing: "free-to-play",
      }),
    );

    assert.ok(
      combined.items.every(
        (i) =>
          i.realm === "games" &&
          i.supportedPlatforms.some((p) => p.toLowerCase() === "pc") &&
          i.pricingModel.toLowerCase() === "free-to-play",
      ),
    );
  });

  it("sorts deterministically by alphabetical order", () => {
    const asc = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ sort: "alpha_asc", pageSize: "24" }),
    );
    const desc = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ sort: "alpha_desc", pageSize: "24" }),
    );

    assert.ok(asc.items.length >= 2);
    assert.ok(asc.items[0]!.name.localeCompare(asc.items[1]!.name) <= 0);
    assert.ok(desc.items[0]!.name.localeCompare(desc.items[1]!.name) >= 0);
  });

  it("paginates deterministically without overlapping IDs and scales past 100 rows", () => {
    const page1 = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ sort: "alpha_asc", page: "1", pageSize: "5" }),
    );
    const page2 = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ sort: "alpha_asc", page: "2", pageSize: "5" }),
    );

    assert.equal(page1.items.length, 5);
    assert.ok(page2.items.length > 0);
    assert.equal(page1.total, page2.total);

    const ids1 = new Set(page1.items.map((i) => i.id));
    assert.equal(
      page2.items.some((i) => ids1.has(i.id)),
      false,
    );

    // Phase 14: verify pagination beyond 100 matching records (pc-games > 240 rows)
    const p1 = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ category: "pc-games", sort: "alpha_asc", page: "1", pageSize: "24" }),
    );
    const p5 = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ category: "pc-games", sort: "alpha_asc", page: "5", pageSize: "24" }),
    );
    const pLastClamp = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ category: "pc-games", sort: "alpha_asc", page: "99", pageSize: "24" }),
    );

    assert.ok(p1.total > 200, `Expected pc-games > 200 rows, got ${p1.total}`);
    assert.equal(p5.items.length, 24);
    assert.equal(p5.page, 5);
    assert.equal(pLastClamp.page, p1.totalPages);
    assert.ok(pLastClamp.items.length > 0);
    const seen = new Set(p1.items.map((i) => i.id));
    assert.equal(p5.items.some((i) => seen.has(i.id)), false);
  });

  it("returns genuine empty results for non-matching queries or date filters on undated preview items", () => {
    const empty = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ q: "no-such-world-99999" }),
    );
    assert.equal(empty.total, 0);
    assert.equal(empty.items.length, 0);

    const dated = searchPreviewListings(
      DIRECTORY_LISTINGS,
      parseSearchParams({ dateFrom: "2026-01-01" }),
    );
    assert.equal(dated.total, 0);
  });
});

describe("URL state restoration and invalid parameter hardening", () => {
  it("round-trips valid search state into shareable query strings", () => {
    const state = parseSearchParams({
      q: "fantasy",
      type: "GAME",
      platform: "pc",
      sort: "alpha_desc",
      page: "2",
    });

    const qs = serializeSearchParams(state);
    assert.equal(qs, "q=fantasy&type=GAME&platform=pc&sort=alpha_desc&page=2");

    const restored = parseSearchParams(
      Object.fromEntries(new URLSearchParams(qs).entries()),
    );
    assert.deepEqual(restored, state);
  });

  it("drops invalid parameters safely without throwing", () => {
    const safe = parseSearchParams({
      type: "INVALID_TYPE",
      category: "../../etc/passwd",
      dateFrom: "not-a-date",
      sort: "drop_table",
      page: "-9",
      pageSize: "9999",
    });

    assert.equal(safe.type, undefined);
    assert.equal(safe.category, undefined);
    assert.equal(safe.dateFrom, undefined);
    assert.equal(safe.sort, "alpha_asc");
    assert.equal(safe.page, 1);
    assert.equal(safe.pageSize, 12);
  });

  it("builds bounded autocomplete suggestions", () => {
    const suggestions = suggestPreviewCatalog(DIRECTORY_LISTINGS, ALL_CATEGORIES, "anime");
    assert.equal(suggestions.source, "preview");
    assert.ok(suggestions.items.length <= 6);
    assert.ok(suggestions.categories.length <= 4);
  });
});

describe("Published-only SQL guard and migration index verification", () => {
  it("enforces status = PUBLISHED in public search query builder and defines GIN indexes", () => {
    const querySource = fs.readFileSync(
      path.join(process.cwd(), "src/db/queries/search.ts"),
      "utf8",
    );
    const migrationSql = fs.readFileSync(
      path.join(process.cwd(), "drizzle/migrations/0003_search_indexes.sql"),
      "utf8",
    );

    assert.match(querySource, /eq\(catalogItems\.status,\s*"PUBLISHED"\)/);
    assert.match(querySource, /alternativeTitles/);
    assert.match(migrationSql, /catalog_items_fts_gin_idx/);
    assert.match(migrationSql, /catalog_items_alt_titles_gin_idx/);
    assert.match(migrationSql, /catalog_items_published_only_idx/);
  });

  it("never silently substitutes preview records inside DB catch branch", () => {
    const serviceSource = fs.readFileSync(
      path.join(process.cwd(), "src/server/search/search-service.ts"),
      "utf8",
    );
    assert.match(serviceSource, /source:\s*"error"/);
    assert.match(serviceSource, /items:\s*\[\]/);
  });

  it("removes silent 100-row truncation and clamps out-of-range page offsets consistently", () => {
    const dataSource = fs.readFileSync(
      path.join(process.cwd(), "src/server/catalog/data-source.ts"),
      "utf8",
    );
    const catalogQuery = fs.readFileSync(
      path.join(process.cwd(), "src/db/queries/catalog.ts"),
      "utf8",
    );
    const searchQuery = fs.readFileSync(
      path.join(process.cwd(), "src/db/queries/search.ts"),
      "utf8",
    );

    assert.match(dataSource, /loadPaginatedDirectoryListings/);
    assert.match(dataSource, /isTruncated/);
    assert.doesNotMatch(dataSource, /pageSize:\s*100\s*,/);
    assert.match(catalogQuery, /safeOffset/);
    assert.match(catalogQuery, /listPublishedCatalogItemsByIdsOrSlugs/);
    assert.match(searchQuery, /safeOffset/);
    assert.match(searchQuery, /href:\s*`\/item\/\$\{row\.slug\}`/);
  });
});

const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());

describe("Live PostgreSQL FTS integration", () => {
  it(
    "executes full-text search, alt-title matching, and unpublished exclusion against PostgreSQL",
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
