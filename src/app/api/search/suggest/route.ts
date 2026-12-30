import { NextResponse, type NextRequest } from "next/server";
import { executeCatalogSuggestions } from "@/server/search/search-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const payload = await executeCatalogSuggestions(q);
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
