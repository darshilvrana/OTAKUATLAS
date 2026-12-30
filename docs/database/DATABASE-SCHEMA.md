# Database Schema

All tables live in PostgreSQL (`public` schema), use **UUID** primary keys (`defaultRandom()`), **`timestamptz`** audit timestamps, and strict `CHECK`, `FOREIGN KEY`, and `UNIQUE` constraints. Defined under `src/db/schema/`.

## 1. Enums (`src/db/schema/enums.ts`)

| Enum | Values |
| :--- | :--- |
| `content_type` | `ANIME`, `MANGA`, `NOVEL`, `GAME` |
| `catalog_status` | `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| `pricing_model` | `FREE`, `PAID`, `FREE_TO_PLAY`, `FREEMIUM`, `SUBSCRIPTION`, `MIXED` |
| `registration_requirement` | `NOT_REQUIRED`, `OPTIONAL`, `REQUIRED` |
| `verification_status` | `ILLUSTRATIVE`, `PENDING`, `VERIFIED`, `NEEDS_REVIEW` |
| `play_mode` | `SINGLE_PLAYER`, `MULTIPLAYER`, `BOTH` |
| `platform_type` | `WEB`, `MOBILE`, `DESKTOP`, `CONSOLE`, `BROWSER`, `E_READER` |
| `collection_status` | `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| `editorial_section` | `FEATURED_DISCOVERIES`, `TRENDING_EDITORIAL`, `NEW_DISCOVERIES`, `CURATED_COLLECTIONS` |

## 2. Core & Lookup Tables

- **`catalog_items`** (`catalog-items.ts`): Central table storing `slug` (unique, kebab-case check), `title` (min length check), `alternative_titles` (`text[]`), `short_description`, `description`, `content_type`, `status`, `pricing_model`, `registration_required`, `play_mode`, `verification_status` (default `ILLUSTRATIVE`), `monogram`, `accent`, `subcategory`, `supported_languages`, `features`, `limitations`, image URLs, external/official URLs (`http(s)` check), `is_fixture`, nullable `release_date` / `publication_date`, `last_checked_at`, `published_at`, `archived_at`, `created_at`, `updated_at`, nullable `created_by` / `updated_by`.
- **`categories`** (`categories.ts`): Hierarchical taxonomy with self-referencing `parent_id` (`ON DELETE SET NULL`) and `CHECK (parent_id IS NULL OR parent_id <> id)` preventing direct self-cycles.
- **`tags`** & **`genres`** (`tags.ts`): Unique slugs and names; genres kept distinct from freeform descriptive tags.
- **`platforms`** (`platforms.ts`): Delivery platforms (`Web`, `Android`, `iOS`, `PC`, `Browser`, `Console`, `E-Reader`) typed by `platform_type`.
- **`collections`** (`collections.ts`): Editorial collections with `status`, `is_fixture`, `display_order`, `focus_tags`, `target_href`, and nullable audit UUIDs.
- **`editorial_placements`** (`editorial.ts`): Homepage curation placements (`section_key`, `is_editorial_curation`, optional `starts_at`/`ends_at` schedule window check, and XOR check ensuring **exactly one** of `catalog_item_id` or `collection_id` is non-null). Explicitly distinguishes editorial picks from measured popularity.

## 3. Many-to-Many Junction Tables

Every junction table enforces a **composite primary key** (preventing duplicates), cascading foreign keys (`ON DELETE CASCADE`), and a secondary index on the inverse FK for efficient lookups:

- `catalog_item_categories` (`catalog_item_id`, `category_id`, `is_primary`)
- `catalog_item_tags` (`catalog_item_id`, `tag_id`)
- `catalog_item_genres` (`catalog_item_id`, `genre_id`)
- `catalog_item_platforms` (`catalog_item_id`, `platform_id`)
- `collection_items` (`collection_id`, `catalog_item_id`, `display_order`, `added_at`)

## 4. Key Indexes

- `catalog_items`: `slug` (unique), `title`, `content_type`, `status`, `(status, content_type, published_at)`, `release_date`, `publication_date`.
- `categories`: `slug` (unique), `parent_id`, `(is_active, display_order)`, `group_name`.
- `collections`: `slug` (unique), `(status, display_order)`, `realm`.
- `editorial_placements`: `(section_key, is_active, display_order)`.
- Future search note: Add `pg_trgm` GIN indexes on `title` / `alternative_titles` and/or a `tsvector` column in Phase 8 when full search lands.

## 5. Authentication & Authorization Tables (Phase 7)

Migration `drizzle/migrations/0001_auth_tables.sql` adds `user_role` and `user_status` enums plus `users`, `sessions`, `accounts`, `verifications`, and `rate_limits` (`src/db/schema/auth.ts`). See [Authentication & Authorization Architecture](../auth/AUTH-ARCHITECTURE.md) for security rules, RBAC matrix, and configuration details.

## 6. Admin Audit Logs (Phase 8)

Migration `drizzle/migrations/0002_admin_audit_logs.sql` adds the append-only `audit_logs` table (`src/db/schema/audit-logs.ts`) linked to `users.id` (`ON DELETE SET NULL`). See [Admin Dashboard & Catalog Management Architecture](../admin/ADMIN-ARCHITECTURE.md).

## 7. Search & Discovery Indexes (Phase 9)

Migration `drizzle/migrations/0003_search_indexes.sql` adds GIN full-text search (`catalog_items_fts_gin_idx`), `alternative_titles` GIN, `updated_at`, and partial `PUBLISHED` indexes. See [Search & Discovery Architecture](SEARCH-ARCHITECTURE.md).

## 8. Recommendations, Preferences & Bookmarks (Phase 10)

Migration `drizzle/migrations/0004_recommendations.sql` adds `user_bookmarks`, `user_preferences`, and `catalog_item_relations` (`src/db/schema/recommendations.ts`). See [Recommendation Engine Architecture](../recommendations/RECOMMENDATION-ARCHITECTURE.md).

## 9. Community, Reviews, Submissions & Moderation (Phase 11)

Migration `drizzle/migrations/0005_community_moderation.sql` adds `catalog_reviews`, `catalog_rating_aggregates`, `catalog_submissions`, `content_reports`, `moderation_actions`, and `user_notifications` (`src/db/schema/community.ts`). See [Community, Reviews, Submissions & Moderation](../community/COMMUNITY-AND-MODERATION.md).
