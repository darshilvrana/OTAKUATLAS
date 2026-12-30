import type { OtakuAtlasDb } from "../client";
import {
  getCategoryBySlug,
  listActiveCategories,
  listAllGenres,
  listAllPlatforms,
  listAllTags,
} from "../queries/categories";
import { categories } from "../schema";
import { categoryInputSchema, type CategoryInput } from "../validation";

export function createCategoryRepository(db: OtakuAtlasDb) {
  return {
    listActive() {
      return listActiveCategories(db);
    },

    findBySlug(slug: string) {
      return getCategoryBySlug(db, slug);
    },

    listTags() {
      return listAllTags(db);
    },

    listGenres() {
      return listAllGenres(db);
    },

    listPlatforms() {
      return listAllPlatforms(db);
    },

    async upsert(rawInput: CategoryInput) {
      const input = categoryInputSchema.parse(rawInput);
      const [row] = await db
        .insert(categories)
        .values({
          slug: input.slug,
          name: input.name,
          description: input.description,
          icon: input.icon,
          groupName: input.groupName,
          accent: input.accent,
          href: input.href,
          parentId: input.parentId ?? null,
          displayOrder: input.displayOrder,
          isActive: input.isActive,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: categories.slug,
          set: {
            name: input.name,
            description: input.description,
            icon: input.icon,
            groupName: input.groupName,
            accent: input.accent,
            href: input.href,
            parentId: input.parentId ?? null,
            displayOrder: input.displayOrder,
            isActive: input.isActive,
            updatedAt: new Date(),
          },
        })
        .returning({ id: categories.id, slug: categories.slug });

      return row;
    },
  };
}
