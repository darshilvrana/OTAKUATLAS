# Database Migrations

Migrations are managed with **Drizzle Kit** (`drizzle.config.ts`) and stored as version-controlled SQL under `drizzle/migrations/`.

## 1. Workflow Rules

- **Never** use `drizzle-kit push` as a replacement for production migrations.
- Review generated SQL before committing.
- Never apply destructive migrations (`DROP TABLE`, `DROP COLUMN`, narrowing enums) without an explicit backup, justification, and staged deprecation plan.
- Always test migrations against a disposable local/staging database first.

## 2. Commands

| Command | Purpose | Requires live DB? |
| :--- | :--- | :--- |
| `npm run db:generate -- --name <change>` | Generate SQL migration from `src/db/schema/index.ts` | No |
| `npm run db:migrate` | Apply pending migrations in order | **Yes** (`DATABASE_URL`) |
| `npm run db:studio` | Launch Drizzle Studio browser UI | **Yes** (`DATABASE_URL`) |

## 3. Initial Migration

`drizzle/migrations/0000_initial_schema.sql` establishes all 9 enums, 6 core/lookup tables, 5 composite-PK junction tables, `editorial_placements`, foreign keys, check constraints, and indexes.

*(Status as of Phase 6: generated and version-controlled; **not yet executed** against a live PostgreSQL instance because no database is provisioned in this environment.)*

## 4. Rollback & Recovery Strategy

PostgreSQL DDL changes should follow the **expand → migrate → contract** pattern:
1. Take a snapshot/backup before applying a migration to production.
2. Prefer additive migrations (`ADD COLUMN ... NULL`, `CREATE INDEX`).
3. If an additive migration fails before traffic depends on it, deploy the previous app revision and apply a targeted corrective down-migration written and reviewed manually.
4. For destructive or data-corrupting incidents, restore from the pre-migration snapshot/PITR point into a fresh instance, validate, and swap traffic cleanly.
