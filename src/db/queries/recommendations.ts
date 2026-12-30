import "server-only";
import { and, asc, count, eq, inArray, or } from "drizzle-orm";
import type { OtakuAtlasDb } from "../client";
import {
  catalogItemCategories,
  catalogItemGenres,
  catalogItemPlatforms,
  catalogItemRelations,
  catalogItems,
  catalogItemTags,
  categories,
  editorialPlacements,
  genres,
  platforms,
  tags,
  userBookmarks,
  userPreferences,
  type ContentType,
} from "../schema";
import type { PillarAccent } from "@/lib/data/home";
import type {
  ExplicitRelationEdge,
  RecommendationCandidate,
  UserPreferenceProfile,
} from "@/lib/recommendations/types";
import { CONTENT_TO_REALM } from "@/lib/search/params";

const VALID_ACCENTS = new Set<PillarAccent>([
  "indigo",
  "violet",
  "cyan",
  "mint",
  "gold",
]);

function toAccent(val: string): PillarAccent {
  return VALID_ACCENTS.has(val as PillarAccent) ? (val as PillarAccent) : "cyan";
}

/**
 * Loads all published catalog candidates plus M:N taxonomy metadata, editorial
 * placement flags, and real `COUNT(user_bookmarks)` in fixed batched queries
 * (zero N+1 lookups). Strictly excludes DRAFT and ARCHIVED items.
 */
export async function loadPublishedRecommendationPool(
  db: OtakuAtlasDb,
): Promise<{
  candidates: RecommendationCandidate[];
  relations: ExplicitRelationEdge[];
}> {
  const rows = await db
    .select({
      id: catalogItems.id,
      slug: catalogItems.slug,
      title: catalogItems.title,
      shortDescription: catalogItems.shortDescription,
      contentType: catalogItems.contentType,
      subcategory: catalogItems.subcategory,
      monogram: catalogItems.monogram,
      accent: catalogItems.accent,
      publishedAt: catalogItems.publishedAt,
      createdAt: catalogItems.createdAt,
    })
    .from(catalogItems)
    .where(eq(catalogItems.status, "PUBLISHED"))
    .orderBy(asc(catalogItems.title));

  if (rows.length === 0) {
    return { candidates: [], relations: [] };
  }

  const itemIds = rows.map((r) => r.id);

  const [
    catJoins,
    genreJoins,
    tagJoins,
    platJoins,
    editorialRows,
    bookmarkCounts,
    relationRows,
  ] = await Promise.all([
    db
      .select({
        itemId: catalogItemCategories.catalogItemId,
        id: categories.id,
        name: categories.name,
      })
      .from(catalogItemCategories)
      .innerJoin(categories, eq(categories.id, catalogItemCategories.categoryId))
      .where(
        and(
          eq(categories.isActive, true),
          inArray(catalogItemCategories.catalogItemId, itemIds),
        ),
      ),
    db
      .select({
        itemId: catalogItemGenres.catalogItemId,
        id: genres.id,
        name: genres.name,
      })
      .from(catalogItemGenres)
      .innerJoin(genres, eq(genres.id, catalogItemGenres.genreId))
      .where(inArray(catalogItemGenres.catalogItemId, itemIds)),
    db
      .select({
        itemId: catalogItemTags.catalogItemId,
        id: tags.id,
        name: tags.name,
      })
      .from(catalogItemTags)
      .innerJoin(tags, eq(tags.id, catalogItemTags.tagId))
      .where(inArray(catalogItemTags.catalogItemId, itemIds)),
    db
      .select({
        itemId: catalogItemPlatforms.catalogItemId,
        id: platforms.id,
        name: platforms.name,
      })
      .from(catalogItemPlatforms)
      .innerJoin(platforms, eq(platforms.id, catalogItemPlatforms.platformId))
      .where(inArray(catalogItemPlatforms.catalogItemId, itemIds)),
    db
      .select({
        catalogItemId: editorialPlacements.catalogItemId,
        sectionKey: editorialPlacements.sectionKey,
      })
      .from(editorialPlacements)
      .where(
        and(
          eq(editorialPlacements.isActive, true),
          inArray(editorialPlacements.catalogItemId, itemIds),
        ),
      ),
    db
      .select({
        itemId: userBookmarks.catalogItemId,
        total: count(),
      })
      .from(userBookmarks)
      .where(inArray(userBookmarks.catalogItemId, itemIds))
      .groupBy(userBookmarks.catalogItemId),
    db
      .select({
        sourceItemId: catalogItemRelations.sourceItemId,
        targetItemId: catalogItemRelations.targetItemId,
        relationType: catalogItemRelations.relationType,
        note: catalogItemRelations.note,
        isEditorial: catalogItemRelations.isEditorial,
      })
      .from(catalogItemRelations)
      .where(
        or(
          inArray(catalogItemRelations.sourceItemId, itemIds),
          inArray(catalogItemRelations.targetItemId, itemIds),
        ),
      ),
  ]);

  const groupMeta = (list: Array<{ itemId: string; id: string; name: string }>) => {
    const ids = new Map<string, string[]>();
    const names = new Map<string, string[]>();
    for (const row of list) {
      const idArr = ids.get(row.itemId) ?? [];
      const nameArr = names.get(row.itemId) ?? [];
      idArr.push(row.id);
      nameArr.push(row.name);
      ids.set(row.itemId, idArr);
      names.set(row.itemId, nameArr);
    }
    return { ids, names };
  };

  const catMap = groupMeta(catJoins);
  const genreMap = groupMeta(genreJoins);
  const tagMap = groupMeta(tagJoins);
  const platMap = groupMeta(platJoins);

  const featuredSet = new Set<string>();
  const spotlightSet = new Set<string>();
  for (const ed of editorialRows) {
    if (!ed.catalogItemId) continue;
    if (ed.sectionKey === "FEATURED_DISCOVERIES") featuredSet.add(ed.catalogItemId);
    if (ed.sectionKey === "TRENDING_EDITORIAL") spotlightSet.add(ed.catalogItemId);
  }

  const bmCountMap = new Map(bookmarkCounts.map((b) => [b.itemId, Number(b.total)]));

  const candidates: RecommendationCandidate[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.shortDescription,
    contentType: row.contentType,
    realm: CONTENT_TO_REALM[row.contentType],
    subcategory: row.subcategory,
    monogram: row.monogram,
    accent: toAccent(row.accent),
    status: "PUBLISHED",
    categoryIds: catMap.ids.get(row.id) ?? [],
    categoryNames: catMap.names.get(row.id) ?? [],
    genreIds: genreMap.ids.get(row.id) ?? [],
    genreNames: genreMap.names.get(row.id) ?? [],
    tagIds: tagMap.ids.get(row.id) ?? [],
    tagNames: tagMap.names.get(row.id) ?? [],
    platformIds: platMap.ids.get(row.id) ?? [],
    platformNames: platMap.names.get(row.id) ?? [],
    isEditorialFeatured: featuredSet.has(row.id),
    isEditorialSpotlight: spotlightSet.has(row.id),
    bookmarkCount: bmCountMap.get(row.id) ?? 0,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
  }));

  return { candidates, relations: relationRows };
}

