import { inArray } from "drizzle-orm";
import type { OtakuAtlasDb } from "../client";
import {
  getPublishedCatalogItemBySlug,
  listCatalogItemsByContentType,
  listPublishedCatalogItems,
} from "../queries/catalog";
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
  catalogItemInputSchema,
  type CatalogFilterInput,
  type CatalogItemInput,
} from "../validation";

/**
 * Reusable server-side repository encapsulating catalog reads and validated
 * transactional multi-table writes.
 */
export function createCatalogRepository(db: OtakuAtlasDb) {
  return {
    listPublished(filters: Partial<CatalogFilterInput> = {}) {
      return listPublishedCatalogItems(db, filters);
    },

    findPublishedBySlug(slug: string) {
      return getPublishedCatalogItemBySlug(db, slug);
    },

    listByContentType(contentType: ContentType, page = 1, pageSize = 24) {
      return listCatalogItemsByContentType(db, contentType, page, pageSize);
    },

    /**
     * Upserts a catalog item and syncs its category, tag, genre, and platform
     * relations atomically inside a PostgreSQL transaction.
     */
    async upsertWithRelations(rawInput: CatalogItemInput) {
      const input = catalogItemInputSchema.parse(rawInput);

      return db.transaction(async (tx) => {
        const [item] = await tx
          .insert(catalogItems)
          .values({
            slug: input.slug,
            title: input.title,
            alternativeTitles: input.alternativeTitles,
            shortDescription: input.shortDescription,
            description: input.description,
            contentType: input.contentType,
            status: input.status,
            pricingModel: input.pricingModel,
            registrationRequired: input.registrationRequired,
            playMode: input.playMode ?? null,
            verificationStatus: input.verificationStatus,
            monogram: input.monogram,
            accent: input.accent,
            subcategory: input.subcategory,
            supportedLanguages: input.supportedLanguages,
            features: input.features,
            limitations: input.limitations,
            coverImageUrl: input.coverImageUrl ?? null,
            bannerImageUrl: input.bannerImageUrl ?? null,
            primaryExternalUrl: input.primaryExternalUrl ?? null,
            officialWebsiteUrl: input.officialWebsiteUrl ?? null,
            isFixture: input.isFixture,
            releaseDate: input.releaseDate ?? null,
            publicationDate: input.publicationDate ?? null,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: catalogItems.slug,
            set: {
              title: input.title,
              alternativeTitles: input.alternativeTitles,
              shortDescription: input.shortDescription,
              description: input.description,
              contentType: input.contentType,
              status: input.status,
              pricingModel: input.pricingModel,
              registrationRequired: input.registrationRequired,
              playMode: input.playMode ?? null,
              verificationStatus: input.verificationStatus,
              monogram: input.monogram,
              accent: input.accent,
              subcategory: input.subcategory,
              supportedLanguages: input.supportedLanguages,
              features: input.features,
              limitations: input.limitations,
              coverImageUrl: input.coverImageUrl ?? null,
              bannerImageUrl: input.bannerImageUrl ?? null,
              primaryExternalUrl: input.primaryExternalUrl ?? null,
              officialWebsiteUrl: input.officialWebsiteUrl ?? null,
              isFixture: input.isFixture,
              releaseDate: input.releaseDate ?? null,
              publicationDate: input.publicationDate ?? null,
              updatedAt: new Date(),
            },
          })
          .returning({ id: catalogItems.id, slug: catalogItems.slug });

        if (!item) {
          throw new Error(`Failed to upsert catalog item: ${input.slug}`);
        }

        if (input.categorySlugs.length > 0) {
          const catRows = await tx
            .select({ id: categories.id, slug: categories.slug })
            .from(categories)
            .where(inArray(categories.slug, input.categorySlugs));
          if (catRows.length > 0) {
            await tx
              .insert(catalogItemCategories)
              .values(
                catRows.map((c, idx) => ({
                  catalogItemId: item.id,
                  categoryId: c.id,
                  isPrimary: idx === 0,
                })),
              )
              .onConflictDoNothing();
          }
        }

        if (input.platformSlugs.length > 0) {
          const platRows = await tx
            .select({ id: platforms.id })
            .from(platforms)
            .where(inArray(platforms.slug, input.platformSlugs));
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
        }

        if (input.tagSlugs.length > 0) {
          const tagRows = await tx
            .select({ id: tags.id })
            .from(tags)
            .where(inArray(tags.slug, input.tagSlugs));
          if (tagRows.length > 0) {
            await tx
              .insert(catalogItemTags)
              .values(
                tagRows.map((t) => ({ catalogItemId: item.id, tagId: t.id })),
              )
              .onConflictDoNothing();
          }
        }

        if (input.genreSlugs.length > 0) {
          const genreRows = await tx
            .select({ id: genres.id })
            .from(genres)
            .where(inArray(genres.slug, input.genreSlugs));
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

        return item;
      });
    },
  };
}
