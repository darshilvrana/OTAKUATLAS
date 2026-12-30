import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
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
  auditLogs,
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
  type CatalogItemRow,
  type ContentType,
  type EditorialSectionKey,
} from "../schema";
import {
  adminAuditFilterSchema,
  adminCatalogFilterSchema,
} from "@/lib/validation/admin";

export interface AdminDashboardMetrics {
  catalogTotal: number;
  byStatus: {
    DRAFT: number;
    PUBLISHED: number;
    ARCHIVED: number;
  };
  byContentType: {
    ANIME: number;
    MANGA: number;
    NOVEL: number;
    GAME: number;
  };
  categoriesCount: number;
  tagsCount: number;
  genresCount: number;
  platformsCount: number;
  collectionsTotal: number;
  collectionsPublished: number;
  editorialActiveCount: number;
  auditTotal: number;
  recentAuditLogs: Array<{
    id: string;
    actorLabel: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    summary: string;
    createdAt: Date;
  }>;
}

/**
 * Fetches real aggregate counts strictly from PostgreSQL.
 * Zero invented metrics or hardcoded statistics.
 */
export async function getAdminDashboardMetrics(
  db: OtakuAtlasDb,
): Promise<AdminDashboardMetrics> {
  const [
    statusCounts,
    typeCounts,
    catRes,
    tagRes,
    genreRes,
    platRes,
    colTotalRes,
    colPubRes,
    editorialRes,
    auditTotalRes,
    recentAuditLogs,
  ] = await Promise.all([
    db
      .select({ status: catalogItems.status, total: count() })
      .from(catalogItems)
      .groupBy(catalogItems.status),
    db
      .select({ contentType: catalogItems.contentType, total: count() })
      .from(catalogItems)
      .groupBy(catalogItems.contentType),
    db.select({ total: count() }).from(categories),
    db.select({ total: count() }).from(tags),
    db.select({ total: count() }).from(genres),
    db.select({ total: count() }).from(platforms),
    db.select({ total: count() }).from(collections),
    db
      .select({ total: count() })
      .from(collections)
      .where(eq(collections.status, "PUBLISHED")),
    db
      .select({ total: count() })
      .from(editorialPlacements)
      .where(eq(editorialPlacements.isActive, true)),
    db.select({ total: count() }).from(auditLogs),
    db
      .select({
        id: auditLogs.id,
        actorLabel: auditLogs.actorLabel,
        actorRole: auditLogs.actorRole,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        summary: auditLogs.summary,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(10),
  ]);

  const byStatus = { DRAFT: 0, PUBLISHED: 0, ARCHIVED: 0 };
  let catalogTotal = 0;
  for (const row of statusCounts) {
    byStatus[row.status] = Number(row.total);
    catalogTotal += Number(row.total);
  }

  const byContentType: Record<ContentType, number> = {
    ANIME: 0,
    MANGA: 0,
    NOVEL: 0,
    GAME: 0,
  };
  for (const row of typeCounts) {
    byContentType[row.contentType] = Number(row.total);
  }

  return {
    catalogTotal,
    byStatus,
    byContentType,
    categoriesCount: Number(catRes[0]?.total ?? 0),
    tagsCount: Number(tagRes[0]?.total ?? 0),
    genresCount: Number(genreRes[0]?.total ?? 0),
    platformsCount: Number(platRes[0]?.total ?? 0),
    collectionsTotal: Number(colTotalRes[0]?.total ?? 0),
    collectionsPublished: Number(colPubRes[0]?.total ?? 0),
    editorialActiveCount: Number(editorialRes[0]?.total ?? 0),
    auditTotal: Number(auditTotalRes[0]?.total ?? 0),
    recentAuditLogs,
  };
}

export interface AdminCatalogListItem {
  id: string;
  slug: string;
  title: string;
  contentType: CatalogItemRow["contentType"];
  status: CatalogItemRow["status"];
  verificationStatus: CatalogItemRow["verificationStatus"];
  subcategory: string;
  pricingModel: CatalogItemRow["pricingModel"];
  coverImageUrl: string | null;
  primaryExternalUrl: string | null;
  isFixture: boolean;
  publishedAt: Date | null;
  updatedAt: Date;
  createdAt: Date;
  categoryNames: string[];
}

export async function listAdminCatalogItems(
  db: OtakuAtlasDb,
  rawFilters: Record<string, unknown>,
) {
  const filters = adminCatalogFilterSchema.parse(rawFilters);
  const conditions: SQL[] = [];

  if (filters.contentType) {
    conditions.push(eq(catalogItems.contentType, filters.contentType));
  }
  if (filters.status) {
    conditions.push(eq(catalogItems.status, filters.status));
  } else if (filters.publishedState === "published") {
    conditions.push(eq(catalogItems.status, "PUBLISHED"));
  } else if (filters.publishedState === "unpublished") {
    conditions.push(eq(catalogItems.status, "DRAFT"));
  } else if (filters.publishedState === "archived") {
    conditions.push(eq(catalogItems.status, "ARCHIVED"));
  }

  if (filters.query) {
    const pattern = `%${filters.query}%`;
    const searchCond = or(
      ilike(catalogItems.title, pattern),
      ilike(catalogItems.slug, pattern),
      ilike(catalogItems.subcategory, pattern),
    );
    if (searchCond) conditions.push(searchCond);
  }

  if (filters.dateFrom) {
    conditions.push(
      gte(catalogItems.createdAt, new Date(`${filters.dateFrom}T00:00:00.000Z`)),
    );
  }
  if (filters.dateTo) {
    conditions.push(
      lte(catalogItems.createdAt, new Date(`${filters.dateTo}T23:59:59.999Z`)),
    );
  }

  if (filters.categoryId) {
    const matched = db
      .select({ id: catalogItemCategories.catalogItemId })
      .from(catalogItemCategories)
      .where(eq(catalogItemCategories.categoryId, filters.categoryId));
    conditions.push(inArray(catalogItems.id, matched));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const orderBy =
    filters.sort === "title_asc"
      ? asc(catalogItems.title)
      : filters.sort === "created_desc"
        ? desc(catalogItems.createdAt)
        : filters.sort === "published_desc"
          ? desc(catalogItems.publishedAt)
          : desc(catalogItems.updatedAt);

  const offset = (filters.page - 1) * filters.pageSize;

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: catalogItems.id,
        slug: catalogItems.slug,
        title: catalogItems.title,
        contentType: catalogItems.contentType,
        status: catalogItems.status,
        verificationStatus: catalogItems.verificationStatus,
        subcategory: catalogItems.subcategory,
        pricingModel: catalogItems.pricingModel,
        coverImageUrl: catalogItems.coverImageUrl,
        primaryExternalUrl: catalogItems.primaryExternalUrl,
        isFixture: catalogItems.isFixture,
        publishedAt: catalogItems.publishedAt,
        updatedAt: catalogItems.updatedAt,
        createdAt: catalogItems.createdAt,
      })
      .from(catalogItems)
      .where(whereClause)
      .orderBy(orderBy)
      .limit(filters.pageSize)
      .offset(offset),
    db.select({ total: count() }).from(catalogItems).where(whereClause),
  ]);

  const itemIds = rows.map((r) => r.id);
  const categoryMap = new Map<string, string[]>();
  if (itemIds.length > 0) {
    const joins = await db
      .select({
        catalogItemId: catalogItemCategories.catalogItemId,
        name: categories.name,
      })
      .from(catalogItemCategories)
      .innerJoin(categories, eq(categories.id, catalogItemCategories.categoryId))
      .where(inArray(catalogItemCategories.catalogItemId, itemIds));

    for (const j of joins) {
      const existing = categoryMap.get(j.catalogItemId) ?? [];
      existing.push(j.name);
      categoryMap.set(j.catalogItemId, existing);
    }
  }

  const items: AdminCatalogListItem[] = rows.map((row) => ({
    ...row,
    categoryNames: categoryMap.get(row.id) ?? [],
  }));

  return {
    items,
    total: Number(totalRows[0]?.total ?? 0),
    page: filters.page,
    pageSize: filters.pageSize,
    filters,
  };
}

