import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { getTableConfig } from "drizzle-orm/pg-core";
import {
  catalogItemCategories,
  catalogItemGenres,
  catalogItemPlatforms,
  catalogItems,
  catalogItemTags,
  categories,
  collectionItems,
  collections,
  editorialPlacements,
  genres,
  platforms,
  tags,
} from "../../src/db/schema";
import {
  DatabaseUnavailableError,
  sanitizeDbError,
} from "../../src/db/errors";
import {
  buildCatalogFixtures,
  buildCategoryFixtures,
  buildCollectionFixtures,
  buildGenreFixtures,
  buildPlatformFixtures,
  buildTagFixtures,
  COLLECTION_MEMBERSHIP_FIXTURES,
  EDITORIAL_PLACEMENT_FIXTURES,
} from "../../src/db/seed/fixtures";
import { loadCanonicalRealEntriesForImport } from "../../src/db/seed/import-catalog";
import {
  catalogFilterSchema,
  catalogItemInputSchema,
  categoryInputSchema,
  collectionInputSchema,
  editorialPlacementInputSchema,
} from "../../src/db/validation";

describe("Database Schema Integrity", () => {
  it("defines expected core and junction PostgreSQL tables", () => {
    const names = [
      catalogItems,
      categories,
      catalogItemCategories,
      tags,
      genres,
      catalogItemTags,
      catalogItemGenres,
      platforms,
      catalogItemPlatforms,
      collections,
      collectionItems,
      editorialPlacements,
    ].map((t) => getTableConfig(t).name);

    assert.deepEqual(names, [
      "catalog_items",
      "categories",
      "catalog_item_categories",
      "tags",
      "genres",
      "catalog_item_tags",
      "catalog_item_genres",
      "platforms",
      "catalog_item_platforms",
      "collections",
      "collection_items",
      "editorial_placements",
    ]);
  });

  it("enforces composite primary keys on all many-to-many junction tables", () => {
    for (const table of [
      catalogItemCategories,
      catalogItemTags,
      catalogItemGenres,
      catalogItemPlatforms,
      collectionItems,
    ]) {
      const cfg = getTableConfig(table);
      assert.equal(cfg.primaryKeys.length, 1);
      assert.equal(cfg.primaryKeys[0]?.columns.length, 2);
    }
  });

  it("enforces unique slugs on core lookup and catalog tables", () => {
    for (const table of [catalogItems, categories, tags, genres, platforms, collections]) {
      const cfg = getTableConfig(table);
      const slugCol = cfg.columns.find((c) => c.name === "slug");
      assert.ok(slugCol, `${cfg.name} must have a slug column`);
      assert.equal(slugCol.isUnique, true, `${cfg.name}.slug must be unique`);
    }
  });
});

describe("Zod Boundary Validation", () => {
  it("accepts valid catalog item input and rejects unsafe URLs / bad slugs", () => {
    const valid = catalogItemInputSchema.safeParse({
      slug: "example-official-hub",
      title: "Example Official Hub",
      shortDescription: "Official discovery catalog entry for testing validation.",
      description: "Detailed safe description for an official General discovery platform.",
      contentType: "ANIME",
      subcategory: "Streaming",
      officialWebsiteUrl: "https://example.com",
    });
    assert.equal(valid.success, true);

    const badUrl = catalogItemInputSchema.safeParse({
      slug: "bad-url-entry",
      title: "Bad URL Entry",
      shortDescription: "Entry containing a disallowed javascript URI scheme.",
      description: "Should fail strict URL protocol validation cleanly.",
      contentType: "ANIME",
      subcategory: "Streaming",
      officialWebsiteUrl: "javascript:alert(1)",
    });
    assert.equal(badUrl.success, false);

    const credsUrl = catalogItemInputSchema.safeParse({
      slug: "creds-url-entry",
      title: "Credentials URL Entry",
      shortDescription: "Entry containing embedded credentials in URL.",
      description: "Should fail URL validation because userinfo is forbidden.",
      contentType: "GAME",
      subcategory: "PC Gaming",
      primaryExternalUrl: "https://user:pass@example.com",
    });
    assert.equal(credsUrl.success, false);

    const badSlug = catalogItemInputSchema.safeParse({
      slug: "Bad_Slug!",
      title: "Bad Slug Entry",
      shortDescription: "Slug contains invalid uppercase and punctuation.",
      description: "Should fail lowercase hyphenated slug regex check.",
      contentType: "MANGA",
      subcategory: "Manga",
    });
    assert.equal(badSlug.success, false);
  });

  it("validates pagination bounds and editorial single-target constraint", () => {
    const pageDefaults = catalogFilterSchema.parse({});
    assert.equal(pageDefaults.page, 1);
    assert.equal(pageDefaults.pageSize, 24);
    assert.equal(catalogFilterSchema.safeParse({ pageSize: 500 }).success, false);

    const bothTargets = editorialPlacementInputSchema.safeParse({
      sectionKey: "FEATURED_DISCOVERIES",
      catalogItemId: "00000000-0000-4000-8000-000000000001",
      collectionId: "00000000-0000-4000-8000-000000000002",
    });
    assert.equal(bothTargets.success, false);

    const neitherTarget = editorialPlacementInputSchema.safeParse({
      sectionKey: "FEATURED_DISCOVERIES",
    });
    assert.equal(neitherTarget.success, false);
  });
});

