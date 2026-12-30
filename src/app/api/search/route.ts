import { NextResponse, type NextRequest } from "next/server";
import { parseSearchParams } from "@/lib/search/params";
import { executeCatalogSearch } from "@/server/search/search-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const raw: Record<string, string | undefined> = {};
  for (const key of [
    "q",
    "type",
    "category",
    "genre",
    "tag",
    "platform",
    "pricing",
    "registration",
    "playMode",
    "dateFrom",
    "dateTo",
    "sort",
    "page",
    "pageSize",
  ]) {
    const val = sp.get(key);
    if (val !== null) raw[key] = val;
  }

  const parsed = parseSearchParams(raw);
  const payload = await executeCatalogSearch(parsed);
  return NextResponse.json(payload, {
    status: payload.source === "error" ? 503 : 200,
    headers: {
      "Cache-Control":
        payload.source === "database"
          ? "public, s-maxage=30, stale-while-revalidate=60"
          : "no-store",
    },
  });
}
