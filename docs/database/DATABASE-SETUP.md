# Database Setup

## 1. Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```powershell
Copy-Item .env.example .env.local
```

Configure:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/otakuatlas_general?sslmode=require
DATABASE_POOL_MAX=5
DATABASE_SSL_MODE=auto   # auto | require | disable
```

- Never prefix database variables with `NEXT_PUBLIC_`.
- Leaving `DATABASE_URL` unset is completely safe: `next build` and all public pages automatically fall back to illustrative preview mode.

## 2. Local PostgreSQL Options

1. **Docker (recommended once installed):**
   ```bash
   docker run --name otakuatlas-pg -e POSTGRES_USER=otakuatlas -e POSTGRES_PASSWORD=localdev -e POSTGRES_DB=otakuatlas_general -p 5432:5432 -d postgres:16
   ```
   Then set `DATABASE_URL=postgresql://otakuatlas:localdev@localhost:5432/otakuatlas_general?sslmode=disable`.
2. **Native PostgreSQL 16+:** Create database `otakuatlas_general` and a least-privilege role, then point `DATABASE_URL` to it.
3. **Managed Cloud Dev Branch:** Use a separate dev/staging database (e.g., Neon branch) — never test migrations against production.

## 3. Apply Migrations & Seed Locally

```bash
npm run db:migrate
npm run db:seed
```

Inspect tables optionally with:

```bash
npm run db:studio
```

Verify connectivity through the health endpoint while running `npm run dev`:

```text
GET http://localhost:3000/api/health
```

Expected response when connected: `{ "status": "ok", "database": { "configured": true, "status": "ok" } }`.

## 4. Production Deployment Checklist

- Provision an isolated **General-only** PostgreSQL database with TLS enabled (`sslmode=require`).
- Use a least-privilege runtime role (no superuser).
- Enable automated daily backups and point-in-time recovery (PITR) where supported; periodically test restoring into a scratch instance.
- Set `DATABASE_URL` and `DATABASE_POOL_MAX` in the hosting platform's secret store.
- Run `npm run db:migrate` as a controlled release step before serving traffic that expects new columns.
- Keep `ALLOW_FIXTURE_SEED` unset (`false`) in production.
