import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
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
import { catalogFilterSchema, type CatalogFilterInput } from "../validation";

export interface CatalogRelationChip {
  id: string;
  slug: string;
  name: string;
}

export interface CatalogItemSummary {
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
  categories: CatalogRelationChip[];
  platforms: CatalogRelationChip[];
  tags: CatalogRelationChip[];
  genres: CatalogRelationChip[];
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Batch-hydrates M:N relations for a list of catalog item rows in 4 fixed
 * queries instead of N+1 per-item lookups.
 */
async function hydrateRelations(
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

  const groupByItem = (list: Array<CatalogRelationChip & { itemId: string }>) => {
    const map = new Map<string, CatalogRelationChip[]>();
    for (const entry of list) {
      const bucket = map.get(entry.itemId) ?? [];
      bucket.push({ id: entry.id, slug: entry.slug, name: entry.name });
      map.set(entry.itemId, bucket);
    }
    return map;
  };

  const catMap = groupByItem(catRows);
  const platMap = groupByItem(platRows);
  const tagMap = groupByItem(tagRows);
  const genreMap = groupByItem(genreRows);

  return rows.map((row) => ({
    ...row,
    categories: catMap.get(row.id) ?? [],
    platforms: platMap.get(row.id) ?? [],
    tags: tagMap.get(row.id) ?? [],
    genres: genreMap.get(row.id) ?? [],
  }));
}

const CATALOG_SUMMARY_COLUMNS = {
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

function buildPublishedConditions(filters: CatalogFilterInput): SQL[] {
  const conditions: SQL[] = [eq(catalogItems.status, "PUBLISHED")];

  if (filters.contentType) {
    conditions.push(eq(catalogItems.contentType, filters.contentType));
  }
  if (filters.pricingModel) {
    conditions.push(eq(catalogItems.pricingModel, filters.pricingModel));
  }
  if (filters.registrationRequired) {
    conditions.push(
      eq(catalogItems.registrationRequired, filters.registrationRequired),
    );
  }
  if (filters.playMode) {
    conditions.push(eq(catalogItems.playMode, filters.playMode));
  }
  if (filters.query) {
    const pattern = `%${filters.query.replace(/[%_]/g, "\\$&")}%`;
    const searchExpr = or(
      ilike(catalogItems.title, pattern),
      ilike(catalogItems.shortDescription, pattern),
      ilike(catalogItems.subcategory, pattern),
    );
    if (searchExpr) conditions.push(searchExpr);
  }
  if (filters.categorySlug) {
    conditions.push(
      exists(
        sql`SELECT 1 FROM ${catalogItemCategories}
            INNER JOIN ${categories} ON ${categories.id} = ${catalogItemCategories.categoryId}
            WHERE ${catalogItemCategories.catalogItemId} = ${catalogItems.id}
              AND ${categories.slug} = ${filters.categorySlug}`,
      ),
    );
  }
  if (filters.platformSlug) {
    conditions.push(
      exists(
        sql`SELECT 1 FROM ${catalogItemPlatforms}
            INNER JOIN ${platforms} ON ${platforms.id} = ${catalogItemPlatforms.platformId}
            WHERE ${catalogItemPlatforms.catalogItemId} = ${catalogItems.id}
              AND ${platforms.slug} = ${filters.platformSlug}`,
      ),
    );
  }
  if (filters.genreSlug) {
    conditions.push(
      exists(
        sql`SELECT 1 FROM ${catalogItemGenres}
            INNER JOIN ${genres} ON ${genres.id} = ${catalogItemGenres.genreId}
            WHERE ${catalogItemGenres.catalogItemId} = ${catalogItems.id}
              AND ${genres.slug} = ${filters.genreSlug}`,
      ),
    );
  }
  if (filters.tagSlug) {
    conditions.push(
      exists(
        sql`SELECT 1 FROM ${catalogItemTags}
            INNER JOIN ${tags} ON ${tags.id} = ${catalogItemTags.tagId}
            WHERE ${catalogItemTags.catalogItemId} = ${catalogItems.id}
              AND ${tags.slug} = ${filters.tagSlug}`,
      ),
    );
  }

  return conditions;
}

export async function listPublishedCatalogItems(
  db: OtakuAtlasDb,
  rawFilters: Partial<CatalogFilterInput> = {},
): Promise<PaginatedResult<CatalogItemSummary>> {
  const filters = catalogFilterSchema.parse(rawFilters);
  const whereClause = and(...buildPublishedConditions(filters));
  const offset = (filters.page - 1) * filters.pageSize;

  const orderBy =
    filters.sort === "title_asc"
      ? [asc(catalogItems.title), asc(catalogItems.id)]
      : filters.sort === "title_desc"
        ? [desc(catalogItems.title), asc(catalogItems.id)]
        : filters.sort === "published_desc"
          ? [desc(catalogItems.publishedAt), asc(catalogItems.title)]
          : [asc(catalogItems.createdAt), asc(catalogItems.title)];

  const [countRows] = await Promise.all([
    db.select({ total: count() }).from(catalogItems).where(whereClause),
  ]);

  const total = Number(countRows[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / filters.pageSize));
  const safePage = Math.min(filters.page, totalPages);
  const safeOffset = (safePage - 1) * filters.pageSize;
  void offset;

  const rows =
    total === 0
      ? []
      : await db
          .select(CATALOG_SUMMARY_COLUMNS)
          .from(catalogItems)
          .where(whereClause)
          .orderBy(...orderBy)
          .limit(filters.pageSize)
          .offset(safeOffset);

  const items = await hydrateRelations(db, rows);

  return {
    items,
    total,
    page: safePage,
    pageSize: filters.pageSize,
    totalPages,
  };
}

export async function getPublishedCatalogItemBySlug(
  db: OtakuAtlasDb,
  slug: string,
): Promise<CatalogItemSummary | null> {
  const rows = await db
    .select(CATALOG_SUMMARY_COLUMNS)
    .from(catalogItems)
    .where(and(eq(catalogItems.slug, slug), eq(catalogItems.status, "PUBLISHED")))
    .limit(1);

  const hydrated = await hydrateRelations(db, rows);
  return hydrated[0] ?? null;
}

export async function listCatalogItemsByContentType(
  db: OtakuAtlasDb,
  contentType: ContentType,
  page = 1,
  pageSize = 24,
): Promise<PaginatedResult<CatalogItemSummary>> {
  return listPublishedCatalogItems(db, { contentType, page, pageSize });
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Fetches published catalog items matching a bounded set of UUIDs or slugs
 * (used by `/api/catalog/lookup` so bookmarks work across the full catalog
 * without being capped to a 100-row slice).
 */
export async function listPublishedCatalogItemsByIdsOrSlugs(
  db: OtakuAtlasDb,
  identifiers: readonly string[],
): Promise<CatalogItemSummary[]> {
  const unique = Array.from(new Set(identifiers.map((s) => s.trim()).filter(Boolean))).slice(0, 100);
  if (unique.length === 0) return [];

  const uuids = unique.filter((v) => UUID_REGEX.test(v));
  const slugs = unique.filter((v) => !UUID_REGEX.test(v));

  const matchBranches: SQL[] = [];
  if (uuids.length > 0) matchBranches.push(inArray(catalogItems.id, uuids));
  if (slugs.length > 0) matchBranches.push(inArray(catalogItems.slug, slugs));
  if (matchBranches.length === 0) return [];

  const matchExpr = matchBranches.length === 1 ? matchBranches[0]! : or(...matchBranches)!;
  const rows = await db
    .select(CATALOG_SUMMARY_COLUMNS)
    .from(catalogItems)
    .where(and(eq(catalogItems.status, "PUBLISHED"), matchExpr))
    .orderBy(asc(catalogItems.title), asc(catalogItems.id));

  return hydrateRelations(db, rows);
}
