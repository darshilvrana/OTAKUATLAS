import type { OtakuAtlasDb } from "../client";
import {
  getPublishedCollectionBySlug,
  listPublishedCollections,
} from "../queries/collections";
import { collections } from "../schema";
import { collectionInputSchema, type CollectionInput } from "../validation";

export function createCollectionRepository(db: OtakuAtlasDb) {
  return {
    listPublished() {
      return listPublishedCollections(db);
    },

    findPublishedBySlug(slug: string) {
      return getPublishedCollectionBySlug(db, slug);
    },

    async upsert(rawInput: CollectionInput) {
      const input = collectionInputSchema.parse(rawInput);
      const [row] = await db
        .insert(collections)
        .values({
          slug: input.slug,
          title: input.title,
          description: input.description,
          categoryLabel: input.categoryLabel,
          realm: input.realm,
          coverImageUrl: input.coverImageUrl ?? null,
          coverAlt: input.coverAlt ?? null,
          accent: input.accent,
          focusTags: input.focusTags,
          targetHref: input.targetHref,
          status: input.status,
          isFixture: input.isFixture,
          displayOrder: input.displayOrder,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: collections.slug,
          set: {
            title: input.title,
            description: input.description,
            categoryLabel: input.categoryLabel,
            realm: input.realm,
            coverImageUrl: input.coverImageUrl ?? null,
            coverAlt: input.coverAlt ?? null,
            accent: input.accent,
            focusTags: input.focusTags,
            targetHref: input.targetHref,
            status: input.status,
            isFixture: input.isFixture,
            displayOrder: input.displayOrder,
            updatedAt: new Date(),
          },
        })
        .returning({ id: collections.id, slug: collections.slug });

      return row;
    },
  };
}