export async function loadUserPreferenceProfile(
  db: OtakuAtlasDb,
  userId: string,
): Promise<UserPreferenceProfile> {
  const [prefRows, bmRows] = await Promise.all([
    db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1),
    db
      .select({ catalogItemId: userBookmarks.catalogItemId })
      .from(userBookmarks)
      .where(eq(userBookmarks.userId, userId)),
  ]);

  const pref = prefRows[0];
  const validTypes = new Set<ContentType>(["ANIME", "MANGA", "NOVEL", "GAME"]);

  return {
    personalizationEnabled: pref ? pref.personalizationEnabled : true,
    preferredContentTypes: (pref?.preferredContentTypes ?? []).filter((t): t is ContentType =>
      validTypes.has(t as ContentType),
    ),
    preferredCategoryIds: pref?.preferredCategoryIds ?? [],
    preferredGenreIds: pref?.preferredGenreIds ?? [],
    preferredTagIds: pref?.preferredTagIds ?? [],
    preferredPlatformIds: pref?.preferredPlatformIds ?? [],
    bookmarkedItemIds: bmRows.map((b) => b.catalogItemId),
  };
}

export async function loadPreferenceTaxonomyOptions(db: OtakuAtlasDb) {
  const [catRows, genreRows, tagRows, platRows] = await Promise.all([
    db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.name)),
    db.select({ id: genres.id, name: genres.name }).from(genres).orderBy(asc(genres.name)),
    db.select({ id: tags.id, name: tags.name }).from(tags).orderBy(asc(tags.name)),
    db
      .select({ id: platforms.id, name: platforms.name })
      .from(platforms)
      .orderBy(asc(platforms.name)),
  ]);

  return {
    categories: catRows,
    genres: genreRows,
    tags: tagRows,
    platforms: platRows,
  };
}
