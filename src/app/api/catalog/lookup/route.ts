import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { DIRECTORY_LISTINGS } from "@/lib/data/directory";

export const dynamic = "force-dynamic";

const idPattern = /^[a-z0-9][a-z0-9_-]{0,120}$/i;
const lookupQuerySchema = z.object({
  ids: z.string().min(1).max(4000),
});

/**
 * Read-only lookup returning published directory entries matching requested IDs
 * (used by `/bookmarks` browser-local preview so the 1 MB catalog dataset is
 * never bundled into client JavaScript).
 */
export async function GET(request: NextRequest) {
  const rawIds = request.nextUrl.searchParams.get("ids");
  const parsed = lookupQuerySchema.safeParse({ ids: rawIds ?? "" });
  if (!parsed.success) {
    return NextResponse.json({ items: [] }, { status: 200 });
  }

  const wanted = new Set(
    parsed.data.ids
      .split(",")
      .map((s) => s.trim())
      .filter((s) => idPattern.test(s))
      .slice(0, 100),
  );

  if (wanted.size === 0) {
    return NextResponse.json({ items: [] }, { status: 200 });
  }

  const items = DIRECTORY_LISTINGS.filter((item) => wanted.has(item.id));
  return NextResponse.json(
    { items },
    {
      status: 200,
      headers: { "Cache-Control": "public, max-age=60" },
    },
  );
}
