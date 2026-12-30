-- Phase 9: Real Search & Discovery Indexes
--
-- Notes:
-- - Uses PostgreSQL built-in `to_tsvector('english', ...)` GIN index over scalar
--   text/varchar columns (immutable expression safe across all Postgres hosts).
-- - Adds a GIN index on `alternative_titles` (`text[]`) plus B-tree / partial
--   indexes for sorting and published-only filtering.
-- - Does NOT force `CREATE EXTENSION pg_trgm` so migrations succeed on managed
--   databases lacking SUPERUSER privileges. See docs/database/SEARCH-ARCHITECTURE.md
--   for optional trigram fuzzy-index SQL when `pg_trgm` is available.

CREATE INDEX IF NOT EXISTS "catalog_items_fts_gin_idx"
  ON "catalog_items"
  USING gin (
    to_tsvector(
      'english',
      coalesce("title", '') || ' ' ||
      coalesce("slug", '') || ' ' ||
      coalesce("subcategory", '') || ' ' ||
      coalesce("short_description", '') || ' ' ||
      coalesce("description", '')
    )
  );--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "catalog_items_alt_titles_gin_idx"
  ON "catalog_items"
  USING gin ("alternative_titles");--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "catalog_items_updated_at_idx"
  ON "catalog_items" ("updated_at" DESC);--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "catalog_items_published_only_idx"
  ON "catalog_items" ("published_at" DESC, "title" ASC)
  WHERE "status" = 'PUBLISHED';