describe("Seed Fixture Honesty & Idempotency", () => {
  it("produces unique valid slugs with no fabricated URLs or dates", () => {
    const catFixtures = buildCategoryFixtures();
    const platFixtures = buildPlatformFixtures();
    const genreFixtures = buildGenreFixtures();
    const tagFixtures = buildTagFixtures();
    const itemFixtures = buildCatalogFixtures();
    const colFixtures = buildCollectionFixtures();

    const uniqueCheck = (slugs: string[], label: string) => {
      assert.equal(
        new Set(slugs).size,
        slugs.length,
        `Duplicate slugs found in ${label}`,
      );
    };

    uniqueCheck(catFixtures.map((c) => c.slug), "categories");
    uniqueCheck(platFixtures.map((p) => p.slug), "platforms");
    uniqueCheck(genreFixtures.map((g) => g.slug), "genres");
    uniqueCheck(tagFixtures.map((t) => t.slug), "tags");
    uniqueCheck(itemFixtures.map((i) => i.slug), "catalogItems");
    uniqueCheck(colFixtures.map((c) => c.slug), "collections");

    for (const c of catFixtures) {
      assert.equal(categoryInputSchema.safeParse(c).success, true);
    }
    for (const col of colFixtures) {
      assert.equal(collectionInputSchema.safeParse(col).success, true);
      assert.equal(col.isFixture, true);
    }
    for (const item of itemFixtures) {
      const res = catalogItemInputSchema.safeParse(item);
      assert.equal(res.success, true, `Invalid fixture item: ${item.slug}`);
      assert.equal(item.isFixture, true);
      assert.equal(item.verificationStatus, "ILLUSTRATIVE");
      assert.equal(item.officialWebsiteUrl, null);
      assert.equal(item.primaryExternalUrl, null);
      assert.equal(item.releaseDate, null);
      assert.equal(item.publicationDate, null);
    }

    // Referential integrity of fixture slugs
    const itemSlugs = new Set(itemFixtures.map((i) => i.slug));
    const colSlugs = new Set(colFixtures.map((c) => c.slug));
    const catSlugs = new Set(catFixtures.map((c) => c.slug));

    for (const item of itemFixtures) {
      for (const cs of item.categorySlugs) {
        assert.ok(catSlugs.has(cs), `Missing category fixture slug: ${cs}`);
      }
    }
    for (const membership of COLLECTION_MEMBERSHIP_FIXTURES) {
      assert.ok(colSlugs.has(membership.collectionSlug));
      for (const s of membership.catalogSlugs) {
        assert.ok(itemSlugs.has(s), `Missing catalog fixture slug: ${s}`);
      }
    }
    for (const placement of EDITORIAL_PLACEMENT_FIXTURES) {
      assert.ok(itemSlugs.has(placement.catalogSlug));
    }
  });
});

