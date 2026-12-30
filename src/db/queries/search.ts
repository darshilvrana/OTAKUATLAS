import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type { OtakuAtlasDb } from "../client";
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
  type ContentType,
} from "../schema";
import {
  buildSafePrefixTsQuery,
  CONTENT_TO_REALM,
  escapeLikePattern,
  normalizeSearchQuery,
} from "@/lib/search/params";
import type {
  SearchFacetOption,
  SearchFacets,
  SearchParamsState,
  SearchSuggestionCategory,
  SearchSuggestionItem,
} from "@/lib/search/types";
import type { CatalogItemSummary } from "./catalog";

const FTS_VECTOR_SQL = sql`to_tsvector('english',
  coalesce(${catalogItems.title}, '') || ' ' ||
  coalesce(${catalogItems.slug}, '') || ' ' ||
  coalesce(${catalogItems.subcategory}, '') || ' ' ||
  coalesce(${catalogItems.shortDescription}, '') || ' ' ||
  coalesce(${catalogItems.description}, '')
)`;

const WEIGHTED_VECTOR_SQL = sql`(
  setweight(to_tsvector('english', coalesce(${catalogItems.title}, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(${catalogItems.slug}, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(${catalogItems.subcategory}, '')), 'B') ||
  setweight(to_tsvector('english', coalesce(${catalogItems.shortDescription}, '')), 'B') ||
  setweight(to_tsvector('english', coalesce(${catalogItems.description}, '')), 'C')
)`;

const SUMMARY_COLUMNS = {
  id: catalogItems.id,
  slug: catalogItems.slug,
  title: catalogItems.title,
  shortDescription: catalogItems.shortDescription,
  description: catalogItems.description,
  contentType: catalogItems.contentType,
  subcategory: catalogItems.subcategory,
  pricingModel: catalogItems.pricingModel,
  registrationRequired: catalogItems.registrationRequired,
  playMode: catalogItems.playMode,
  verificationStatus: catalogItems.verificationStatus,
  monogram: catalogItems.monogram,
  accent: catalogItems.accent,
  supportedLanguages: catalogItems.supportedLanguages,
  features: catalogItems.features,
  limitations: catalogItems.limitations,
  coverImageUrl: catalogItems.coverImageUrl,
  officialWebsiteUrl: catalogItems.officialWebsiteUrl,
  primaryExternalUrl: catalogItems.primaryExternalUrl,
  isFixture: catalogItems.isFixture,
  lastCheckedAt: catalogItems.lastCheckedAt,
  publishedAt: catalogItems.publishedAt,
  createdAt: catalogItems.createdAt,
  updatedAt: catalogItems.updatedAt,
};

function mapPricingParam(raw: string): string {
  return raw.toUpperCase().replace(/-/g, "_");
}

