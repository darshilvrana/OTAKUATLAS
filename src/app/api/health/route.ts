import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/db";
import { SITE_CONFIG } from "@/lib/config/site";

export const dynamic = "force-dynamic";

/**
 * Public readiness endpoint.
 * Reports ONLY safe service & database availability status — never exposes
 * connection strings, SQL queries, credentials, or internal stack traces.
 */
export async function GET() {
  const database = await checkDatabaseHealth();

  return NextResponse.json(
    {
      status: "ok",
      service: `otakuatlas-${SITE_CONFIG.productScope}`,
      database: {
        configured: database.configured,
        status: database.status,
      },
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
