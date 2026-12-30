# Admin Dashboard & Catalog Management Architecture (Phase 8)

The protected `/admin` workspace lets authorized OtakuAtlas administrators manage the General (SFW) discovery directory using the existing Phase 6 PostgreSQL/Drizzle schema and Phase 7 Better Auth + RBAC system.

## 1. Access Control & Permission Model

- **Allowed roles:** Active `ADMIN` and `OWNER` only (via `catalog:manage` and `audit:read` in `src/lib/auth/permissions.ts`).
- **Denied roles:** `USER`, `MODERATOR`, guests, and any `SUSPENDED` / `DISABLED` account.
- **Enforcement layers (fail-closed):**
  1. **Policy helper:** `evaluateAdminAccess()` (`src/lib/auth/admin-policy.ts`).
  2. **Pages:** `requireAdminPageSession()` (`src/lib/auth/admin-access.ts`) runs inside `src/app/admin/layout.tsx` and every `/admin/*` page. Guests redirect to `/login?next=...`; unauthorized roles render a 403 gate without executing admin DB queries; unconfigured environments render an honest setup screen without fake data.
  3. **Server Actions:** Every mutation in `src/app/admin/actions.ts` starts with `await requireAdminActionSession(...)`.
  4. **API routes:** `GET /api/admin/audit-logs` (`audit:read`) and `POST /api/admin/media/upload` (`catalog:manage`) return `401`/`403`/`503` on denial.
  5. **Navigation UX:** The "Admin Studio" link in `UserMenu` is rendered only as a convenience for users holding `catalog:manage`; hiding it is never treated as authorization.

## 2. Routes & Modules

| Route | Purpose |
| :--- | :--- |
| `/admin` | Live PostgreSQL overview KPIs, content-type counts, recent audit log feed, storage status |
| `/admin/catalog` | Searchable, filterable, paginated `catalog_items` table + bulk publish/unpublish/archive/category assignment |
| `/admin/catalog/new` | Create Anime/Manga/Novel/Game entry with type-specific fields (`playMode` for Game, `releaseDate`/`publicationDate`) |
| `/admin/catalog/[id]` | Edit entry, taxonomy relations, Publish/Unpublish/Archive/Restore actions, and slug-confirmed permanent delete |
| `/admin/taxonomy` | Manage hierarchical Categories (multi-hop cycle prevention), Tags, Genres, and Platforms |
| `/admin/collections` | Create/edit/publish/unpublish collections, add/remove catalog items, persist explicit `display_order` |
| `/admin/editorial` | Manage homepage sections (`FEATURED_DISCOVERIES`, `TRENDING_EDITORIAL`, `NEW_DISCOVERIES`, `CURATED_COLLECTIONS`) |
| `/admin/media` | Safe artwork URL validator & upload security policy status |
| `/admin/audit` | Read-only, append-only audit trail viewer with filters & pagination |

## 3. Catalog Lifecycle & Bulk Operations

- **Statuses:** `DRAFT` ↔ `PUBLISHED` ↔ `ARCHIVED` (via `transitionCatalogItemAction`).
- **Timestamps:** First publish sets `published_at`; subsequent unpublish/archive keeps `published_at` history; archive sets `archived_at` and restore clears it.
- **Deletion safeguard:** Permanent deletion (`deleteCatalogItemAction`) requires **both** the UUID and the exact matching entry `slug` confirmed in a modal and re-verified on the server.
- **Bulk operations:** Executed inside a single PostgreSQL transaction with confirmation dialogs and atomic audit log records (`catalog.bulk_status`, `catalog.bulk_category`).

## 4. Audit Logging (`audit_logs`)

- Migration: `drizzle/migrations/0002_admin_audit_logs.sql` (append-only — no `updated_at`, no edit/delete UI or endpoint).
- Records `actor_id` (`ON DELETE SET NULL`), `actor_role`, `actor_label`, `action`, `entity_type`, `entity_id`, `summary`, safe `metadata` JSONB, and `created_at`.
- Every admin mutation writes its audit log inside the **same database transaction**.
- `sanitizeAuditMetadata()` and `sanitizeAuditSummary()` (`src/lib/validation/admin.ts`) strip keys matching `password|secret|token|cookie|authorization|credential|api[-_]?key|hash|dsn` and redact PostgreSQL connection URIs.

## 5. Editorial Transparency

All homepage placements carry `isEditorialCuration = true` (`editorial_placements`). The `TRENDING_EDITORIAL` band is explicitly labeled as curated editorial selection in the Admin Studio and must never be misrepresented as measured traffic or popularity analytics.

## 6. Media Storage Abstraction (`src/lib/storage/media-storage.ts`)

- **Current active mode:** Validated URL mode only (`/images/...` without traversal, or credential-free `http(s)://` URLs; `javascript:`, `data:`, `blob:`, `file:` blocked).
- **Upload endpoint (`POST /api/admin/media/upload`):** Enforces `catalog:manage`, raster MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/avif` — **SVG blocked**), and `5 MiB` max size. Returns `501 STORAGE_UNCONFIGURED` cleanly instead of writing to ephemeral serverless filesystem storage.
- **Future integration:** Wire an S3-compatible provider (e.g., Cloudflare R2 / AWS S3 / GCS) behind `getMediaStorageProvider()` and add signed URL or CDN domain allowlists to `next.config.ts`.

## 7. Security Protections

- Strict `.strict()` Zod schemas block mass assignment (`createdBy`, `updatedBy`, `role`, etc.).
- Multi-hop category cycle detection (`wouldCreateCategoryCycle`) runs inside a transaction before saving parent links.
- Parameterized Drizzle ORM queries prevent SQL injection; DB error codes map safely without leaking connection strings or SQL.
- Descriptions are stored and displayed as plain text — never injected via `dangerouslySetInnerHTML`.

## 8. Verification Status

- Unit tests (`tests/admin/admin.test.ts`): RBAC policy, mass-assignment rejection, delete confirmation slug, editorial XOR/flag check, category cycle detection, media URL/MIME/size checks, and audit metadata secret redaction.
- Live PostgreSQL CRUD/transaction/migration tests remain **blocked** until PostgreSQL (`DATABASE_URL`), `AUTH_SECRET`, and migrations `0000`–`0002` are provisioned.