function buildSearchConditions(params: SearchParamsState): SQL[] {
  // Public discovery strictly exposes PUBLISHED records only.
  const conditions: SQL[] = [eq(catalogItems.status, "PUBLISHED")];

  if (params.type) {
    conditions.push(eq(catalogItems.contentType, params.type));
  }

  if (params.category) {
    const slug = params.category.toLowerCase();
    conditions.push(
      exists(
        sql`SELECT 1 FROM ${catalogItemCategories}
            INNER JOIN ${categories} ON ${categories.id} = ${catalogItemCategories.categoryId}
            WHERE ${catalogItemCategories.catalogItemId} = ${catalogItems.id}
              AND ${categories.isActive} = true
              AND ${categories.slug} = ${slug}`,
      ),
    );
  }

  if (params.genre) {
    const slug = params.genre.toLowerCase();
    conditions.push(
      exists(
        sql`SELECT 1 FROM ${catalogItemGenres}
            INNER JOIN ${genres} ON ${genres.id} = ${catalogItemGenres.genreId}
            WHERE ${catalogItemGenres.catalogItemId} = ${catalogItems.id}
              AND ${genres.slug} = ${slug}`,
      ),
    );
  }

  if (params.tag) {
    const slug = params.tag.toLowerCase();
    conditions.push(
      exists(
        sql`SELECT 1 FROM ${catalogItemTags}
            INNER JOIN ${tags} ON ${tags.id} = ${catalogItemTags.tagId}
            WHERE ${catalogItemTags.catalogItemId} = ${catalogItems.id}
              AND ${tags.slug} = ${slug}`,
      ),
    );
  }

  if (params.platform) {
    const slug = params.platform.toLowerCase();
    conditions.push(
      exists(
        sql`SELECT 1 FROM ${catalogItemPlatforms}
            INNER JOIN ${platforms} ON ${platforms.id} = ${catalogItemPlatforms.platformId}
            WHERE ${catalogItemPlatforms.catalogItemId} = ${catalogItems.id}
              AND ${platforms.slug} = ${slug}`,
      ),
    );
  }

  if (params.pricing) {
    const enumVal = mapPricingParam(params.pricing);
    if (
      ["FREE", "PAID", "FREE_TO_PLAY", "FREEMIUM", "SUBSCRIPTION", "MIXED"].includes(
        enumVal,
      )
    ) {
      conditions.push(
        eq(
          catalogItems.pricingModel,
          enumVal as typeof catalogItems.$inferSelect.pricingModel,
        ),
      );
    }
  }

  if (params.registration) {
    const enumVal = mapPricingParam(params.registration);
    if (["NOT_REQUIRED", "OPTIONAL", "REQUIRED"].includes(enumVal)) {
      conditions.push(
        eq(
          catalogItems.registrationRequired,
          enumVal as typeof catalogItems.$inferSelect.registrationRequired,
        ),
      );
    }
  }

  if (params.playMode) {
    const enumVal = mapPricingParam(params.playMode);
    if (["SINGLE_PLAYER", "MULTIPLAYER", "BOTH"].includes(enumVal)) {
      conditions.push(
        eq(
          catalogItems.playMode,
          enumVal as NonNullable<typeof catalogItems.$inferSelect.playMode>,
        ),
      );
    }
  }

  if (params.dateFrom) {
    conditions.push(
      or(
        gte(catalogItems.releaseDate, params.dateFrom),
        gte(catalogItems.publicationDate, params.dateFrom),
      )!,
    );
  }

  if (params.dateTo) {
    conditions.push(
      or(
        lte(catalogItems.releaseDate, params.dateTo),
        lte(catalogItems.publicationDate, params.dateTo),
      )!,
    );
  }

  const normalized = normalizeSearchQuery(params.q);
  if (normalized) {
    const likePattern = `%${escapeLikePattern(normalized)}%`;
    const prefixTs = buildSafePrefixTsQuery(normalized);

    const matchBranches: SQL[] = [
      ilike(catalogItems.title, likePattern),
      ilike(catalogItems.slug, likePattern),
      ilike(catalogItems.subcategory, likePattern),
      ilike(catalogItems.shortDescription, likePattern),
      ilike(catalogItems.description, likePattern),
      // Alternative titles (`text[]`) case-insensitive matching
      sql`EXISTS (
        SELECT 1 FROM unnest(${catalogItems.alternativeTitles}) AS alt_title
        WHERE alt_title ILIKE ${likePattern}
      )`,
      // Matching taxonomy names (categories, genres, tags, platforms)
      exists(
        sql`SELECT 1 FROM ${catalogItemCategories}
            INNER JOIN ${categories} ON ${categories.id} = ${catalogItemCategories.categoryId}
            WHERE ${catalogItemCategories.catalogItemId} = ${catalogItems.id}
              AND ${categories.isActive} = true
              AND ${categories.name} ILIKE ${likePattern}`,
      ),
      exists(
        sql`SELECT 1 FROM ${catalogItemGenres}
            INNER JOIN ${genres} ON ${genres.id} = ${catalogItemGenres.genreId}
            WHERE ${catalogItemGenres.catalogItemId} = ${catalogItems.id}
              AND ${genres.name} ILIKE ${likePattern}`,
      ),
      exists(
        sql`SELECT 1 FROM ${catalogItemTags}
            INNER JOIN ${tags} ON ${tags.id} = ${catalogItemTags.tagId}
            WHERE ${catalogItemTags.catalogItemId} = ${catalogItems.id}
              AND ${tags.name} ILIKE ${likePattern}`,
      ),
      exists(
        sql`SELECT 1 FROM ${catalogItemPlatforms}
            INNER JOIN ${platforms} ON ${platforms.id} = ${catalogItemPlatforms.platformId}
            WHERE ${catalogItemPlatforms.catalogItemId} = ${catalogItems.id}
              AND ${platforms.name} ILIKE ${likePattern}`,
      ),
    ];

    if (prefixTs) {
      matchBranches.unshift(
        sql`${FTS_VECTOR_SQL} @@ to_tsquery('english', ${prefixTs})`,
      );
    }

    const searchOr = or(...matchBranches);
    if (searchOr) conditions.push(searchOr);
  }

  return conditions;
}

