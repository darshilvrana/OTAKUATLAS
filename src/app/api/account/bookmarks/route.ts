import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { catalogItems, userBookmarks } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth/session";
import { bookmarkToggleSchema } from "@/lib/validation/recommendations";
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
      { error: "VALIDATION_ERROR", message: "Valid catalogItemId UUID required." },
      { status: 400 },
    );
  }
  const safe = sanitizeDbError(error);
  return NextResponse.json(
    { error: safe.isUnavailable ? "DB_UNAVAILABLE" : "INTERNAL_ERROR" },
    { status: safe.isUnavailable ? 503 : 500 },
  );
}

export async function GET() {
  try {
    const session = await requireAuth();
    const rows = await getDb()
      .select({
        catalogItemId: userBookmarks.catalogItemId,
        createdAt: userBookmarks.createdAt,
      })
      .from(userBookmarks)
      .where(eq(userBookmarks.userId, session.user.id));
    return NextResponse.json({ bookmarks: rows });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const { catalogItemId } = bookmarkToggleSchema.parse(await request.json());
    const db = getDb();

    const [item] = await db
      .select({ id: catalogItems.id })
      .from(catalogItems)
      .where(and(eq(catalogItems.id, catalogItemId), eq(catalogItems.status, "PUBLISHED")))
      .limit(1);
    if (!item) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    await db
      .insert(userBookmarks)
      .values({ userId: session.user.id, catalogItemId })
      .onConflictDoNothing();

    return NextResponse.json({ ok: true, saved: true }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await requireAuth();
    const { catalogItemId } = bookmarkToggleSchema.parse(await request.json());
    await getDb()
      .delete(userBookmarks)
      .where(
        and(
          eq(userBookmarks.userId, session.user.id),
          eq(userBookmarks.catalogItemId, catalogItemId),
        ),
      );
    return NextResponse.json({ ok: true, saved: false });
  } catch (error) {
    return handleError(error);
  }
}
