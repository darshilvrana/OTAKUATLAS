import { and, asc, count, eq } from "drizzle-orm";
import type { OtakuAtlasDb } from "../client";
import { catalogItems, collectionItems, collections } from "../schema";

export async function listPublishedCollections(db: OtakuAtlasDb) {
  return db
    .select({
      id: collections.id,
      slug: collections.slug,
      title: collections.title,
      description: collections.description,
      categoryLabel: collections.categoryLabel,
      realm: collections.realm,
      coverImageUrl: collections.coverImageUrl,
      coverAlt: collections.coverAlt,
      accent: collections.accent,
      focusTags: collections.focusTags,
      targetHref: collections.targetHref,
      isFixture: collections.isFixture,
      displayOrder: collections.displayOrder,
      entryCount: count(collectionItems.catalogItemId),
    })
    .from(collections)
    .leftJoin(collectionItems, eq(collectionItems.collectionId, collections.id))
    .where(eq(collections.status, "PUBLISHED"))
    .groupBy(collections.id)
    .orderBy(asc(collections.displayOrder), asc(collections.title));
}

export async function getPublishedCollectionBySlug(
  db: OtakuAtlasDb,
  slug: string,
) {
  const rows = await db
    .select({
      id: collections.id,
      slug: collections.slug,
      title: collections.title,
      description: collections.description,
      categoryLabel: collections.categoryLabel,
      realm: collections.realm,
      coverImageUrl: collections.coverImageUrl,
      coverAlt: collections.coverAlt,
      accent: collections.accent,
      focusTags: collections.focusTags,
      targetHref: collections.targetHref,
      isFixture: collections.isFixture,
      displayOrder: collections.displayOrder,
      publishedAt: collections.publishedAt,
    })
    .from(collections)
    .where(and(eq(collections.slug, slug), eq(collections.status, "PUBLISHED")))
    .limit(1);

  const collection = rows[0];
  if (!collection) return null;

  const items = await db
    .select({
      id: catalogItems.id,
      slug: catalogItems.slug,
      title: catalogItems.title,
      shortDescription: catalogItems.shortDescription,
      contentType: catalogItems.contentType,
      subcategory: catalogItems.subcategory,
      verificationStatus: catalogItems.verificationStatus,
      monogram: catalogItems.monogram,
      accent: catalogItems.accent,
      isFixture: catalogItems.isFixture,
      displayOrder: collectionItems.displayOrder,
    })
    .from(collectionItems)
    .innerJoin(catalogItems, eq(collectionItems.catalogItemId, catalogItems.id))
    .where(
      and(
        eq(collectionItems.collectionId, collection.id),
        eq(catalogItems.status, "PUBLISHED"),
      ),
    )
    .orderBy(asc(collectionItems.displayOrder), asc(catalogItems.title));

  return { ...collection, items };
}