async function hydrateItems(
  db: OtakuAtlasDb,
  rows: Array<{
    id: string;
    slug: string;
    title: string;
    shortDescription: string;
    description: string;
    contentType: ContentType;
    subcategory: string;
    pricingModel: typeof catalogItems.$inferSelect.pricingModel;
    registrationRequired: typeof catalogItems.$inferSelect.registrationRequired;
    playMode: typeof catalogItems.$inferSelect.playMode;
    verificationStatus: typeof catalogItems.$inferSelect.verificationStatus;
    monogram: string;
    accent: string;
    supportedLanguages: string[];
    features: string[];
    limitations: string[];
    coverImageUrl: string | null;
    officialWebsiteUrl: string | null;
    primaryExternalUrl: string | null;
    isFixture: boolean;
    lastCheckedAt: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }>,
): Promise<CatalogItemSummary[]> {
  if (rows.length === 0) return [];
  const itemIds = rows.map((r) => r.id);

  // Fixed 4 batch queries (no N+1 per-item lookups)
  const [catRows, platRows, tagRows, genreRows] = await Promise.all([
    db
      .select({
        itemId: catalogItemCategories.catalogItemId,
        id: categories.id,
        slug: categories.slug,
        name: categories.name,
      })
      .from(catalogItemCategories)
      .innerJoin(categories, eq(catalogItemCategories.categoryId, categories.id))
      .where(inArray(catalogItemCategories.catalogItemId, itemIds))
      .orderBy(desc(catalogItemCategories.isPrimary), asc(categories.displayOrder)),
    db
      .select({
        itemId: catalogItemPlatforms.catalogItemId,
        id: platforms.id,
        slug: platforms.slug,
        name: platforms.name,
      })
      .from(catalogItemPlatforms)
      .innerJoin(platforms, eq(catalogItemPlatforms.platformId, platforms.id))
      .where(inArray(catalogItemPlatforms.catalogItemId, itemIds))
      .orderBy(asc(platforms.name)),
    db
      .select({
        itemId: catalogItemTags.catalogItemId,
        id: tags.id,
        slug: tags.slug,
        name: tags.name,
      })
      .from(catalogItemTags)
      .innerJoin(tags, eq(catalogItemTags.tagId, tags.id))
      .where(inArray(catalogItemTags.catalogItemId, itemIds))
      .orderBy(asc(tags.name)),
    db
      .select({
        itemId: catalogItemGenres.catalogItemId,
        id: genres.id,
        slug: genres.slug,
        name: genres.name,
      })
      .from(catalogItemGenres)
      .innerJoin(genres, eq(catalogItemGenres.genreId, genres.id))
      .where(inArray(catalogItemGenres.catalogItemId, itemIds))
      .orderBy(asc(genres.name)),
  ]);

  const bucket = (list: Array<{ itemId: string; id: string; slug: string; name: string }>) => {
    const map = new Map<string, Array<{ id: string; slug: string; name: string }>>();
    for (const entry of list) {
      const arr = map.get(entry.itemId) ?? [];
      arr.push({ id: entry.id, slug: entry.slug, name: entry.name });
      map.set(entry.itemId, arr);
    }
    return map;
  };

  const catMap = bucket(catRows);
  const platMap = bucket(platRows);
  const tagMap = bucket(tagRows);
  const genreMap = bucket(genreRows);

  return rows.map((row) => ({
    ...row,
    categories: catMap.get(row.id) ?? [],
    platforms: platMap.get(row.id) ?? [],
    tags: tagMap.get(row.id) ?? [],
    genres: genreMap.get(row.id) ?? [],
  }));
}

