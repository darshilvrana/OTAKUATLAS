"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import {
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
} from "@/db/schema";
import { recordAuditLog } from "@/lib/admin/audit";
import { requireAdminActionSession } from "@/lib/auth/admin-access";
import { AuthError } from "@/lib/auth/session";
import {
  adminBulkCategorySchema,
  adminBulkStatusSchema,
  adminCatalogCreateSchema,
  adminCatalogDeleteSchema,
  adminCatalogTransitionSchema,
  adminCatalogUpdateSchema,
  adminCategoryUpsertSchema,
  adminCollectionItemMutationSchema,
  adminCollectionReorderSchema,
  adminCollectionUpsertSchema,
  adminEditorialReorderSchema,
  adminEditorialUpsertSchema,
  adminEntityIdSchema,
  adminGenreUpsertSchema,
  adminPlatformUpsertSchema,
  adminTagUpsertSchema,
  wouldCreateCategoryCycle,
} from "@/lib/validation/admin";
import { z } from "zod";

export type AdminActionResult<T = undefined> =
  | { ok: true; data: T; message: string }
  | { ok: false; code: string; error: string; fieldErrors?: Record<string, string[]> };

function handleActionError(error: unknown): AdminActionResult<never> {
  if (error instanceof AuthError) {
    return { ok: false, code: error.code, error: error.message };
  }
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "_form";
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      error: error.issues[0]?.message ?? "Please review the highlighted fields.",
      fieldErrors,
    };
  }

  const safe = sanitizeDbError(error);
  if (safe.code === "23505") {
    return {
      ok: false,
      code: "DUPLICATE_RECORD",
      error: "A record with that slug or unique value already exists.",
    };
  }
  if (safe.code === "23503") {
    return {
      ok: false,
      code: "INVALID_REFERENCE",
      error: "One or more linked records do not exist or are still in use.",
    };
  }
  if (safe.code === "23514") {
    return {
      ok: false,
      code: "CONSTRAINT_VIOLATION",
      error: "Input violated a database integrity constraint.",
    };
  }
  if (safe.isUnavailable) {
    return {
      ok: false,
      code: "DB_UNAVAILABLE",
      error: "PostgreSQL is currently unavailable.",
    };
  }

  console.error("[admin:action]", safe.code, safe.message);
  return {
    ok: false,
    code: "ACTION_FAILED",
    error: "The requested operation could not be completed.",
  };
}

function revalidateCatalogSurface() {
  updateTag("catalog-search");
  for (const path of [
    "/admin",
    "/admin/catalog",
    "/admin/audit",
    "/",
    "/explore",
    "/anime",
    "/manga",
    "/novels",
    "/games",
    "/categories",
    "/trending",
    "/new",
    "/collections",
  ]) {
    revalidatePath(path);
  }
}

// ---------------------------------------------------------------------------
// Catalog CRUD, Lifecycle & Bulk Actions
// ---------------------------------------------------------------------------

