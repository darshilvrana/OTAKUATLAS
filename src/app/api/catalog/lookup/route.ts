import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { listPublishedCatalogItemsByIdsOrSlugs } from "@/db/queries/catalog";
import { isDatabaseConfigured } from "@/lib/config/env";
import { DIRECTORY_LISTINGS } from "@/lib/data/directory";
import { mapCatalogItemToDirectoryListing } from "@/server/catalog/data-source";

export const dynamic = "force-dynamic";

const idPattern = /^[a-z0-9][a-z0-9_-]{0,120}$/i;
const lookupQuerySchema = z.object({
  ids: z.string().min(1).max(4000),
});

/**
 * Read-only lookup returning published directory entries matching requested IDs
 * or slugs (used by `/bookmarks` browser-local preview so the full catalog JSON
 * is never bundled into client JavaScript, and ready for Neon DB without any
 * 100-row slice limit).
 */
export async function GET(request: NextRequest) {
  const rawIds = request.nextUrl.searchParams.get("ids");
  const parsed = lookupQuerySchema.safeParse({ ids: rawIds ?? "" });
  if (!parsed.success) {
    return NextResponse.json({ items: [] }, { status: 200 });
  }

  const wantedList = Array.from(
    new Set(
      parsed.data.ids
        .split(",")
        .map((s) => s.trim())
        .filter((s) => idPattern.test(s)),
    ),
  ).slice(0, 100);

  if (wantedList.length === 0) {
    return NextResponse.json({ items: [] }, { status: 200 });
  }

  if (isDatabaseConfigured()) {
    try {
      const rows = await listPublishedCatalogItemsByIdsOrSlugs(getDb(), wantedList);
      return NextResponse.json(
        { source: "database", items: rows.map(mapCatalogItemToDirectoryListing) },
        {
          status: 200,
          headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" },
        },
      );
    } catch (error) {
      const safe = sanitizeDbError(error);
      console.error("[catalog:lookup] DB lookup failed:", safe.code, safe.message);
      return NextResponse.json(
        { source: "error", error: "Lookup temporarily unavailable.", items: [] },
        { status: 503 },
      );
    }
  }

  const wanted = new Set(wantedList);
  const items = DIRECTORY_LISTINGS.filter(
    (item) => wanted.has(item.id) || wanted.has(item.slug),
  );
  return NextResponse.json(
    { source: "preview", items },
    {
      status: 200,
      headers: { "Cache-Control": "public, max-age=60" },
    },
  );
}
