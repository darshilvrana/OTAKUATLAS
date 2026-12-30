import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { loadUserPreferenceProfile } from "@/db/queries/recommendations";
import { userPreferences } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth/session";
import { userPreferencesInputSchema } from "@/lib/validation/recommendations";
import { z } from "zod";

export const dynamic = "force-dynamic";

function handleError(error: unknown) {
  if (error instanceof AuthError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.status },
    );
  }
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: error.issues[0]?.message ?? "Invalid payload." },
      { status: 400 },
    );
  }
  const safe = sanitizeDbError(error);
  console.error("[api:account:preferences]", safe.code, safe.message);
  return NextResponse.json(
    { error: safe.isUnavailable ? "DB_UNAVAILABLE" : "INTERNAL_ERROR" },
    { status: safe.isUnavailable ? 503 : 500 },
  );
}

export async function GET() {
  try {
    const session = await requireAuth();
    const prefs = await loadUserPreferenceProfile(getDb(), session.user.id);
    return NextResponse.json({ preferences: prefs });
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const input = userPreferencesInputSchema.parse(body);

    await getDb()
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

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE() {
  try {
    const session = await requireAuth();
    await getDb()
      .delete(userPreferences)
      .where(eq(userPreferences.userId, session.user.id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
