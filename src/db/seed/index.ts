import { eq, inArray } from "drizzle-orm";
import { createDbConnection } from "../client";
import { sanitizeDbError } from "../errors";
import { createCatalogRepository } from "../repositories/catalog-repository";
import { createCategoryRepository } from "../repositories/category-repository";
import { createCollectionRepository } from "../repositories/collection-repository";
import {
  catalogItems,
  collectionItems,
  collections,
  editorialPlacements,
  genres,
  platforms,
  tags,
} from "../schema";
import {
  buildCatalogFixtures,
  buildCategoryFixtures,
  buildCollectionFixtures,
  buildGenreFixtures,
  buildPlatformFixtures,
  buildTagFixtures,
  COLLECTION_MEMBERSHIP_FIXTURES,
  EDITORIAL_PLACEMENT_FIXTURES,
} from "./fixtures";

/**
 * Idempotent development fixture seed script.
 *
 * Usage:
 *   npm run db:seed
 *
 * Safety guardrails:
 * - Refuses to execute when `DATABASE_URL` is missing.
 * - Refuses to execute when `NODE_ENV === "production"` unless
 *   `ALLOW_FIXTURE_SEED=true` is explicitly set.
 * - Never deletes existing unrelated records; uses upserts / `onConflictDoNothing`.
 */
async function runSeed() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_FIXTURE_SEED !== "true"
  ) {
    console.error(
      "[db:seed] Refusing to seed illustrative fixtures in production without ALLOW_FIXTURE_SEED=true.",
    );
    process.exit(1);
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.error(
      "[db:seed] DATABASE_URL is not configured. Copy .env.example to .env.local and point to a PostgreSQL instance.",
    );
    process.exit(1);
  }

  const { pool, db } = createDbConnection({
    connectionString: databaseUrl,
    max: 3,
  });

  try {
    const categoryRepo = createCategoryRepository(db);
    const catalogRepo = createCatalogRepository(db);
    const collectionRepo = createCollectionRepository(db);

    const platformFixtures = buildPlatformFixtures();
    const genreFixtures = buildGenreFixtures();
    const tagFixtures = buildTagFixtures();
    const categoryFixtures = buildCategoryFixtures();
    const catalogFixtures = buildCatalogFixtures();
    const collectionFixtures = buildCollectionFixtures();

    // 1. Seed lookup tables idempotently
    for (const p of platformFixtures) {
      await db
        .insert(platforms)
        .values(p)
        .onConflictDoUpdate({
          target: platforms.slug,
          set: {
            name: p.name,
            platformType: p.platformType,
            description: p.description,
            updatedAt: new Date(),
          },
        });
    }

    for (const g of genreFixtures) {
      await db
        .insert(genres)
        .values(g)
        .onConflictDoUpdate({
          target: genres.slug,
          set: { name: g.name, description: g.description },
        });
    }

    for (const t of tagFixtures) {
      await db
        .insert(tags)
        .values(t)
        .onConflictDoUpdate({
          target: tags.slug,
          set: { name: t.name, description: t.description },
        });
    }

    for (const c of categoryFixtures) {
      await categoryRepo.upsert(c);
    }

    // 2. Seed catalog items & M:N junctions
    for (const item of catalogFixtures) {
      await catalogRepo.upsertWithRelations(item);
    }

    // 3. Seed collections & membership junctions
    for (const col of collectionFixtures) {
      await collectionRepo.upsert(col);
    }

    for (const group of COLLECTION_MEMBERSHIP_FIXTURES) {
      const [colRow] = await db
        .select({ id: collections.id })
        .from(collections)
        .where(eq(collections.slug, group.collectionSlug))
        .limit(1);
      if (!colRow) continue;

      const itemRows = await db
        .select({ id: catalogItems.id, slug: catalogItems.slug })
        .from(catalogItems)
        .where(inArray(catalogItems.slug, [...group.catalogSlugs]));

      const slugToId = new Map(itemRows.map((r) => [r.slug, r.id]));
      for (const [idx, slug] of group.catalogSlugs.entries()) {
        const catalogItemId = slugToId.get(slug);
        if (!catalogItemId) continue;
        await db
          .insert(collectionItems)
          .values({
            collectionId: colRow.id,
            catalogItemId,
            displayOrder: idx,
          })
          .onConflictDoNothing();
      }
    }

    // 4. Seed editorial placements idempotently (skip if matching slot exists)
    for (const placement of EDITORIAL_PLACEMENT_FIXTURES) {
      const [itemRow] = await db
        .select({ id: catalogItems.id })
        .from(catalogItems)
        .where(eq(catalogItems.slug, placement.catalogSlug))
        .limit(1);
      if (!itemRow) continue;

      const existing = await db
        .select({ id: editorialPlacements.id })
        .from(editorialPlacements)
        .where(eq(editorialPlacements.catalogItemId, itemRow.id))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(editorialPlacements).values({
          sectionKey: placement.sectionKey,
          catalogItemId: itemRow.id,
          isEditorialCuration: true,
          displayOrder: placement.displayOrder,
          isActive: true,
        });
      }
    }

    console.log(
      `[db:seed] Seeded fixtures idempotently: ${categoryFixtures.length} categories, ${platformFixtures.length} platforms, ${genreFixtures.length} genres, ${tagFixtures.length} tags, ${catalogFixtures.length} catalog items, ${collectionFixtures.length} collections.`,
    );
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[db:seed] Failed:", safe.code, safe.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

void runSeed();
