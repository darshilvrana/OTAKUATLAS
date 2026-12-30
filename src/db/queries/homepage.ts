import { and, asc, eq, gt, isNull, lte, or } from "drizzle-orm";
import type { OtakuAtlasDb } from "../client";
import {
  catalogItems,
  collections,
  editorialPlacements,
  type EditorialSectionKey,
} from "../schema";

/**
 * Retrieves active editorial homepage placements.
 * Note: Returns `isEditorialCuration` so consumers never conflate editorial
 * picks with measured popularity/trending analytics.
 */
export async function listActiveEditorialPlacements(
  db: OtakuAtlasDb,
  sectionKey?: EditorialSectionKey,
) {
  const now = new Date();
  const conditions = [
    eq(editorialPlacements.isActive, true),
    or(
      isNull(editorialPlacements.startsAt),
      lte(editorialPlacements.startsAt, now),
    ),
    or(isNull(editorialPlacements.endsAt), gt(editorialPlacements.endsAt, now)),
  ];

  if (sectionKey) {
    conditions.push(eq(editorialPlacements.sectionKey, sectionKey));
  }

  return db
    .select({
      id: editorialPlacements.id,
      sectionKey: editorialPlacements.sectionKey,
      displayOrder: editorialPlacements.displayOrder,
      isEditorialCuration: editorialPlacements.isEditorialCuration,
      titleOverride: editorialPlacements.titleOverride,
      summaryOverride: editorialPlacements.summaryOverride,
      catalogItem: {
        id: catalogItems.id,
        slug: catalogItems.slug,
        title: catalogItems.title,
        shortDescription: catalogItems.shortDescription,
        contentType: catalogItems.contentType,
        subcategory: catalogItems.subcategory,
        verificationStatus: catalogItems.verificationStatus,
        isFixture: catalogItems.isFixture,
        monogram: catalogItems.monogram,
        accent: catalogItems.accent,
      },
      collection: {
        id: collections.id,
        slug: collections.slug,
        title: collections.title,
        description: collections.description,
        categoryLabel: collections.categoryLabel,
        isFixture: collections.isFixture,
        accent: collections.accent,
        targetHref: collections.targetHref,
      },
    })
    .from(editorialPlacements)
    .leftJoin(
      catalogItems,
      and(
        eq(editorialPlacements.catalogItemId, catalogItems.id),
        eq(catalogItems.status, "PUBLISHED"),
      ),
    )
    .leftJoin(
      collections,
      and(
        eq(editorialPlacements.collectionId, collections.id),
        eq(collections.status, "PUBLISHED"),
      ),
    )
    .where(and(...conditions))
    .orderBy(
      asc(editorialPlacements.sectionKey),
      asc(editorialPlacements.displayOrder),
    );
}
