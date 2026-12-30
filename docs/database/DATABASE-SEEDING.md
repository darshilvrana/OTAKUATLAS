# Database Seeding

The Phase 6 seed system lives under `src/db/seed/`:

- `fixtures.ts`: Pure typed fixture builders derived directly from `src/lib/data/directory.ts` (`ALL_CATEGORIES`, `DIRECTORY_LISTINGS`, `DIRECTORY_COLLECTIONS`).
- `index.ts`: Idempotent CLI runner executed with `npm run db:seed` (`tsx src/db/seed/index.ts`).

## 1. Honesty & Fixture Rules

- Every seeded catalog item and collection sets `is_fixture = true`.
- Every seeded catalog item stays `verification_status = 'ILLUSTRATIVE'` (never elevated to `VERIFIED`).
- External URLs (`official_website_url`, `primary_external_url`), `release_date`, `publication_date`, ratings, and popularity statistics remain strictly `null`.
- All artwork references reuse existing original local assets under `/images/`.

## 2. Seeded Fixture Counts

Derived from the canonical Phase 3 datasets:
- **22** General (SFW) categories
- **7** platforms (`Android`, `Browser`, `Console`, `E-Reader`, `iOS`, `PC`, `Web`)
- **8** game genres
- Descriptive tags extracted from fixture `features`
- **28** illustrative catalog items (Anime, Manga, Novels, Games)
- **8** illustrative collection concepts + membership links
- **7** editorial placement slots (marked `is_editorial_curation = true`)

## 3. Idempotency & Safety Guardrails

- Uses `onConflictDoUpdate` on lookup/catalog/collection slugs and `onConflictDoNothing` on junction tables so running `npm run db:seed` repeatedly produces zero duplicates.
- Checks existing editorial placement rows before inserting so repeated runs stay idempotent.
- Refuses to execute when `DATABASE_URL` is missing.
- **Refuses to execute when `NODE_ENV=production`** unless `ALLOW_FIXTURE_SEED=true` is explicitly provided.
- Never runs destructive `TRUNCATE` or `DELETE` statements against unrelated data.

*(Status as of Phase 6: fixture validation and slug/referential integrity passed via `npm test`; execution against a live PostgreSQL server has not run yet due to missing local/cloud database infrastructure.)*
