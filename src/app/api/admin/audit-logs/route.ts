import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { listAdminAuditLogs } from "@/db/queries/admin";
import { requireAdminActionSession } from "@/lib/auth/admin-access";
import { AuthError } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAdminActionSession("audit:read");
    const params = request.nextUrl.searchParams;
    const db = getDb();
    const result = await listAdminAuditLogs(db, {
      entityType: params.get("entityType") ?? undefined,
      actionPrefix: params.get("actionPrefix") ?? undefined,
      page: params.get("page") ?? 1,
      pageSize: params.get("pageSize") ?? 25,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.status },
      );
    }
    const safe = sanitizeDbError(error);
    console.error("[api:admin:audit-logs]", safe.code, safe.message);
    return NextResponse.json(
      { error: safe.isUnavailable ? "DB_UNAVAILABLE" : "INTERNAL_ERROR" },
      { status: safe.isUnavailable ? 503 : 500 },
    );
  }
}
