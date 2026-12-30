# Database Architecture

OtakuAtlas (General) uses a **provider-neutral PostgreSQL + Drizzle ORM** backend foundation (`pg.Pool` + `drizzle-orm/node-postgres`).

> **Phase 6 status:** Schema, migrations, repositories, query layer, idempotent development seed, safe server-side fallback, and unit tests are implemented. **No live PostgreSQL instance has been provisioned yet** (no `DATABASE_URL`, local `psql`, or `docker` was present in this environment).

## 1. Layered Design

```text
Next.js Server Components / Route Handlers
                │
                ▼
  src/server/catalog/data-source.ts   ("server-only", DB → preview fallback)
                │
                ▼
  src/db/repositories/*               (validated read/write & transactions)
                │
                ▼
  src/db/queries/*                    (batched M:N hydration, pagination)
                │
                ▼
  src/db/index.ts ("server-only") → src/db/client.ts (singleton pg.Pool)
                │
                ▼
  PostgreSQL (DATABASE_URL, pooled, TLS-aware)
```

## 2. Hosting Provider Options & Trade-offs

No provider has been provisioned or hardcoded. Select based on team budget, region, and serverless runtime:

| Provider | Strengths | Trade-offs |
| :--- | :--- | :--- |
| **Neon** (serverless Postgres) | Scale-to-zero, branching for PR previews, built-in PgBouncer pooling | Cold start latency on free/idle compute |
| **Supabase Postgres** | Managed Postgres + built-in pooler (Supavisor) and dashboard | Easy to accidentally couple auth/storage if not kept isolated |
| **Railway / Render Postgres** | Straightforward always-on Postgres, predictable connection pool | No scale-to-zero; regional pricing |
| **AWS RDS / GCP Cloud SQL** | Mature enterprise backups, VPC isolation, IAM | Higher operational setup & baseline cost |
| **Local PostgreSQL / Docker** | Fast offline dev & integration tests | Requires local installation |

## 3. Connection Pooling & Serverless Safety

- `src/db/client.ts` caches the `pg.Pool` and Drizzle instance on `globalThis` so Next.js HMR reloads and warm serverless invocations reuse connections rather than opening a new pool per request.
- Default `DATABASE_POOL_MAX=5` (conservative for serverless; raise carefully on dedicated Node servers).
- `idleTimeoutMillis: 30_000`, `connectionTimeoutMillis: 5_000`, `allowExitOnIdle: true`.
- TLS is resolved via `DATABASE_SSL_MODE` (`auto` | `require` | `disable`); non-local hosts default to `rejectUnauthorized: true`.

## 4. Product Isolation Boundaries

- **General vs. future 18+:** This schema, database, migrations, and credentials belong strictly to **OtakuAtlas General (SFW)**. Any future 18+ product must use an independent database, role, and deployment.
- **NOVARA independence:** No shared database or runtime coupling with NOVARA, SVC, or PRIMORDIAL GODSPACE.

## 5. Graceful Fallback & Observability

- `isDatabaseConfigured()` prevents DB initialization during builds or environments without `DATABASE_URL`.
- `src/server/catalog/data-source.ts` returns `{ source: "database" | "preview", reason?, data }` so pages render cleanly without crashing when PostgreSQL is unprovisioned or temporarily unreachable.
- `GET /api/health` exposes **only** `{ configured: boolean, status: "not_configured" | "ok" | "unavailable" }` — never connection URIs, SQL errors, or stack traces.
- `sanitizeDbError()` redacts PostgreSQL URLs and credential parameters before logging server-side.

## 6. Future Extension Points (Out of Scope in Phase 6)

- Future `users` table (referenced by nullable `created_by` / `updated_by` UUID columns already present).
- Optional accounts, synced bookmarks, user collections, reviews/ratings, submissions & moderation queue, `availability_checks`, full-text / `pg_trgm` search indexes, and measured trending telemetry.