describe("Phase 13 & 14 Real Canonical Catalog Integrity", () => {
  it("loads only validated, deduplicated, SFW-cleared real entries ready for idempotent import", () => {
    const { taxonomy, entries, skippedUnpublished } =
      loadCanonicalRealEntriesForImport();

    assert.equal(taxonomy.length, 22);
    assert.ok(entries.length >= 1200, `Expected >= 1200 published real entries, got ${entries.length}`);
    assert.equal(skippedUnpublished, 0);

    const taxonomySlugs = new Set(taxonomy.map((c) => c.slug));
    const slugs = new Set<string>();
    const ids = new Set<string>();
    const names = new Set<string>();

    for (const entry of entries) {
      assert.equal(slugs.has(entry.slug), false, `Duplicate slug: ${entry.slug}`);
      assert.equal(ids.has(entry.id), false, `Duplicate id: ${entry.id}`);
      const normName = entry.name.toLowerCase().trim();
      assert.equal(names.has(normName), false, `Duplicate name: ${entry.name}`);
      slugs.add(entry.slug);
      ids.add(entry.id);
      names.add(normName);

      assert.equal(entry.publicationDecision, "PUBLISHED");
      assert.notEqual(entry.rightsStatus, "THIRD_PARTY_RIGHTS_UNVERIFIED");
      assert.notEqual(entry.operationalStatus, "UNCHECKED", `Unchecked published entry: ${entry.slug}`);
      assert.notEqual(entry.operationalStatus, "DEAD_OR_PARKED", `Dead published entry: ${entry.slug}`);
      assert.ok(
        entry.sfwStatus === "SFW_VERIFIED" ||
          entry.sfwStatus === "MIXED_WITH_DEFAULT_SFW_FILTER",
        `Unsafe SFW status on published entry: ${entry.slug}`,
      );
      assert.ok(
        entry.officialUrl.startsWith("https://"),
        `Non-HTTPS officialUrl on ${entry.slug}: ${entry.officialUrl}`,
      );
      assert.ok(entry.evidenceUrls.length > 0, `Missing evidenceUrls on ${entry.slug}`);
      assert.match(entry.lastVerifiedAt, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(taxonomySlugs.has(entry.primaryCategory));
      for (const cs of entry.categorySlugs) {
        assert.ok(taxonomySlugs.has(cs), `Unknown categorySlug ${cs} on ${entry.slug}`);
      }
    }

    // Ensure pending-review & user-requested unverified MTL sites are NOT published
    const publishedDomains = new Set(entries.map((e) => e.normalizedDomain));
    for (const held of [
      "wtr-lab.com",
      "wuxiabox.com",
      "fanmtl.com",
      "delitoon.com",
      "novelpia.com",
      "shiravune.com",
      "nekonyansoft.com",
      "nitroplus.co.jp",
      "itaku.ee",
      "meetnewbooks.com",
    ]) {
      assert.equal(
        publishedDomains.has(held),
        false,
        `Held review-queue domain must not be published: ${held}`,
      );
    }

    // Ensure Phase 14 rejected defunct/hijacked/booru/eroge domains are NOT published
    for (const blocked of [
      "yonderstory.com",
      "peanutoon.com",
      "nanowrimo.org",
      "alchemystars.com",
      "shepherd.com",
      "boiteajeux.net",
      "dajiaochong.com",
      "animebox.es",
      "yuzu-soft.com",
    ]) {
      assert.equal(
        publishedDomains.has(blocked),
        false,
        `Rejected domain must not be published: ${blocked}`,
      );
    }

    const pending = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), "data/catalog/review-queue/pending-review.json"),
        "utf8",
      ),
    ) as Array<{ normalizedDomain: string; publicationDecision: string }>;
    for (const item of pending) {
      assert.equal(item.publicationDecision, "PENDING_REVIEW");
      assert.equal(
        publishedDomains.has(item.normalizedDomain),
        false,
        `Pending item leaked into published entries: ${item.normalizedDomain}`,
      );
    }

    // Verify at least 14 of 22 categories genuinely reach >= 100 entries
    const countsByCategory = new Map<string, number>();
    for (const entry of entries) {
      for (const cs of new Set(entry.categorySlugs)) {
        countsByCategory.set(cs, (countsByCategory.get(cs) ?? 0) + 1);
      }
    }
    const at100 = [...countsByCategory.values()].filter((n) => n >= 100).length;
    assert.ok(at100 >= 14, `Expected >= 14 categories at >= 100 entries, got ${at100}`);
  });
});

describe("Safe Error Sanitization", () => {
  it("redacts connection strings and credentials from error messages", () => {
    const leaked = new Error(
      "connect failed: postgresql://admin:SuperSecretPass@db.internal:5432/prod?password=abc",
    );
    const sanitized = sanitizeDbError(leaked);
    assert.equal(sanitized.message.includes("SuperSecretPass"), false);
    assert.equal(sanitized.message.includes("password=abc"), false);
    assert.ok(sanitized.message.includes("[REDACTED]"));

    const unavailable = sanitizeDbError(new DatabaseUnavailableError());
    assert.equal(unavailable.isUnavailable, true);
    assert.equal(unavailable.code, "DB_UNAVAILABLE");
  });
});

describe("Live PostgreSQL Integration (Conditional)", () => {
  it(
    "skips cleanly when DATABASE_URL is not provisioned",
    { skip: !process.env.DATABASE_URL },
    async () => {
      const { createDbConnection } = await import("../../src/db/client");
      const { pool, db } = createDbConnection({
        connectionString: process.env.DATABASE_URL!,
        max: 1,
      });
      try {
        const res = await db.execute<{ ok: number }>(
          (await import("drizzle-orm")).sql`SELECT 1 AS ok`,
        );
        assert.ok(res.rows.length === 1);
      } finally {
        await pool.end();
      }
    },
  );
});
