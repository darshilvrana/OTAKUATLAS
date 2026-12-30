# Community, Reviews, Submissions & Moderation (Phase 11)

OtakuAtlas (General) enforces **strictly SFW community participation** using the existing PostgreSQL/Drizzle schema, Better Auth sessions, RBAC hierarchy, and Admin Studio.

## 1. Database Schema (`drizzle/migrations/0005_community_moderation.sql`)

Defined in `src/db/schema/community.ts`:

| Table | Purpose | Key Constraints |
| :--- | :--- | :--- |
| `catalog_reviews` | Persistent reviews on published catalog items | Unique `(catalog_item_id, user_id)`, `rating` `1..5` nullable `CHECK`, defaults `PENDING` |
| `catalog_rating_aggregates` | Genuine rating mean & counts | PK `catalog_item_id`, recalculated strictly from `APPROVED` reviews |
| `catalog_submissions` | New entries, corrections, metadata, broken links | Status lifecycle (`PENDING`/`UNDER_REVIEW`/`APPROVED`/`REJECTED`/`NEEDS_CHANGES`), `https://` `CHECK` |
| `content_reports` | Private user reports on reviews/catalog items | XOR single-target `CHECK`, `reporter_user_id` never exposed publicly |
| `moderation_actions` | Append-only moderation audit history | Records `actor_id`, `actor_role`, `target_type`, `target_id`, `action`, `reason` |
| `user_notifications` | Persisted internal in-app notifications | Strictly user-scoped (`user_id`), read flag, safe relative `link_href` |

## 2. Reviews & Genuine Rating Aggregates

- Authenticated users may create, edit, and delete **their own** reviews on published items (`/item/[slug]`).
- Guests may read **approved** public reviews only.
- New and edited reviews enter `PENDING` for SFW moderation before public display.
- `recalculateRatingAggregate()` updates `catalog_rating_aggregates` transactionally from `APPROVED` reviews only — unrated reviews count toward review count without skewing averages. Zero placeholder ratings exist.

## 3. Submissions Lifecycle

- Kinds: `NEW_ENTRY`, `CORRECTION`, `MISSING_METADATA`, `BROKEN_LINK` (`/submit`).
- Lifecycle: `PENDING` → `UNDER_REVIEW` → `NEEDS_CHANGES` / `REJECTED` / `APPROVED`.
- **No direct user publishing:** `APPROVED` on `NEW_ENTRY` requires `ADMIN`/`OWNER` (`catalog:manage`) and stages the entry into `catalog_items` as **`DRAFT`** through Phase 8 `adminCatalogCreateSchema`.
- When `DATABASE_URL` is absent, `/submit` honestly runs client-side validation preview without claiming persistence.

## 4. Moderation Dashboard (`/admin/moderation`) & Role Boundaries

- Accessible to `MODERATOR`, `ADMIN`, and `OWNER` (`submission:moderate`).
- `MODERATOR` may **only** view/access `/admin/moderation` (triage submissions, moderate reviews, resolve reports, inspect moderation history). All other `/admin/*` pages (`Overview`, `Catalog`, `Taxonomy`, `Collections`, `Editorial`, `Media`, `Audit Log`) return an explicit server-enforced 403 gate.
- `MODERATOR` **cannot** stage-approve submissions into `catalog_items` (`ADMIN`/`OWNER` only), manage admins, or alter `OWNER` privileges.
- Every moderation decision writes to `moderation_actions`, `audit_logs`, and creates a persisted internal `user_notifications` entry.

## 5. Reporting & Reporter Privacy

- Users can privately report reviews or catalog entries (`INCORRECT_INFO`, `BROKEN_LINK`, `INAPPROPRIATE_DESCRIPTION`, `NSFW_VIOLATION`, `SPAM`, `HARASSMENT_ABUSE`, `OTHER`).
- Reporter emails and raw UUIDs are **never** exposed publicly; moderation UI masks them as `Member #XXXXXX`.
- Duplicate open reports from the same user on the same target are blocked.

## 6. Security, Rate Limiting & Notifications

- Zod `.strict()` validation rejects mass assignment (`status`, `approved`, etc.) and executable HTML/script patterns; all user text renders strictly as plain text in React JSX.
- DB-backed throttling via the Phase 7 `rate_limits` table (`review`: 5/300s, `submission`: 5/600s, `report`: 10/600s).
- **Notifications honesty:** `user_notifications` are strictly **persisted in-app notifications** visible under `/account`. No email, SMS, browser push, or mobile push delivery is claimed.

## 7. Verification Status

- Unit & static guard tests (`tests/community/community.test.ts`): review/rating validation, HTML/mass-assignment rejection, 2-decimal rating aggregates, HTTPS submission check, required reject/changes reason, spam heuristics, reporter masking, RBAC boundaries, duplicate constraint, rate limiting, and notification scoping.
- Live PostgreSQL execution of `0005_community_moderation.sql` remains **blocked** until `DATABASE_URL` and `AUTH_SECRET` are provisioned.
