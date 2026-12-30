import fs from "node:fs";
import path from "node:path";
import { inArray } from "drizzle-orm";
import { createDbConnection } from "../client";
import { sanitizeDbError } from "../errors";
import {
  catalogItemCategories,
  catalogItemGenres,
  catalogItemPlatforms,
  catalogItems,
  catalogItemTags,
  categories,
  genres,
  platforms,
  tags,
  type PlatformTypeDb,
  type PlayModeDb,
  type PricingModelDb,
  type RegistrationRequirementDb,
} from "../schema";
import { catalogEntrySchema, type CatalogSourceEntry } from "../../lib/catalog/schema";

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const PRICING_MAP: Record<CatalogSourceEntry["pricingModel"], PricingModelDb> = {
  Free: "FREE",
  Paid: "PAID",
  "Free-to-play": "FREE_TO_PLAY",
  Freemium: "FREEMIUM",
  Subscription: "SUBSCRIPTION",
  Mixed: "MIXED",
};

const REG_MAP: Record<
  CatalogSourceEntry["registrationRequired"],
  RegistrationRequirementDb
> = {
  "Not required": "NOT_REQUIRED",
  Optional: "OPTIONAL",
  Required: "REQUIRED",
};

const PLAY_MODE_MAP: Record<
  NonNullable<CatalogSourceEntry["playMode"]>,
  PlayModeDb
