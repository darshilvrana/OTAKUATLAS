# Search & Discovery Architecture (Phase 9)

OtakuAtlas (General) implements **database-backed full-text search, combined filtering, sorting, suggestions, pagination, and shareable URL state** while strictly isolating public queries to `status = 'PUBLISHED'` records.

## 1. PostgreSQL Full-Text Search & Indexes

Migration: `drizzle/migrations/0003_search_indexes.sql`.

| Index | Type | Purpose |
| :--- | :--- | :--- |
| `catalog_items_fts_gin_idx` | `GIN` | `to_tsvector('english', title || slug || subcategory || short_description || description)` |
| `catalog_items_alt_titles_gin_idx` | `GIN` | `alternative_titles` (`text[]`) lookups |
| `catalog_items_updated_at_idx` | `B-tree` | `Recently Updated` chronological sorting |
| `catalog_items_published_only_idx` | Partial `B-tree` | Published-only sorting (`WHERE status = 'PUBLISHED'`) |

### Optional `pg_trgm` Fuzzy Trigram Enhancement

`0003_search_indexes.sql` intentionally does **not** run `CREATE EXTENSION pg_trgm` so migrations succeed on locked-down managed PostgreSQL instances lacking `SUPERUSER` privileges. When running on a host where `pg_trgm` is permitted, optionally run:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS catalog_items_title_trgm_idx
  ON catalog_items USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS catalog_items_slug_trgm_idx
  ON catalog_items USING gin (slug gin_trgm_ops);
```

When `pg_trgm` is absent, PostgreSQL queries fall back cleanly to weighted `ts_rank_cd` FTS + prefix `to_tsquery` + escaped `ILIKE` matching across titles, alternative titles (`unnest`), slugs, descriptions, categories, genres, tags, and platforms. Preview mode (`DATABASE_URL` absent) uses bounded Levenshtein distance (`<= 1` for 4–6 chars, `<= 2` for 7+ chars).

## 2. Query Normalization, Security & Facets

- **Parameter validation (`src/lib/search/params.ts`):** All URL/API params pass through Zod (`q` capped at 100 chars, control chars stripped, `page` `1..500`, `pageSize` `1..48`). Malformed params are safely dropped rather than throwing 500s.
- **SQL injection safety:** Parameterized Drizzle ORM queries only; LIKE wildcards escaped via `escapeLikePattern()`; prefix `to_tsquery` built strictly from alphanumeric tokens (`buildSafePrefixTsQuery()`).
- **Published-only restriction:** Every public query enforces `catalog_items.status = 'PUBLISHED'` and `categories.is_active = true`. Draft/archived records are never leaked.
- **Zero N+1 hydration:** Results hydrate categories, platforms, tags, and genres in 4 fixed batched `inArray` queries.
- **Meaningful facets only:** Facet dropdowns compute real counts from published items and render **only** when more than 1 option exists.

## 3. Caching & Cache Invalidation

- `src/server/search/search-service.ts` wraps database search and autocomplete in Next.js `unstable_cache` with `revalidate: 60` and tag `catalog-search`.
- Admin mutations in `src/app/admin/actions.ts` call Next.js 16 `updateTag("catalog-search")` (immediately expiring cached reads after catalog/category/collection/editorial mutations so published edits reflect without redeploying).

## 4. Strict 3-State Fallback Semantics

| State | Behavior |
| :--- | :--- |
| **`DATABASE_URL` not configured** | Returns `source: "preview"` using the illustrative preview dataset with an explicit notice banner. No dates or popularity metrics are invented. |
| **DB configured, 0 published records** | Returns `source: "database"`, `items: []`, `total: 0`. Renders a genuine empty state — **never** substitutes preview records. |
| **DB configured, connection/query error** | Returns `source: "error"` (HTTP `503` on API routes). Renders a safe error state — **never** confused with an empty catalog, never leaks SQL or credentials. |

## 5. Integrated Routes & Entry Points

- **API endpoints:** `GET /api/search`, `GET /api/search/suggest`.
- **Global search UI:** `SearchOverlay`, `CommandMenu` (`src/components/ui/command-menu.tsx`), and `ExploreSearchBar` (`src/components/discovery/explore-search-bar.tsx`) with debounced autocomplete, keyboard navigation (`↑`/`↓`/`Enter`/`Esc`), ARIA combobox/listbox semantics, and local-only clearable recent searches (`src/hooks/use-recent-searches.ts`).
- **Discovery pages (URL-state backed via `UrlCatalogBrowser`):** `/explore`, `/anime`, `/manga`, `/novels`, `/games`, plus strict 3-state integration on `/categories`, `/trending` (explicitly curated `TRENDING_EDITORIAL`), and `/new` (genuine `created_at` / `updated_at` timestamps).

## 6. Verification Status

- Unit & static guard tests (`tests/search/search.test.ts`): normalization, SQL/tsquery escaping, multi-realm search, typo tolerance, combined AND filters, sorting, pagination non-overlap, URL round-trip, invalid param hardening, published-only SQL check, and 3-state error handling.
- Live PostgreSQL execution of `0003_search_indexes.sql`, FTS ranking, alternative-title matching, and unpublished exclusion remain **blocked** until `DATABASE_URL` is provisioned.
