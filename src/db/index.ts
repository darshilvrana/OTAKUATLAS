import "server-only";
import { sql } from "drizzle-orm";
import { getServerEnv, isDatabaseConfigured } from "@/lib/config/env";
import {
  closeSharedDb,
  getSharedDb,
  type OtakuAtlasDb,
} from "./client";
import { DatabaseUnavailableError, sanitizeDbError } from "./errors";

export * from "./schema";
export { closeSharedDb, type OtakuAtlasDb };

/**
 * Returns the pooled server-only Drizzle database handle.
 * Throws `DatabaseUnavailableError` if `DATABASE_URL` is not configured.
 */
export function getDb(): OtakuAtlasDb {
  if (!isDatabaseConfigured()) {
    throw new DatabaseUnavailableError(
      "PostgreSQL DATABASE_URL is not configured in this environment.",
    );
  }
  const env = getServerEnv();
  if (!env.DATABASE_URL) {
    throw new DatabaseUnavailableError(
      "PostgreSQL DATABASE_URL is missing after environment validation.",
    );
  }

  return getSharedDb({
    connectionString: env.DATABASE_URL,
    max: env.DATABASE_POOL_MAX,
    sslMode: env.DATABASE_SSL_MODE,
  });
}

export type DatabaseHealthStatus = "not_configured" | "ok" | "unavailable";

/**
 * Safe internal database connectivity probe.
 * Returns status only — never exposes connection strings, SQL, or stack traces.
 */
export async function checkDatabaseHealth(): Promise<{
  configured: boolean;
  status: DatabaseHealthStatus;
}> {
  if (!isDatabaseConfigured()) {
    return { configured: false, status: "not_configured" };
  }

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return { configured: true, status: "ok" };
  } catch (error) {
    const safe = sanitizeDbError(error);
    console.error("[db:health] Database probe failed:", safe.code, safe.message);
    return { configured: true, status: "unavailable" };
  }
}