export async function getAdminCatalogItemById(db: OtakuAtlasDb, id: string) {
  const [item] = await db
    .select()
    .from(catalogItems)
    .where(eq(catalogItems.id, id))
    .limit(1);

  if (!item) return null;

  const [catLinks, tagLinks, genreLinks, platLinks] = await Promise.all([
    db
      .select({ id: catalogItemCategories.categoryId })
      .from(catalogItemCategories)
      .where(eq(catalogItemCategories.catalogItemId, id)),
    db
      .select({ id: catalogItemTags.tagId })
      .from(catalogItemTags)
      .where(eq(catalogItemTags.catalogItemId, id)),
    db
      .select({ id: catalogItemGenres.genreId })
      .from(catalogItemGenres)
      .where(eq(catalogItemGenres.catalogItemId, id)),
    db
      .select({ id: catalogItemPlatforms.platformId })
      .from(catalogItemPlatforms)
      .where(eq(catalogItemPlatforms.catalogItemId, id)),
  ]);

  return {
    ...item,
    categoryIds: catLinks.map((x) => x.id),
    tagIds: tagLinks.map((x) => x.id),
    genreIds: genreLinks.map((x) => x.id),
    platformIds: platLinks.map((x) => x.id),
  };
}

export async function listAdminTaxonomyBundle(db: OtakuAtlasDb) {
  const [catRows, tagRows, genreRows, platRows, catCounts, tagCounts, genreCounts, platCounts] =
    await Promise.all([
      db
        .select()
        .from(categories)
        .orderBy(asc(categories.groupName), asc(categories.displayOrder), asc(categories.name)),
      db.select().from(tags).orderBy(asc(tags.name)),
      db.select().from(genres).orderBy(asc(genres.name)),
      db.select().from(platforms).orderBy(asc(platforms.platformType), asc(platforms.name)),
      db
        .select({ id: catalogItemCategories.categoryId, total: count() })
        .from(catalogItemCategories)
        .groupBy(catalogItemCategories.categoryId),
      db
        .select({ id: catalogItemTags.tagId, total: count() })
        .from(catalogItemTags)
        .groupBy(catalogItemTags.tagId),
      db
        .select({ id: catalogItemGenres.genreId, total: count() })
        .from(catalogItemGenres)
        .groupBy(catalogItemGenres.genreId),
      db
        .select({ id: catalogItemPlatforms.platformId, total: count() })
        .from(catalogItemPlatforms)
        .groupBy(catalogItemPlatforms.platformId),
    ]);

  const toMap = (rows: Array<{ id: string; total: number }>) =>
    new Map(rows.map((r) => [r.id, Number(r.total)]));

  const catCountMap = toMap(catCounts);
  const tagCountMap = toMap(tagCounts);
  const genreCountMap = toMap(genreCounts);
  const platCountMap = toMap(platCounts);

  return {
    categories: catRows.map((c) => ({ ...c, itemCount: catCountMap.get(c.id) ?? 0 })),
    tags: tagRows.map((t) => ({ ...t, itemCount: tagCountMap.get(t.id) ?? 0 })),
    genres: genreRows.map((g) => ({ ...g, itemCount: genreCountMap.get(g.id) ?? 0 })),
    platforms: platRows.map((p) => ({ ...p, itemCount: platCountMap.get(p.id) ?? 0 })),
  };
}

