import { and, asc, eq } from "drizzle-orm";
import type { OtakuAtlasDb } from "../client";
import { categories, genres, platforms, tags } from "../schema";

export async function listActiveCategories(db: OtakuAtlasDb) {
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      icon: categories.icon,
      groupName: categories.groupName,
      accent: categories.accent,
      href: categories.href,
      parentId: categories.parentId,
      displayOrder: categories.displayOrder,
    })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.displayOrder), asc(categories.name));
}

export async function getCategoryBySlug(db: OtakuAtlasDb, slug: string) {
  const rows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      icon: categories.icon,
      groupName: categories.groupName,
      accent: categories.accent,
      href: categories.href,
      parentId: categories.parentId,
      displayOrder: categories.displayOrder,
      isActive: categories.isActive,
    })
    .from(categories)
    .where(and(eq(categories.slug, slug), eq(categories.isActive, true)))
    .limit(1);

  return rows[0] ?? null;
}

export async function listAllTags(db: OtakuAtlasDb) {
  return db
    .select({
      id: tags.id,
      slug: tags.slug,
      name: tags.name,
      description: tags.description,
    })
    .from(tags)
    .orderBy(asc(tags.name));
}

export async function listAllGenres(db: OtakuAtlasDb) {
  return db
    .select({
      id: genres.id,
      slug: genres.slug,
      name: genres.name,
      description: genres.description,
    })
    .from(genres)
    .orderBy(asc(genres.name));
}

export async function listAllPlatforms(db: OtakuAtlasDb) {
  return db
    .select({
      id: platforms.id,
      slug: platforms.slug,
      name: platforms.name,
      platformType: platforms.platformType,
      description: platforms.description,
    })
    .from(platforms)
    .orderBy(asc(platforms.name));
}