function toFacetList(
  rows: Array<{ value: string; label: string; total: number }>,
): SearchFacetOption[] {
  return rows
    .filter((r) => Number(r.total) > 0)
    .map((r) => ({ value: r.value, label: r.label, count: Number(r.total) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

async function computePublishedFacets(
  db: OtakuAtlasDb,
  scopedType?: ContentType,
): Promise<SearchFacets> {
  const baseCond = scopedType
    ? and(eq(catalogItems.status, "PUBLISHED"), eq(catalogItems.contentType, scopedType))
    : eq(catalogItems.status, "PUBLISHED");

  const [typeRows, catRows, genreRows, tagRows, platRows, priceRows, regRows, playRows] =
    await Promise.all([
      db
        .select({
          value: catalogItems.contentType,
          total: count(),
        })
        .from(catalogItems)
        .where(eq(catalogItems.status, "PUBLISHED"))
        .groupBy(catalogItems.contentType),
      db
        .select({
          value: categories.slug,
          label: categories.name,
          total: count(catalogItemCategories.catalogItemId),
        })
        .from(categories)
        .innerJoin(catalogItemCategories, eq(categories.id, catalogItemCategories.categoryId))
        .innerJoin(catalogItems, eq(catalogItems.id, catalogItemCategories.catalogItemId))
        .where(and(eq(categories.isActive, true), baseCond))
        .groupBy(categories.slug, categories.name),
      db
        .select({
          value: genres.slug,
          label: genres.name,
          total: count(catalogItemGenres.catalogItemId),
        })
        .from(genres)
        .innerJoin(catalogItemGenres, eq(genres.id, catalogItemGenres.genreId))
        .innerJoin(catalogItems, eq(catalogItems.id, catalogItemGenres.catalogItemId))
        .where(baseCond)
        .groupBy(genres.slug, genres.name),
      db
        .select({
          value: tags.slug,
          label: tags.name,
          total: count(catalogItemTags.catalogItemId),
        })
        .from(tags)
        .innerJoin(catalogItemTags, eq(tags.id, catalogItemTags.tagId))
        .innerJoin(catalogItems, eq(catalogItems.id, catalogItemTags.catalogItemId))
        .where(baseCond)
        .groupBy(tags.slug, tags.name),
      db
        .select({
          value: platforms.slug,
          label: platforms.name,
          total: count(catalogItemPlatforms.catalogItemId),
        })
        .from(platforms)
        .innerJoin(catalogItemPlatforms, eq(platforms.id, catalogItemPlatforms.platformId))
        .innerJoin(catalogItems, eq(catalogItems.id, catalogItemPlatforms.catalogItemId))
        .where(baseCond)
        .groupBy(platforms.slug, platforms.name),
      db
        .select({ value: catalogItems.pricingModel, total: count() })
        .from(catalogItems)
        .where(baseCond)
        .groupBy(catalogItems.pricingModel),
      db
        .select({ value: catalogItems.registrationRequired, total: count() })
        .from(catalogItems)
        .where(baseCond)
        .groupBy(catalogItems.registrationRequired),
      db
        .select({ value: catalogItems.playMode, total: count() })
        .from(catalogItems)
        .where(and(baseCond, sql`${catalogItems.playMode} IS NOT NULL`))
        .groupBy(catalogItems.playMode),
    ]);

  const humanize = (s: string) =>
    s
      .toLowerCase()
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  return {
    contentTypes: toFacetList(
      typeRows.map((r) => ({ value: r.value, label: humanize(r.value), total: r.total })),
    ),
    categories: toFacetList(catRows),
    genres: toFacetList(genreRows),
    tags: toFacetList(tagRows),
    platforms: toFacetList(platRows),
    pricingModels: toFacetList(
      priceRows.map((r) => ({
        value: r.value.toLowerCase(),
        label: humanize(r.value),
        total: r.total,
      })),
    ),
    registrationOptions: toFacetList(
      regRows.map((r) => ({
        value: r.value.toLowerCase(),
        label: humanize(r.value),
        total: r.total,
      })),
    ),
    playModes: toFacetList(
      playRows
        .filter((r): r is { value: NonNullable<typeof r.value>; total: number } => r.value !== null)
        .map((r) => ({
          value: r.value.toLowerCase(),
          label: humanize(r.value),
          total: r.total,
        })),
    ),
  };
}

/**
 * Full database-backed search across published catalog entries with weighted
 * FTS ranking, alternative title / taxonomy matching, combined AND filtering,
 * deterministic pagination, and zero N+1 hydration.
 */
export async function searchPublishedCatalog(
  db: OtakuAtlasDb,
  params: SearchParamsState,
) {
  const whereClause = and(...buildSearchConditions(params));
  const normalized = normalizeSearchQuery(params.q);
  const prefixTs = normalized ? buildSafePrefixTsQuery(normalized) : null;
  const offset = (params.page - 1) * params.pageSize;

  let orderBy: SQL[];
  if (params.sort === "alpha_desc") {
    orderBy = [desc(catalogItems.title), asc(catalogItems.id)];
  } else if (params.sort === "alpha_asc") {
    orderBy = [asc(catalogItems.title), asc(catalogItems.id)];
  } else if (params.sort === "created_desc") {
    orderBy = [desc(catalogItems.createdAt), asc(catalogItems.id)];
  } else if (params.sort === "updated_desc") {
    orderBy = [desc(catalogItems.updatedAt), asc(catalogItems.id)];
  } else if (params.sort === "date_desc") {
    orderBy = [
      sql`COALESCE(${catalogItems.releaseDate}, ${catalogItems.publicationDate}) DESC NULLS LAST`,
      asc(catalogItems.title),
      asc(catalogItems.id),
    ];
  } else if (normalized) {
    const exactLower = normalized.toLowerCase();
    const prefixLike = `${escapeLikePattern(normalized)}%`;
    const rankExpr = prefixTs
      ? sql`(
          CASE
            WHEN lower(${catalogItems.title}) = ${exactLower} THEN 100
            WHEN ${catalogItems.title} ILIKE ${prefixLike} THEN 40
            WHEN lower(${catalogItems.slug}) = ${exactLower} THEN 30
            ELSE 0
          END
          + ts_rank_cd(${WEIGHTED_VECTOR_SQL}, to_tsquery('english', ${prefixTs})) * 10
        ) DESC`
      : sql`(
          CASE
            WHEN lower(${catalogItems.title}) = ${exactLower} THEN 100
            WHEN ${catalogItems.title} ILIKE ${prefixLike} THEN 40
            ELSE 0
          END
        ) DESC`;

    orderBy = [rankExpr, asc(catalogItems.title), asc(catalogItems.id)];
  } else {
    orderBy = [asc(catalogItems.title), asc(catalogItems.id)];
  }

  const [countRows, facets] = await Promise.all([
    db.select({ total: count() }).from(catalogItems).where(whereClause),
    computePublishedFacets(db, params.type),
  ]);

  const total = Number(countRows[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const safePage = Math.min(params.page, totalPages);
  const safeOffset = (safePage - 1) * params.pageSize;
  void offset;

  const rows =
    total === 0
      ? []
      : await db
          .select(SUMMARY_COLUMNS)
          .from(catalogItems)
          .where(whereClause)
          .orderBy(...orderBy)
          .limit(params.pageSize)
          .offset(safeOffset);

  const items = await hydrateItems(db, rows);

  return {
    items,
    total,
    page: safePage,
    pageSize: params.pageSize,
    totalPages,
    facets,
  };
}

/**
 * Lightweight published-only autocomplete suggestions for global search overlay,
 * command menu, and /explore hero search bar.
 */
export async function suggestPublishedCatalog(
  db: OtakuAtlasDb,
  rawQuery: string,
  limit = 6,
): Promise<{
  items: SearchSuggestionItem[];
  categories: SearchSuggestionCategory[];
}> {
  const normalized = normalizeSearchQuery(rawQuery);
  const likePattern = normalized ? `%${escapeLikePattern(normalized)}%` : null;
  const prefixTs = normalized ? buildSafePrefixTsQuery(normalized) : null;

  const itemConditions: SQL[] = [eq(catalogItems.status, "PUBLISHED")];
  if (likePattern) {
    const branches: SQL[] = [
      ilike(catalogItems.title, likePattern),
      ilike(catalogItems.slug, likePattern),
      sql`EXISTS (
        SELECT 1 FROM unnest(${catalogItems.alternativeTitles}) AS alt_title
        WHERE alt_title ILIKE ${likePattern}
      )`,
    ];
    if (prefixTs) {
      branches.unshift(
        sql`${FTS_VECTOR_SQL} @@ to_tsquery('english', ${prefixTs})`,
      );
    }
    const searchOr = or(...branches);
    if (searchOr) itemConditions.push(searchOr);
  }

  const catConditions: SQL[] = [eq(categories.isActive, true)];
  if (likePattern) {
    const catOr = or(
      ilike(categories.name, likePattern),
      ilike(categories.description, likePattern),
    );
    if (catOr) catConditions.push(catOr);
  }

  const [itemRows, catRows] = await Promise.all([
    db
      .select({
        id: catalogItems.id,
        slug: catalogItems.slug,
        title: catalogItems.title,
        contentType: catalogItems.contentType,
        subcategory: catalogItems.subcategory,
      })
      .from(catalogItems)
      .where(and(...itemConditions))
      .orderBy(asc(catalogItems.title))
      .limit(limit),
    db
      .select({
        id: categories.id,
        slug: categories.slug,
        name: categories.name,
        href: categories.href,
      })
      .from(categories)
      .where(and(...catConditions))
      .orderBy(asc(categories.displayOrder), asc(categories.name))
      .limit(4),
  ]);

  return {
    items: itemRows.map((row) => {
      const realm = CONTENT_TO_REALM[row.contentType];
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle: row.subcategory,
        realm,
        href: `/item/${row.slug}`,
      };
    }),
    categories: catRows.map((cat) => ({
      id: cat.id,
      slug: cat.slug,
      title: cat.name,
      href: cat.href,
    })),
  };
}

/**
 * Genuine timestamped queries for `/new` (published items ordered strictly by
 * real `created_at` and `updated_at` timestamps — zero invented dates).
 */
export async function listRecentPublishedCatalog(db: OtakuAtlasDb, limit = 6) {
  const [addedRows, updatedRows] = await Promise.all([
    db
      .select(SUMMARY_COLUMNS)
      .from(catalogItems)
      .where(eq(catalogItems.status, "PUBLISHED"))
      .orderBy(desc(catalogItems.createdAt), asc(catalogItems.id))
      .limit(limit),
    db
      .select(SUMMARY_COLUMNS)
      .from(catalogItems)
      .where(eq(catalogItems.status, "PUBLISHED"))
      .orderBy(desc(catalogItems.updatedAt), asc(catalogItems.id))
      .limit(limit),
  ]);

  const [recentlyAdded, recentlyUpdated] = await Promise.all([
    hydrateItems(db, addedRows),
    hydrateItems(db, updatedRows),
  ]);

  return { recentlyAdded, recentlyUpdated };
}
