import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { isAuthConfigured } from "@/lib/config/env";
import { getAuth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

function unavailableResponse() {
  return NextResponse.json(
    {
      error: "AUTH_UNAVAILABLE",
      message:
        "Authentication is not configured in this environment. Set DATABASE_URL and AUTH_SECRET (>= 32 chars).",
    },
    { status: 503 },
  );
}

export async function GET(request: Request) {
  if (!isAuthConfigured()) return unavailableResponse();
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request) {
  if (!isAuthConfigured()) return unavailableResponse();
  return toNextJsHandler(getAuth()).POST(request);
}