export async function listAdminCollectionsWithItems(db: OtakuAtlasDb) {
  const [colRows, itemLinks, allItems] = await Promise.all([
    db
      .select()
      .from(collections)
      .orderBy(asc(collections.displayOrder), asc(collections.title)),
    db
      .select({
        collectionId: collectionItems.collectionId,
        catalogItemId: collectionItems.catalogItemId,
        displayOrder: collectionItems.displayOrder,
        title: catalogItems.title,
        slug: catalogItems.slug,
        contentType: catalogItems.contentType,
        status: catalogItems.status,
      })
      .from(collectionItems)
      .innerJoin(catalogItems, eq(catalogItems.id, collectionItems.catalogItemId))
      .orderBy(asc(collectionItems.displayOrder)),
    db
      .select({
        id: catalogItems.id,
        title: catalogItems.title,
        slug: catalogItems.slug,
        contentType: catalogItems.contentType,
        status: catalogItems.status,
      })
      .from(catalogItems)
      .orderBy(asc(catalogItems.title)),
  ]);

  const grouped = new Map<string, typeof itemLinks>();
  for (const link of itemLinks) {
    const arr = grouped.get(link.collectionId) ?? [];
    arr.push(link);
    grouped.set(link.collectionId, arr);
  }

  return {
    collections: colRows.map((col) => ({
      ...col,
      items: grouped.get(col.id) ?? [],
    })),
    catalogOptions: allItems,
  };
}

