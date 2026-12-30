import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { recommendationQuerySchema } from "@/lib/validation/recommendations";
import {
  getHomeRecommendations,
  getSimilarRecommendationsForItem,
} from "@/server/recommendations/recommendation-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const parsed = recommendationQuerySchema.safeParse({
    mode: sp.get("mode") ?? undefined,
    itemId: sp.get("itemId") ?? undefined,
    crossMedium: sp.get("crossMedium") ?? undefined,
    limit: sp.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PARAMS", message: "Invalid recommendation query parameters." },
      { status: 400 },
    );
  }

  if (parsed.data.mode === "similar") {
    if (!parsed.data.itemId) {
      return NextResponse.json(
        { error: "MISSING_ITEM_ID", message: "itemId is required for similar recommendations." },
        { status: 400 },
      );
    }
    const sim = await getSimilarRecommendationsForItem(parsed.data.itemId, {
      crossMedium: parsed.data.crossMedium,
      limit: parsed.data.limit,
    });
    return NextResponse.json(sim, { status: sim.source === "error" ? 503 : 200 });
  }

  const user = await getCurrentUser();
  const bundle = await getHomeRecommendations(user?.id ?? null);
  return NextResponse.json(bundle, {
    status: bundle.source === "error" ? 503 : 200,
    headers: {
      "Cache-Control": bundle.isPersonalized
        ? "private, no-store"
        : "public, s-maxage=60, stale-while-revalidate=120",
    },
  });
}
