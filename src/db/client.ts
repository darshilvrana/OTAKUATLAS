import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";
import * as schema from "./schema";

export type OtakuAtlasDb = NodePgDatabase<typeof schema>;

declare global {
  var __otakuAtlasPgPool: Pool | undefined;
  var __otakuAtlasDb: OtakuAtlasDb | undefined;
}

export interface DbConnectionOptions {
  connectionString: string;
  max?: number;
  sslMode?: "auto" | "require" | "disable";
}

function resolveSslOption(
  connectionString: string,
  sslMode: "auto" | "require" | "disable",
): PoolConfig["ssl"] {
  if (sslMode === "disable") return false;
  if (sslMode === "require") return { rejectUnauthorized: true };

  // "auto": enable TLS when URL explicitly asks for sslmode or host is non-local.
  try {
    const parsed = new URL(connectionString);
    const param = parsed.searchParams.get("sslmode");
    if (param === "disable") return false;
    if (param === "require" || param === "verify-full" || param === "verify-ca") {
      return { rejectUnauthorized: true };
    }
    const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
    return localHosts.has(parsed.hostname) ? false : { rejectUnauthorized: true };
  } catch {
    return { rejectUnauthorized: true };
  }
}

/**
 * Creates a standalone pooled PostgreSQL Drizzle instance (used by CLI seed
 * scripts or isolated test runners; Next.js runtime code uses the singleton in
 * `src/db/index.ts`).
 */
export function createDbConnection(options: DbConnectionOptions): {
  pool: Pool;
  db: OtakuAtlasDb;
} {
  const pool = new Pool({
    connectionString: options.connectionString,
    max: options.max ?? 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    allowExitOnIdle: true,
    ssl: resolveSslOption(options.connectionString, options.sslMode ?? "auto"),
  });

  const db = drizzle(pool, { schema });
  return { pool, db };
}

/**
 * Returns a process-scoped singleton pooled Drizzle instance suitable for
 * Next.js App Router serverless/Node runtimes and HMR reloads.
 * Never opens a connection eagerly at module import time.
 */
export function getSharedDb(options: DbConnectionOptions): OtakuAtlasDb {
  if (globalThis.__otakuAtlasDb && globalThis.__otakuAtlasPgPool) {
    return globalThis.__otakuAtlasDb;
  }

  const { pool, db } = createDbConnection(options);
  globalThis.__otakuAtlasPgPool = pool;
  globalThis.__otakuAtlasDb = db;
  return db;
}

export async function closeSharedDb(): Promise<void> {
  if (globalThis.__otakuAtlasPgPool) {
    await globalThis.__otakuAtlasPgPool.end();
    globalThis.__otakuAtlasPgPool = undefined;
    globalThis.__otakuAtlasDb = undefined;
  }
}
