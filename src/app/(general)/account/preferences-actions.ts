"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { catalogItems, userBookmarks, userPreferences } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth/session";
import {
  bookmarkToggleSchema,
  userPreferencesInputSchema,
} from "@/lib/validation/recommendations";
import { CATALOG_CACHE_TAG } from "@/server/search/search-service";
import { z } from "zod";

export type PreferenceActionResult<T = undefined> =
  | { ok: true; data: T; message: string }
  | { ok: false; code: string; error: string };

function mapError(error: unknown): PreferenceActionResult<never> {
  if (error instanceof AuthError) {
    return { ok: false, code: error.code, error: error.message };
  }
  if (error instanceof z.ZodError) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      error: error.issues[0]?.message ?? "Invalid preferences payload.",
    };
  }
  const safe = sanitizeDbError(error);
  console.error("[preferences:action]", safe.code, safe.message);
  return {
    ok: false,
    code: safe.isUnavailable ? "DB_UNAVAILABLE" : "ACTION_FAILED",
    error: "Unable to save preferences right now.",
  };
}

export async function saveUserPreferencesAction(
  rawInput: unknown,
): Promise<PreferenceActionResult> {
  try {
    const session = await requireAuth();
    const input = userPreferencesInputSchema.parse(rawInput);
    const db = getDb();

    await db
      .insert(userPreferences)
      .values({
        userId: session.user.id,
        personalizationEnabled: input.personalizationEnabled,
        preferredContentTypes: input.preferredContentTypes,
        preferredCategoryIds: input.preferredCategoryIds,
        preferredGenreIds: input.preferredGenreIds,
        preferredTagIds: input.preferredTagIds,
        preferredPlatformIds: input.preferredPlatformIds,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          personalizationEnabled: input.personalizationEnabled,
          preferredContentTypes: input.preferredContentTypes,
          preferredCategoryIds: input.preferredCategoryIds,
          preferredGenreIds: input.preferredGenreIds,
          preferredTagIds: input.preferredTagIds,
          preferredPlatformIds: input.preferredPlatformIds,
          updatedAt: new Date(),
        },
      });

    revalidatePath("/");
    revalidatePath("/account");
    return {
      ok: true,
      data: undefined,
      message: input.personalizationEnabled
        ? "Recommendation preferences saved."
        : "Personalization disabled — you will see general editorial picks.",
    };
  } catch (error) {
    return mapError(error);
  }
}

export async function clearUserPreferencesAction(): Promise<PreferenceActionResult> {
  try {
    const session = await requireAuth();
    const db = getDb();

    await db
      .delete(userPreferences)
      .where(eq(userPreferences.userId, session.user.id));

    revalidatePath("/");
    revalidatePath("/account");
    return {
      ok: true,
      data: undefined,
      message: "Cleared all explicit recommendation preferences.",
    };
  } catch (error) {
    return mapError(error);
  }
}

export async function toggleServerBookmarkAction(
  rawInput: unknown,
): Promise<PreferenceActionResult<{ saved: boolean }>> {
  try {
    const session = await requireAuth();
    const { catalogItemId } = bookmarkToggleSchema.parse(rawInput);
    const db = getDb();

    const [item] = await db
      .select({ id: catalogItems.id })
      .from(catalogItems)
      .where(
        and(eq(catalogItems.id, catalogItemId), eq(catalogItems.status, "PUBLISHED")),
      )
      .limit(1);

    if (!item) {
      return {
        ok: false,
        code: "NOT_FOUND",
        error: "Published catalog entry not found.",
      };
    }

    const [existing] = await db
      .select({ userId: userBookmarks.userId })
      .from(userBookmarks)
      .where(
        and(
          eq(userBookmarks.userId, session.user.id),
          eq(userBookmarks.catalogItemId, catalogItemId),
        ),
      )
      .limit(1);

    if (existing) {
      await db
        .delete(userBookmarks)
        .where(
          and(
            eq(userBookmarks.userId, session.user.id),
            eq(userBookmarks.catalogItemId, catalogItemId),
          ),
        );
      updateTag(CATALOG_CACHE_TAG);
      revalidatePath("/");
      revalidatePath("/bookmarks");
      return { ok: true, data: { saved: false }, message: "Removed bookmark." };
    }

    await db.insert(userBookmarks).values({
      userId: session.user.id,
      catalogItemId,
    });
    updateTag(CATALOG_CACHE_TAG);
    revalidatePath("/");
    revalidatePath("/bookmarks");
    return { ok: true, data: { saved: true }, message: "Saved bookmark." };
  } catch (error) {
    return mapError(error);
  }
}