> = {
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

export interface ImportSummary {
  totalInSource: number;
  eligiblePublished: number;
  skippedUnpublished: number;
  upsertedItems: number;
  categoriesSynced: number;
  tagsSynced: number;
  genresSynced: number;
  platformsSynced: number;
}

/**
 * Pure validator & dry-run builder shared by tests and the CLI importer.
 * Ensures only validated, non-duplicate PUBLISHED General entries enter PostgreSQL.
 */
export function loadCanonicalRealEntriesForImport(rootDir = process.cwd()): {
  taxonomy: Array<{
    slug: string;
    title: string;
    description: string;
    group: string;
    href: string;
    accent: string;
    iconKey: string;
  }>;
  entries: CatalogSourceEntry[];
  skippedUnpublished: number;
} {
  const taxonomy = JSON.parse(
    fs.readFileSync(
      path.join(rootDir, "data/catalog/categories/taxonomy.json"),
      "utf8",
    ),
  ) as Array<{
    slug: string;
    title: string;
    description: string;
    group: string;
    href: string;
    accent: string;
    iconKey: string;
  }>;

  const rawEntries = JSON.parse(
    fs.readFileSync(
      path.join(rootDir, "data/catalog/sources/entries.json"),
      "utf8",
    ),
  ) as unknown[];

  const entries: CatalogSourceEntry[] = [];
  const seenSlugs = new Set<string>();
  let skippedUnpublished = 0;

  for (const raw of rawEntries) {
    const parsed = catalogEntrySchema.parse(raw);
    if (parsed.publicationDecision !== "PUBLISHED") {
      skippedUnpublished++;
      continue;
    }
    if (parsed.rightsStatus === "THIRD_PARTY_RIGHTS_UNVERIFIED") {
      throw new Error(
        `Refusing to import unverified-rights entry: ${parsed.slug}`,
      );
    }
    if (
      parsed.sfwStatus === "REJECTED_NSFW" ||
      parsed.sfwStatus === "NEEDS_SFW_REVIEW"
    ) {
      throw new Error(`Refusing to import non-SFW-cleared entry: ${parsed.slug}`);
    }
    if (seenSlugs.has(parsed.slug)) {
      throw new Error(`Duplicate canonical slug in entries.json: ${parsed.slug}`);
    }
    seenSlugs.add(parsed.slug);
    entries.push(parsed);
  }

  return { taxonomy, entries, skippedUnpublished };
}

/**
 * Deterministic, idempotent PostgreSQL importer for the real OtakuAtlas catalog.
 *
 * Usage:
 *   npm run db:import-catalog
 *
 * Safety guarantees:
 * - Refuses to run when `DATABASE_URL` is absent (never simulates persistence).
 * - Uses `onConflictDoUpdate` keyed by unique `slug` — never creates duplicates.
 * - Does NOT overwrite existing `status` (preserves admin moderation/archive actions).
 * - Does NOT touch user reviews, bookmarks, preferences, reports, or audit logs.
 */
async function runImport() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.error(
      "[db:import-catalog] DATABASE_URL is not configured. Neon PostgreSQL integration is postponed — exiting cleanly without modifying any database.",
    );
    process.exit(1);
  }

  const { taxonomy, entries, skippedUnpublished } =
    loadCanonicalRealEntriesForImport();

  const { pool, db } = createDbConnection({
    connectionString: databaseUrl,
    max: 4,
  });

  try {
    // 1. Upsert exact 22 taxonomy categories (do not rename/delete others)
    for (const [idx, cat] of taxonomy.entries()) {
      await db
        .insert(categories)
        .values({
          slug: cat.slug,
          name: cat.title,
          description: cat.description,
          icon: cat.iconKey,
          groupName: cat.group,
          accent: cat.accent,
          href: cat.href,
          displayOrder: idx,
          isActive: true,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: categories.slug,
          set: {
            description: cat.description,
            groupName: cat.group,
            href: cat.href,
            updatedAt: new Date(),
          },
        });
    }

    // 2. Sync lookup tables idempotently
    const platformSet = new Map<string, { name: string; type: PlatformTypeDb }>();
    const genreSet = new Map<string, string>();
    const tagSet = new Map<string, string>();

    for (const entry of entries) {
      for (const p of entry.supportedPlatforms) {
        platformSet.set(toSlug(p), {
          name: p,
          type: PLATFORM_TYPE_MAP[p] ?? "WEB",
        });
      }
      if (entry.genre) genreSet.set(toSlug(entry.genre), entry.genre);
      for (const t of [...entry.tags, ...entry.features]) {
        const s = toSlug(t);
        if (s.length >= 2) tagSet.set(s, t);
      }
    }

    for (const [slug, meta] of platformSet.entries()) {
      await db
        .insert(platforms)
        .values({
          slug,
          name: meta.name,
          platformType: meta.type,
          description: `Supported delivery platform: ${meta.name}.`,
        })
        .onConflictDoNothing({ target: platforms.slug });
    }
    for (const [slug, name] of genreSet.entries()) {
      await db
        .insert(genres)
        .values({
          slug,
          name,
          description: `Editorial genre classification: ${name}.`,
        })
        .onConflictDoNothing({ target: genres.slug });
    }
    for (const [slug, name] of tagSet.entries()) {
      await db
        .insert(tags)
        .values({
          slug,
          name,
          description: `Catalog discovery attribute: ${name}.`,
        })
        .onConflictDoNothing({ target: tags.slug });
    }

    // 3. Upsert canonical catalog items preserving existing admin status overrides
    let upsertedItems = 0;
    for (const entry of entries) {
      const checkedDate = new Date(`${entry.lastVerifiedAt}T00:00:00.000Z`);
      const coverImage =
        entry.realm === "anime"
          ? "/images/discovery-anime.svg"
          : entry.realm === "manga"
            ? "/images/discovery-manga.svg"
            : entry.realm === "novels"
              ? "/images/discovery-novels.svg"
              : entry.realm === "games"
                ? "/images/discovery-games.svg"
                : "/images/collections-constellation.svg";

      await db.transaction(async (tx) => {
        const [item] = await tx
          .insert(catalogItems)
          .values({
            slug: entry.slug,
            title: entry.name,
            alternativeTitles: entry.alternativeTitles,
            shortDescription: entry.shortDescription,
            description: entry.description,
            contentType: entry.contentType,
            status: "PUBLISHED",
            pricingModel: PRICING_MAP[entry.pricingModel],
            registrationRequired: REG_MAP[entry.registrationRequired],
            playMode: entry.playMode ? PLAY_MODE_MAP[entry.playMode] : null,
            verificationStatus:
              entry.operationalStatus === "LIVE_VERIFIED"
                ? "VERIFIED"
                : "NEEDS_REVIEW",
            monogram: entry.monogram,
            accent: entry.accent,
            subcategory: entry.subcategory,
            supportedLanguages: entry.supportedLanguages,
            features: entry.features,
            limitations: entry.limitations,
            coverImageUrl: coverImage,
            primaryExternalUrl: entry.officialUrl,
            officialWebsiteUrl: entry.officialUrl,
            isFixture: false,
            lastCheckedAt: checkedDate,
            publishedAt: new Date(),
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: catalogItems.slug,
            set: {
              // Deliberately preserve `status` so existing admin moderation decisions survive re-import!
              title: entry.name,
              alternativeTitles: entry.alternativeTitles,
              shortDescription: entry.shortDescription,
              description: entry.description,
              contentType: entry.contentType,
              pricingModel: PRICING_MAP[entry.pricingModel],
              registrationRequired: REG_MAP[entry.registrationRequired],
              playMode: entry.playMode ? PLAY_MODE_MAP[entry.playMode] : null,
              verificationStatus:
                entry.operationalStatus === "LIVE_VERIFIED"
                  ? "VERIFIED"
                  : "NEEDS_REVIEW",
              monogram: entry.monogram,
              accent: entry.accent,
              subcategory: entry.subcategory,
              supportedLanguages: entry.supportedLanguages,
              features: entry.features,
              limitations: entry.limitations,
              officialWebsiteUrl: entry.officialUrl,
              primaryExternalUrl: entry.officialUrl,
              isFixture: false,
              lastCheckedAt: checkedDate,
              updatedAt: new Date(),
            },
          })
          .returning({ id: catalogItems.id });

        if (!item) return;

        // Sync category M:N links additively without breaking unrelated relations
        const catRows = await tx
          .select({ id: categories.id, slug: categories.slug })
          .from(categories)
          .where(inArray(categories.slug, entry.categorySlugs));
        if (catRows.length > 0) {
          await tx
            .insert(catalogItemCategories)
            .values(
              catRows.map((c) => ({
                catalogItemId: item.id,
                categoryId: c.id,
                isPrimary: c.slug === entry.primaryCategory,
              })),
            )
            .onConflictDoNothing();
        }

        const platSlugs = entry.supportedPlatforms.map(toSlug);
        const platRows = await tx
          .select({ id: platforms.id })
          .from(platforms)
          .where(inArray(platforms.slug, platSlugs));
        if (platRows.length > 0) {
          await tx
            .insert(catalogItemPlatforms)
            .values(
              platRows.map((p) => ({
                catalogItemId: item.id,
                platformId: p.id,
              })),
            )
            .onConflictDoNothing();
        }

        const tagSlugs = Array.from(
          new Set([...entry.tags, ...entry.features].map(toSlug).filter((s) => s.length >= 2)),
        );
        if (tagSlugs.length > 0) {
          const tagRows = await tx
            .select({ id: tags.id })
            .from(tags)
            .where(inArray(tags.slug, tagSlugs));
          if (tagRows.length > 0) {
            await tx
              .insert(catalogItemTags)
              .values(tagRows.map((t) => ({ catalogItemId: item.id, tagId: t.id })))
              .onConflictDoNothing();
          }
        }

        if (entry.genre) {
          const genreRows = await tx
            .select({ id: genres.id })
            .from(genres)
            .where(inArray(genres.slug, [toSlug(entry.genre)]));
          if (genreRows.length > 0) {
            await tx
              .insert(catalogItemGenres)
              .values(
                genreRows.map((g) => ({
                  catalogItemId: item.id,
                  genreId: g.id,
                })),
              )
              .onConflictDoNothing();
          }
        }
      });

      upsertedItems++;
    }

    const summary: ImportSummary = {
      totalInSource: entries.length + skippedUnpublished,
      eligiblePublished: entries.length,
      skippedUnpublished,
      upsertedItems,
      categoriesSynced: taxonomy.length,
      tagsSynced: tagSet.size,
      genresSynced: genreSet.size,
      platformsSynced: platformSet.size,
    };

    console.log("[db:import-catalog] Completed idempotently:", JSON.stringify(summary));
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[db:import-catalog] Failed:", safe.code, safe.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

const isDirectExecution =
  typeof process !== "undefined" &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith(path.join("seed", "import-catalog.ts"));

if (isDirectExecution) {
  void runImport();
}