export async function listAdminEditorialBundle(db: OtakuAtlasDb) {
  const [placements, items, cols] = await Promise.all([
    db
      .select({
        id: editorialPlacements.id,
        sectionKey: editorialPlacements.sectionKey,
        catalogItemId: editorialPlacements.catalogItemId,
        collectionId: editorialPlacements.collectionId,
        titleOverride: editorialPlacements.titleOverride,
        summaryOverride: editorialPlacements.summaryOverride,
        isEditorialCuration: editorialPlacements.isEditorialCuration,
        displayOrder: editorialPlacements.displayOrder,
        isActive: editorialPlacements.isActive,
        startsAt: editorialPlacements.startsAt,
        endsAt: editorialPlacements.endsAt,
        updatedAt: editorialPlacements.updatedAt,
        catalogTitle: catalogItems.title,
        catalogContentType: catalogItems.contentType,
        catalogStatus: catalogItems.status,
        collectionTitle: collections.title,
        collectionStatus: collections.status,
      })
      .from(editorialPlacements)
      .leftJoin(
        catalogItems,
        eq(catalogItems.id, editorialPlacements.catalogItemId),
      )
      .leftJoin(
        collections,
        eq(collections.id, editorialPlacements.collectionId),
      )
      .orderBy(
        asc(editorialPlacements.sectionKey),
        asc(editorialPlacements.displayOrder),
      ),
    db
      .select({
        id: catalogItems.id,
        title: catalogItems.title,
        contentType: catalogItems.contentType,
        status: catalogItems.status,
      })
      .from(catalogItems)
      .orderBy(asc(catalogItems.title)),
    db
      .select({
        id: collections.id,
        title: collections.title,
        status: collections.status,
      })
      .from(collections)
      .orderBy(asc(collections.title)),
  ]);

  const bySection: Record<EditorialSectionKey, typeof placements> = {
    FEATURED_DISCOVERIES: [],
    TRENDING_EDITORIAL: [],
    NEW_DISCOVERIES: [],
    CURATED_COLLECTIONS: [],
  };

  for (const row of placements) {
    bySection[row.sectionKey].push(row);
  }

  return {
    bySection,
    catalogOptions: items,
    collectionOptions: cols,
  };
}

export async function listAdminAuditLogs(
  db: OtakuAtlasDb,
  rawFilters: Record<string, unknown>,
) {
  const filters = adminAuditFilterSchema.parse(rawFilters);
  const conditions: SQL[] = [];

  if (filters.entityType) {
    conditions.push(eq(auditLogs.entityType, filters.entityType));
  }
  if (filters.actionPrefix) {
    conditions.push(
      sql`${auditLogs.action} ILIKE ${`${filters.actionPrefix}%`}`,
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const offset = (filters.page - 1) * filters.pageSize;

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: auditLogs.id,
        actorId: auditLogs.actorId,
        actorRole: auditLogs.actorRole,
        actorLabel: auditLogs.actorLabel,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        summary: auditLogs.summary,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(filters.pageSize)
      .offset(offset),
    db.select({ total: count() }).from(auditLogs).where(whereClause),
  ]);

  return {
    logs: rows,
    total: Number(totalRows[0]?.total ?? 0),
    page: filters.page,
    pageSize: filters.pageSize,
    filters,
  };
}