export async function createCatalogItemAction(
  rawInput: unknown,
): Promise<AdminActionResult<{ id: string; slug: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminCatalogCreateSchema.parse(rawInput);
    const db = getDb();
    const now = new Date();

    const created = await db.transaction(async (tx) => {
      const [item] = await tx
        .insert(catalogItems)
        .values({
          title: input.title,
          slug: input.slug,
          alternativeTitles: input.alternativeTitles,
          shortDescription: input.shortDescription,
          description: input.description,
          contentType: input.contentType,
          status: input.status,
          pricingModel: input.pricingModel,
          registrationRequired: input.registrationRequired,
          playMode: input.contentType === "GAME" ? (input.playMode ?? null) : null,
          verificationStatus: input.verificationStatus,
          monogram: input.monogram.toUpperCase(),
          accent: input.accent,
          subcategory: input.subcategory,
          supportedLanguages: input.supportedLanguages,
          features: input.features,
          limitations: input.limitations,
          coverImageUrl: input.coverImageUrl ?? null,
          bannerImageUrl: input.bannerImageUrl ?? null,
          primaryExternalUrl: input.primaryExternalUrl ?? null,
          officialWebsiteUrl: input.officialWebsiteUrl ?? null,
          releaseDate: input.releaseDate ?? null,
          publicationDate: input.publicationDate ?? null,
          isFixture: false,
          publishedAt: input.status === "PUBLISHED" ? now : null,
          archivedAt: input.status === "ARCHIVED" ? now : null,
          createdBy: session.user.id,
          updatedBy: session.user.id,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: catalogItems.id, slug: catalogItems.slug });

      if (!item) throw new Error("Catalog insert returned no row.");

      if (input.categoryIds.length > 0) {
        await tx
          .insert(catalogItemCategories)
          .values(
            input.categoryIds.map((categoryId, idx) => ({
              catalogItemId: item.id,
              categoryId,
              isPrimary: idx === 0,
            })),
          )
          .onConflictDoNothing();
      }
      if (input.tagIds.length > 0) {
        await tx
          .insert(catalogItemTags)
          .values(input.tagIds.map((tagId) => ({ catalogItemId: item.id, tagId })))
          .onConflictDoNothing();
      }
      if (input.genreIds.length > 0) {
        await tx
          .insert(catalogItemGenres)
          .values(input.genreIds.map((genreId) => ({ catalogItemId: item.id, genreId })))
          .onConflictDoNothing();
      }
      if (input.platformIds.length > 0) {
        await tx
          .insert(catalogItemPlatforms)
          .values(input.platformIds.map((platformId) => ({ catalogItemId: item.id, platformId })))
          .onConflictDoNothing();
      }

      await recordAuditLog(tx, {
        actor: session.user,
        action: "catalog.create",
        entityType: "catalog_item",
        entityId: item.id,
        summary: `Created ${input.contentType} entry "${input.title}" (${item.slug}).`,
        metadata: {
          slug: item.slug,
          contentType: input.contentType,
          status: input.status,
        },
      });

      return item;
    });

    revalidateCatalogSurface();
    return {
      ok: true,
      data: created,
      message: `Created "${input.title}".`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateCatalogItemAction(
  rawInput: unknown,
): Promise<AdminActionResult<{ id: string; slug: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminCatalogUpdateSchema.parse(rawInput);
    const db = getDb();
    const now = new Date();

    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: catalogItems.id,
          status: catalogItems.status,
          publishedAt: catalogItems.publishedAt,
          archivedAt: catalogItems.archivedAt,
        })
        .from(catalogItems)
        .where(eq(catalogItems.id, input.id))
        .limit(1);

      if (!existing) {
        return null;
      }

      const publishedAt =
        input.status === "PUBLISHED" ? (existing.publishedAt ?? now) : existing.publishedAt;
      const archivedAt = input.status === "ARCHIVED" ? now : null;

      const [row] = await tx
        .update(catalogItems)
        .set({
          title: input.title,
          slug: input.slug,
          alternativeTitles: input.alternativeTitles,
          shortDescription: input.shortDescription,
          description: input.description,
          contentType: input.contentType,
          status: input.status,
          pricingModel: input.pricingModel,
          registrationRequired: input.registrationRequired,
          playMode: input.contentType === "GAME" ? (input.playMode ?? null) : null,
          verificationStatus: input.verificationStatus,
          monogram: input.monogram.toUpperCase(),
          accent: input.accent,
          subcategory: input.subcategory,
          supportedLanguages: input.supportedLanguages,
          features: input.features,
          limitations: input.limitations,
          coverImageUrl: input.coverImageUrl ?? null,
          bannerImageUrl: input.bannerImageUrl ?? null,
          primaryExternalUrl: input.primaryExternalUrl ?? null,
          officialWebsiteUrl: input.officialWebsiteUrl ?? null,
          releaseDate: input.releaseDate ?? null,
          publicationDate: input.publicationDate ?? null,
          publishedAt,
          archivedAt,
          updatedBy: session.user.id,
          updatedAt: now,
        })
        .where(eq(catalogItems.id, input.id))
        .returning({ id: catalogItems.id, slug: catalogItems.slug });

      // Replace join associations atomically
      await tx.delete(catalogItemCategories).where(eq(catalogItemCategories.catalogItemId, input.id));
      await tx.delete(catalogItemTags).where(eq(catalogItemTags.catalogItemId, input.id));
      await tx.delete(catalogItemGenres).where(eq(catalogItemGenres.catalogItemId, input.id));
      await tx.delete(catalogItemPlatforms).where(eq(catalogItemPlatforms.catalogItemId, input.id));

      if (input.categoryIds.length > 0) {
        await tx
          .insert(catalogItemCategories)
          .values(
            input.categoryIds.map((categoryId, idx) => ({
              catalogItemId: input.id,
              categoryId,
              isPrimary: idx === 0,
            })),
          )
          .onConflictDoNothing();
      }
      if (input.tagIds.length > 0) {
        await tx
          .insert(catalogItemTags)
          .values(input.tagIds.map((tagId) => ({ catalogItemId: input.id, tagId })))
          .onConflictDoNothing();
      }
      if (input.genreIds.length > 0) {
        await tx
          .insert(catalogItemGenres)
          .values(input.genreIds.map((genreId) => ({ catalogItemId: input.id, genreId })))
          .onConflictDoNothing();
      }
      if (input.platformIds.length > 0) {
        await tx
          .insert(catalogItemPlatforms)
          .values(input.platformIds.map((platformId) => ({ catalogItemId: input.id, platformId })))
          .onConflictDoNothing();
      }

      await recordAuditLog(tx, {
        actor: session.user,
        action: "catalog.update",
        entityType: "catalog_item",
        entityId: input.id,
        summary: `Updated "${input.title}" (${input.slug}).`,
        metadata: {
          slug: input.slug,
          previousStatus: existing.status,
          nextStatus: input.status,
          contentType: input.contentType,
        },
      });

      return row;
    });

    if (!updated) {
      return { ok: false, code: "NOT_FOUND", error: "Catalog entry was not found." };
    }

    revalidateCatalogSurface();
    revalidatePath(`/admin/catalog/${input.id}`);
    return {
      ok: true,
      data: updated,
      message: `Saved changes to "${input.title}".`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function transitionCatalogItemAction(
  rawInput: unknown,
): Promise<AdminActionResult<{ status: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminCatalogTransitionSchema.parse(rawInput);
    const db = getDb();
    const now = new Date();

    const targetStatus =
      input.transition === "publish"
        ? "PUBLISHED"
        : input.transition === "archive"
          ? "ARCHIVED"
          : "DRAFT";

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: catalogItems.id,
          title: catalogItems.title,
          slug: catalogItems.slug,
          status: catalogItems.status,
          publishedAt: catalogItems.publishedAt,
        })
        .from(catalogItems)
        .where(eq(catalogItems.id, input.id))
        .limit(1);

      if (!existing) return null;

      await tx
        .update(catalogItems)
        .set({
          status: targetStatus,
          publishedAt:
            targetStatus === "PUBLISHED" ? (existing.publishedAt ?? now) : existing.publishedAt,
          archivedAt: targetStatus === "ARCHIVED" ? now : null,
          updatedBy: session.user.id,
          updatedAt: now,
        })
        .where(eq(catalogItems.id, input.id));

      await recordAuditLog(tx, {
        actor: session.user,
        action: `catalog.${input.transition}`,
        entityType: "catalog_item",
        entityId: input.id,
        summary: `${input.transition.toUpperCase()} "${existing.title}" (${existing.slug}).`,
        metadata: {
          slug: existing.slug,
          previousStatus: existing.status,
          nextStatus: targetStatus,
        },
      });

      return { title: existing.title, status: targetStatus };
    });

    if (!result) {
      return { ok: false, code: "NOT_FOUND", error: "Catalog entry was not found." };
    }

    revalidateCatalogSurface();
    revalidatePath(`/admin/catalog/${input.id}`);
    return {
      ok: true,
      data: { status: result.status },
      message: `Updated "${result.title}" to ${result.status}.`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteCatalogItemAction(
  rawInput: unknown,
): Promise<AdminActionResult<{ id: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminCatalogDeleteSchema.parse(rawInput);
    const db = getDb();

    const deleted = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: catalogItems.id,
          slug: catalogItems.slug,
          title: catalogItems.title,
          contentType: catalogItems.contentType,
        })
        .from(catalogItems)
        .where(eq(catalogItems.id, input.id))
        .limit(1);

      if (!existing) return { error: "NOT_FOUND" as const };
      if (existing.slug !== input.confirmSlug) {
        return { error: "SLUG_MISMATCH" as const };
      }

      await tx.delete(catalogItems).where(eq(catalogItems.id, input.id));

      await recordAuditLog(tx, {
        actor: session.user,
        action: "catalog.delete",
        entityType: "catalog_item",
        entityId: existing.id,
        summary: `Permanently deleted "${existing.title}" (${existing.slug}).`,
        metadata: { slug: existing.slug, contentType: existing.contentType },
      });

      return { id: existing.id, title: existing.title };
    });

    if ("error" in deleted) {
      return deleted.error === "NOT_FOUND"
        ? { ok: false, code: "NOT_FOUND", error: "Catalog entry was not found." }
        : {
            ok: false,
            code: "CONFIRMATION_MISMATCH",
            error: "Confirmation slug did not match the catalog entry slug.",
          };
    }

    revalidateCatalogSurface();
    return {
      ok: true,
      data: { id: deleted.id },
      message: `Deleted "${deleted.title}".`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function bulkUpdateCatalogStatusAction(
  rawInput: unknown,
): Promise<AdminActionResult<{ updatedCount: number }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminBulkStatusSchema.parse(rawInput);
    const db = getDb();
    const now = new Date();

    const updatedCount = await db.transaction(async (tx) => {
      const updated = await tx
        .update(catalogItems)
        .set({
          status: input.status,
          publishedAt: input.status === "PUBLISHED" ? now : undefined,
          archivedAt: input.status === "ARCHIVED" ? now : null,
          updatedBy: session.user.id,
          updatedAt: now,
        })
        .where(inArray(catalogItems.id, input.ids))
        .returning({ id: catalogItems.id });

      await recordAuditLog(tx, {
        actor: session.user,
        action: "catalog.bulk_status",
        entityType: "catalog_item",
        entityId: `batch:${updated.length}`,
        summary: `Bulk updated ${updated.length} catalog item(s) to ${input.status}.`,
        metadata: {
          status: input.status,
          count: updated.length,
          ids: updated.slice(0, 25).map((r) => r.id),
        },
      });

      return updated.length;
    });

    revalidateCatalogSurface();
    return {
      ok: true,
      data: { updatedCount },
      message: `Updated ${updatedCount} item(s) to ${input.status}.`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function bulkAssignCatalogCategoryAction(
  rawInput: unknown,
): Promise<AdminActionResult<{ updatedCount: number }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminBulkCategorySchema.parse(rawInput);
    const db = getDb();

    const result = await db.transaction(async (tx) => {
      const [category] = await tx
        .select({ id: categories.id, name: categories.name, slug: categories.slug })
        .from(categories)
        .where(eq(categories.id, input.categoryId))
        .limit(1);

      if (!category) return null;

      if (input.mode === "replace") {
        await tx
          .delete(catalogItemCategories)
          .where(inArray(catalogItemCategories.catalogItemId, input.ids));
      }

      await tx
        .insert(catalogItemCategories)
        .values(
          input.ids.map((catalogItemId) => ({
            catalogItemId,
            categoryId: input.categoryId,
            isPrimary: input.mode === "replace",
          })),
        )
        .onConflictDoNothing();

      await recordAuditLog(tx, {
        actor: session.user,
        action: "catalog.bulk_category",
        entityType: "catalog_item",
        entityId: `batch:${input.ids.length}`,
        summary: `Assigned category "${category.name}" (${input.mode}) to ${input.ids.length} item(s).`,
        metadata: {
          categorySlug: category.slug,
          mode: input.mode,
          count: input.ids.length,
        },
      });

      return { count: input.ids.length, categoryName: category.name };
    });

    if (!result) {
      return { ok: false, code: "NOT_FOUND", error: "Target category does not exist." };
    }

    revalidateCatalogSurface();
    return {
      ok: true,
      data: { updatedCount: result.count },
      message: `Assigned "${result.categoryName}" to ${result.count} item(s).`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

// ---------------------------------------------------------------------------
// Taxonomy Actions (Categories with cycle check, Tags, Genres, Platforms)
// ---------------------------------------------------------------------------

export async function upsertCategoryAction(
  rawInput: unknown,
): Promise<AdminActionResult<{ id: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminCategoryUpsertSchema.parse(rawInput);
    const db = getDb();
    const now = new Date();

    const result = await db.transaction(async (tx) => {
      const allCats = await tx
        .select({ id: categories.id, parentId: categories.parentId })
        .from(categories);
      const parentMap = new Map(allCats.map((c) => [c.id, c.parentId]));

      if (wouldCreateCategoryCycle(input.id, input.parentId ?? null, parentMap)) {
        return { error: "Invalid parent category: would create a hierarchy cycle or reference a missing parent." as const };
      }

      if (input.id) {
        const [row] = await tx
          .update(categories)
          .set({
            name: input.name,
            slug: input.slug,
            description: input.description,
            icon: input.icon,
            groupName: input.groupName,
            accent: input.accent,
            href: input.href,
            parentId: input.parentId ?? null,
            displayOrder: input.displayOrder,
            isActive: input.isActive,
            updatedAt: now,
          })
          .where(eq(categories.id, input.id))
          .returning({ id: categories.id });

        if (!row) return { error: "Category not found." as const };

        await recordAuditLog(tx, {
          actor: session.user,
          action: "category.update",
          entityType: "category",
          entityId: row.id,
          summary: `Updated category "${input.name}" (${input.slug}).`,
          metadata: { slug: input.slug, parentId: input.parentId ?? null },
        });
        return { id: row.id };
      }

      const [row] = await tx
        .insert(categories)
        .values({
          name: input.name,
          slug: input.slug,
          description: input.description,
          icon: input.icon,
          groupName: input.groupName,
          accent: input.accent,
          href: input.href,
          parentId: input.parentId ?? null,
          displayOrder: input.displayOrder,
          isActive: input.isActive,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: categories.id });

      if (!row) throw new Error("Category insert returned no row.");

      await recordAuditLog(tx, {
        actor: session.user,
        action: "category.create",
        entityType: "category",
        entityId: row.id,
        summary: `Created category "${input.name}" (${input.slug}).`,
        metadata: { slug: input.slug, parentId: input.parentId ?? null },
      });
      return { id: row.id };
    });

    if ("error" in result) {
      return { ok: false, code: "INVALID_HIERARCHY", error: result.error ?? "Invalid category hierarchy." };
    }

    revalidatePath("/admin/taxonomy");
    revalidatePath("/admin");
    revalidatePath("/categories");
    updateTag("catalog-search");
    return { ok: true, data: { id: result.id }, message: `Saved category "${input.name}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteCategoryAction(rawInput: unknown): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const { id } = adminEntityIdSchema.parse(rawInput);
    const db = getDb();

    const deleted = await db.transaction(async (tx) => {
      const [row] = await tx
        .delete(categories)
        .where(eq(categories.id, id))
        .returning({ id: categories.id, name: categories.name, slug: categories.slug });
      if (!row) return null;

      await recordAuditLog(tx, {
        actor: session.user,
        action: "category.delete",
        entityType: "category",
        entityId: row.id,
        summary: `Deleted category "${row.name}" (${row.slug}).`,
        metadata: { slug: row.slug },
      });
      return row;
    });

    if (!deleted) return { ok: false, code: "NOT_FOUND", error: "Category not found." };
    revalidatePath("/admin/taxonomy");
    revalidatePath("/categories");
    updateTag("catalog-search");
    return { ok: true, data: undefined, message: `Deleted category "${deleted.name}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function upsertTagAction(rawInput: unknown): Promise<AdminActionResult<{ id: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminTagUpsertSchema.parse(rawInput);
    const db = getDb();

    const row = await db.transaction(async (tx) => {
      if (input.id) {
        const [updated] = await tx
          .update(tags)
          .set({ name: input.name, slug: input.slug, description: input.description ?? null })
          .where(eq(tags.id, input.id))
          .returning({ id: tags.id });
        if (!updated) return null;
        await recordAuditLog(tx, {
          actor: session.user,
          action: "tag.update",
          entityType: "tag",
          entityId: updated.id,
          summary: `Updated tag "${input.name}" (${input.slug}).`,
        });
        return updated;
      }
      const [created] = await tx
        .insert(tags)
        .values({ name: input.name, slug: input.slug, description: input.description ?? null })
        .returning({ id: tags.id });
      if (!created) throw new Error("Tag insert returned no row.");
      await recordAuditLog(tx, {
        actor: session.user,
        action: "tag.create",
        entityType: "tag",
        entityId: created.id,
        summary: `Created tag "${input.name}" (${input.slug}).`,
      });
      return created;
    });

    if (!row) return { ok: false, code: "NOT_FOUND", error: "Tag not found." };
    revalidatePath("/admin/taxonomy");
    return { ok: true, data: row, message: `Saved tag "${input.name}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteTagAction(rawInput: unknown): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const { id } = adminEntityIdSchema.parse(rawInput);
    const db = getDb();
    const deleted = await db.transaction(async (tx) => {
      const [row] = await tx.delete(tags).where(eq(tags.id, id)).returning();
      if (!row) return null;
      await recordAuditLog(tx, {
        actor: session.user,
        action: "tag.delete",
        entityType: "tag",
        entityId: row.id,
        summary: `Deleted tag "${row.name}" (${row.slug}).`,
      });
      return row;
    });
    if (!deleted) return { ok: false, code: "NOT_FOUND", error: "Tag not found." };
    revalidatePath("/admin/taxonomy");
    return { ok: true, data: undefined, message: `Deleted tag "${deleted.name}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function upsertGenreAction(rawInput: unknown): Promise<AdminActionResult<{ id: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminGenreUpsertSchema.parse(rawInput);
    const db = getDb();

    const row = await db.transaction(async (tx) => {
      if (input.id) {
        const [updated] = await tx
          .update(genres)
          .set({ name: input.name, slug: input.slug, description: input.description ?? null })
          .where(eq(genres.id, input.id))
          .returning({ id: genres.id });
        if (!updated) return null;
        await recordAuditLog(tx, {
          actor: session.user,
          action: "genre.update",
          entityType: "genre",
          entityId: updated.id,
          summary: `Updated genre "${input.name}" (${input.slug}).`,
        });
        return updated;
      }
      const [created] = await tx
        .insert(genres)
        .values({ name: input.name, slug: input.slug, description: input.description ?? null })
        .returning({ id: genres.id });
      if (!created) throw new Error("Genre insert returned no row.");
      await recordAuditLog(tx, {
        actor: session.user,
        action: "genre.create",
        entityType: "genre",
        entityId: created.id,
        summary: `Created genre "${input.name}" (${input.slug}).`,
      });
      return created;
    });

    if (!row) return { ok: false, code: "NOT_FOUND", error: "Genre not found." };
    revalidatePath("/admin/taxonomy");
    return { ok: true, data: row, message: `Saved genre "${input.name}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteGenreAction(rawInput: unknown): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const { id } = adminEntityIdSchema.parse(rawInput);
    const db = getDb();
    const deleted = await db.transaction(async (tx) => {
      const [row] = await tx.delete(genres).where(eq(genres.id, id)).returning();
      if (!row) return null;
      await recordAuditLog(tx, {
        actor: session.user,
        action: "genre.delete",
        entityType: "genre",
        entityId: row.id,
        summary: `Deleted genre "${row.name}" (${row.slug}).`,
      });
      return row;
    });
    if (!deleted) return { ok: false, code: "NOT_FOUND", error: "Genre not found." };
    revalidatePath("/admin/taxonomy");
    return { ok: true, data: undefined, message: `Deleted genre "${deleted.name}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function upsertPlatformAction(rawInput: unknown): Promise<AdminActionResult<{ id: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminPlatformUpsertSchema.parse(rawInput);
    const db = getDb();
    const now = new Date();

    const row = await db.transaction(async (tx) => {
      if (input.id) {
        const [updated] = await tx
          .update(platforms)
          .set({
            name: input.name,
            slug: input.slug,
            platformType: input.platformType,
            description: input.description ?? null,
            updatedAt: now,
          })
          .where(eq(platforms.id, input.id))
          .returning({ id: platforms.id });
        if (!updated) return null;
        await recordAuditLog(tx, {
          actor: session.user,
          action: "platform.update",
          entityType: "platform",
          entityId: updated.id,
          summary: `Updated platform "${input.name}" (${input.slug}).`,
        });
        return updated;
      }
      const [created] = await tx
        .insert(platforms)
        .values({
          name: input.name,
          slug: input.slug,
          platformType: input.platformType,
          description: input.description ?? null,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: platforms.id });
      if (!created) throw new Error("Platform insert returned no row.");
      await recordAuditLog(tx, {
        actor: session.user,
        action: "platform.create",
        entityType: "platform",
        entityId: created.id,
        summary: `Created platform "${input.name}" (${input.slug}).`,
      });
      return created;
    });

    if (!row) return { ok: false, code: "NOT_FOUND", error: "Platform not found." };
    revalidatePath("/admin/taxonomy");
    return { ok: true, data: row, message: `Saved platform "${input.name}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deletePlatformAction(rawInput: unknown): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const { id } = adminEntityIdSchema.parse(rawInput);
    const db = getDb();
    const deleted = await db.transaction(async (tx) => {
      const [row] = await tx.delete(platforms).where(eq(platforms.id, id)).returning();
      if (!row) return null;
      await recordAuditLog(tx, {
        actor: session.user,
        action: "platform.delete",
        entityType: "platform",
        entityId: row.id,
        summary: `Deleted platform "${row.name}" (${row.slug}).`,
      });
      return row;
    });
    if (!deleted) return { ok: false, code: "NOT_FOUND", error: "Platform not found." };
    revalidatePath("/admin/taxonomy");
    return { ok: true, data: undefined, message: `Deleted platform "${deleted.name}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

// ---------------------------------------------------------------------------
// Collections Actions (Create/Edit/Publish/Unpublish/Items/Reorder)
// ---------------------------------------------------------------------------

export async function upsertCollectionAction(rawInput: unknown): Promise<AdminActionResult<{ id: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminCollectionUpsertSchema.parse(rawInput);
    const db = getDb();
    const now = new Date();

    const row = await db.transaction(async (tx) => {
      if (input.id) {
        const [existing] = await tx
          .select({ publishedAt: collections.publishedAt })
          .from(collections)
          .where(eq(collections.id, input.id))
          .limit(1);
        if (!existing) return null;

        const [updated] = await tx
          .update(collections)
          .set({
            title: input.title,
            slug: input.slug,
            description: input.description,
            categoryLabel: input.categoryLabel,
            realm: input.realm,
            coverImageUrl: input.coverImageUrl ?? null,
            coverAlt: input.coverAlt ?? null,
            accent: input.accent,
            focusTags: input.focusTags,
            targetHref: input.targetHref,
            status: input.status,
            displayOrder: input.displayOrder,
            publishedAt:
              input.status === "PUBLISHED" ? (existing.publishedAt ?? now) : existing.publishedAt,
            updatedBy: session.user.id,
            updatedAt: now,
          })
          .where(eq(collections.id, input.id))
          .returning({ id: collections.id });
        if (!updated) return null;

        await recordAuditLog(tx, {
          actor: session.user,
          action: "collection.update",
          entityType: "collection",
          entityId: updated.id,
          summary: `Updated collection "${input.title}" (${input.slug}).`,
          metadata: { slug: input.slug, status: input.status },
        });
        return updated;
      }

      const [created] = await tx
        .insert(collections)
        .values({
          title: input.title,
          slug: input.slug,
          description: input.description,
          categoryLabel: input.categoryLabel,
          realm: input.realm,
          coverImageUrl: input.coverImageUrl ?? null,
          coverAlt: input.coverAlt ?? null,
          accent: input.accent,
          focusTags: input.focusTags,
          targetHref: input.targetHref,
          status: input.status,
          displayOrder: input.displayOrder,
          isFixture: false,
          publishedAt: input.status === "PUBLISHED" ? now : null,
          createdBy: session.user.id,
          updatedBy: session.user.id,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: collections.id });
      if (!created) throw new Error("Collection insert returned no row.");

      await recordAuditLog(tx, {
        actor: session.user,
        action: "collection.create",
        entityType: "collection",
        entityId: created.id,
        summary: `Created collection "${input.title}" (${input.slug}).`,
        metadata: { slug: input.slug, status: input.status },
      });
      return created;
    });

    if (!row) return { ok: false, code: "NOT_FOUND", error: "Collection not found." };
    revalidatePath("/admin/collections");
    revalidatePath("/admin");
    revalidatePath("/collections");
    updateTag("catalog-search");
    return { ok: true, data: row, message: `Saved collection "${input.title}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function addItemToCollectionAction(rawInput: unknown): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminCollectionItemMutationSchema.parse(rawInput);
    const db = getDb();

    await db.transaction(async (tx) => {
      const existing = await tx
        .select({ order: collectionItems.displayOrder })
        .from(collectionItems)
        .where(eq(collectionItems.collectionId, input.collectionId));

      const nextOrder = existing.reduce((max, row) => Math.max(max, row.order), -1) + 1;

      await tx
        .insert(collectionItems)
        .values({
          collectionId: input.collectionId,
          catalogItemId: input.catalogItemId,
          displayOrder: nextOrder,
        })
        .onConflictDoNothing();

      await recordAuditLog(tx, {
        actor: session.user,
        action: "collection.add_item",
        entityType: "collection",
        entityId: input.collectionId,
        summary: `Added catalog item to collection.`,
        metadata: { catalogItemId: input.catalogItemId, displayOrder: nextOrder },
      });
    });

    revalidatePath("/admin/collections");
    revalidatePath("/collections");
    return { ok: true, data: undefined, message: "Added item to collection." };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function removeItemFromCollectionAction(rawInput: unknown): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminCollectionItemMutationSchema.parse(rawInput);
    const db = getDb();

    await db.transaction(async (tx) => {
      await tx
        .delete(collectionItems)
        .where(
          and(
            eq(collectionItems.collectionId, input.collectionId),
            eq(collectionItems.catalogItemId, input.catalogItemId),
          ),
        );

      await recordAuditLog(tx, {
        actor: session.user,
        action: "collection.remove_item",
        entityType: "collection",
        entityId: input.collectionId,
        summary: `Removed catalog item from collection.`,
        metadata: { catalogItemId: input.catalogItemId },
      });
    });

    revalidatePath("/admin/collections");
    revalidatePath("/collections");
    return { ok: true, data: undefined, message: "Removed item from collection." };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function reorderCollectionItemsAction(rawInput: unknown): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminCollectionReorderSchema.parse(rawInput);
    const db = getDb();

    await db.transaction(async (tx) => {
      for (let i = 0; i < input.orderedItemIds.length; i++) {
        const catalogItemId = input.orderedItemIds[i];
        if (!catalogItemId) continue;
        await tx
          .update(collectionItems)
          .set({ displayOrder: i })
          .where(
            and(
              eq(collectionItems.collectionId, input.collectionId),
              eq(collectionItems.catalogItemId, catalogItemId),
            ),
          );
      }

      await recordAuditLog(tx, {
        actor: session.user,
        action: "collection.reorder",
        entityType: "collection",
        entityId: input.collectionId,
        summary: `Reordered ${input.orderedItemIds.length} item(s) in collection.`,
        metadata: { itemCount: input.orderedItemIds.length },
      });
    });

    revalidatePath("/admin/collections");
    revalidatePath("/collections");
    return { ok: true, data: undefined, message: "Saved collection order." };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteCollectionAction(rawInput: unknown): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const { id } = adminEntityIdSchema.parse(rawInput);
    const db = getDb();

    const deleted = await db.transaction(async (tx) => {
      const [row] = await tx.delete(collections).where(eq(collections.id, id)).returning();
      if (!row) return null;
      await recordAuditLog(tx, {
        actor: session.user,
        action: "collection.delete",
        entityType: "collection",
        entityId: row.id,
        summary: `Deleted collection "${row.title}" (${row.slug}).`,
      });
      return row;
    });
    if (!deleted) return { ok: false, code: "NOT_FOUND", error: "Collection not found." };
    revalidatePath("/admin/collections");
    revalidatePath("/collections");
    return { ok: true, data: undefined, message: `Deleted collection "${deleted.title}".` };
  } catch (error) {
    return handleActionError(error);
  }
}

// ---------------------------------------------------------------------------
// Editorial Placements Actions (clearly distinguished from measured metrics)
// ---------------------------------------------------------------------------

export async function upsertEditorialPlacementAction(
  rawInput: unknown,
): Promise<AdminActionResult<{ id: string }>> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminEditorialUpsertSchema.parse(rawInput);
    const db = getDb();
    const now = new Date();

    const row = await db.transaction(async (tx) => {
      if (input.id) {
        const [updated] = await tx
          .update(editorialPlacements)
          .set({
            sectionKey: input.sectionKey,
            catalogItemId: input.catalogItemId ?? null,
            collectionId: input.collectionId ?? null,
            titleOverride: input.titleOverride ?? null,
            summaryOverride: input.summaryOverride ?? null,
            isEditorialCuration: true,
            displayOrder: input.displayOrder,
            isActive: input.isActive,
            startsAt: input.startsAt ?? null,
            endsAt: input.endsAt ?? null,
            updatedBy: session.user.id,
            updatedAt: now,
          })
          .where(eq(editorialPlacements.id, input.id))
          .returning({ id: editorialPlacements.id });

        if (!updated) return null;
        await recordAuditLog(tx, {
          actor: session.user,
          action: "editorial.update",
          entityType: "editorial_placement",
          entityId: updated.id,
          summary: `Updated editorial placement in ${input.sectionKey}.`,
          metadata: { sectionKey: input.sectionKey, isActive: input.isActive },
        });
        return updated;
      }

      const [created] = await tx
        .insert(editorialPlacements)
        .values({
          sectionKey: input.sectionKey,
          catalogItemId: input.catalogItemId ?? null,
          collectionId: input.collectionId ?? null,
          titleOverride: input.titleOverride ?? null,
          summaryOverride: input.summaryOverride ?? null,
          isEditorialCuration: true,
          displayOrder: input.displayOrder,
          isActive: input.isActive,
          startsAt: input.startsAt ?? null,
          endsAt: input.endsAt ?? null,
          createdBy: session.user.id,
          updatedBy: session.user.id,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: editorialPlacements.id });
      if (!created) throw new Error("Editorial placement insert returned no row.");

      await recordAuditLog(tx, {
        actor: session.user,
        action: "editorial.create",
        entityType: "editorial_placement",
        entityId: created.id,
        summary: `Added editorial placement to ${input.sectionKey}.`,
        metadata: { sectionKey: input.sectionKey, isActive: input.isActive },
      });
      return created;
    });

    if (!row) return { ok: false, code: "NOT_FOUND", error: "Placement not found." };
    revalidatePath("/admin/editorial");
    revalidatePath("/admin");
    revalidatePath("/");
    revalidatePath("/trending");
    updateTag("catalog-search");
    return { ok: true, data: row, message: "Saved editorial placement." };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function reorderEditorialPlacementsAction(
  rawInput: unknown,
): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const input = adminEditorialReorderSchema.parse(rawInput);
    const db = getDb();

    await db.transaction(async (tx) => {
      for (let i = 0; i < input.orderedPlacementIds.length; i++) {
        const placementId = input.orderedPlacementIds[i];
        if (!placementId) continue;
        await tx
          .update(editorialPlacements)
          .set({ displayOrder: i, updatedBy: session.user.id, updatedAt: new Date() })
          .where(
            and(
              eq(editorialPlacements.id, placementId),
              eq(editorialPlacements.sectionKey, input.sectionKey),
            ),
          );
      }

      await recordAuditLog(tx, {
        actor: session.user,
        action: "editorial.reorder",
        entityType: "editorial_placement",
        entityId: input.sectionKey,
        summary: `Reordered ${input.orderedPlacementIds.length} editorial placement(s) in ${input.sectionKey}.`,
      });
    });

    revalidatePath("/admin/editorial");
    revalidatePath("/");
    revalidatePath("/trending");
    updateTag("catalog-search");
    return { ok: true, data: undefined, message: "Saved editorial section order." };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteEditorialPlacementAction(
  rawInput: unknown,
): Promise<AdminActionResult> {
  try {
    const session = await requireAdminActionSession("catalog:manage");
    const { id } = adminEntityIdSchema.parse(rawInput);
    const db = getDb();

    const deleted = await db.transaction(async (tx) => {
      const [row] = await tx
        .delete(editorialPlacements)
        .where(eq(editorialPlacements.id, id))
        .returning();
      if (!row) return null;

      await recordAuditLog(tx, {
        actor: session.user,
        action: "editorial.delete",
        entityType: "editorial_placement",
        entityId: row.id,
        summary: `Removed editorial placement from ${row.sectionKey}.`,
      });
      return row;
    });

    if (!deleted) return { ok: false, code: "NOT_FOUND", error: "Placement not found." };
    revalidatePath("/admin/editorial");
    revalidatePath("/");
    revalidatePath("/trending");
    updateTag("catalog-search");
    return { ok: true, data: undefined, message: "Removed editorial placement." };
  } catch (error) {
    return handleActionError(error);
  }
}
