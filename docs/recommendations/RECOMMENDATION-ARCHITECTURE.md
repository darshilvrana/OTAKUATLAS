# Recommendation Engine Architecture (Phase 10)

OtakuAtlas (General) uses a **deterministic, explainable, database-backed recommendation engine** — zero paid AI APIs, zero external ML infrastructure, and zero fabricated popularity/engagement claims.

## 1. Database Changes (`0004_recommendations.sql`)

Defined in `src/db/schema/recommendations.ts`:

| Table | Purpose | Integrity |
| :--- | :--- | :--- |
| `user_bookmarks` | Authenticated saved items + genuine `most_bookmarked` counts | Composite PK `(user_id, catalog_item_id)`, FK cascades |
| `user_preferences` | Explicit user-chosen interests + consent toggle (`personalization_enabled`) | PK `user_id`, FK cascade, UUID/text arrays |
| `catalog_item_relations` | Editorially curated cross-item links (never fabricated sequels/adaptations) | Composite PK `(source_item_id, target_item_id)`, `CHECK source <> target` |

> **Honest popularity note:** No view-count or click-telemetry table exists. Rankings distinguish strictly between **Editor's Picks** (curated placements), **Recently Added** (real `published_at`/`created_at`), **Most Bookmarked** (real `COUNT(user_bookmarks)` > 0), and **Deterministic Metadata Similarity / Explicit Preferences**.

## 2. Deterministic Scoring Formula (`src/lib/recommendations/scoring.ts`)

| Signal | Weight | Cap | Explanation Shown Only When Signal > 0 |
| :--- | :---: | :---: | :--- |
| Explicit editorial relation | `+40` | `+40` | Edge note or `"Linked as related to <Title>"` |
| Shared / preferred genre | `+14` | `+42` | `"Shares N genre(s)..."` / `"Matches N of your preferred genres"` |
| Shared / preferred category | `+12` | `+36` | `"In N matching category/categories"` / `"Matches N of your selected categories"` |
| Shared / preferred tag | `+8` | `+24` | `"Shares N tag(s)..."` / `"Matches N of your selected tags"` |
| Platform compatibility | `+10` | `+20` | `"Compatible across N shared platform(s)"` / `"Available on your preferred platform(s)"` |
| Preferred content type | `+15` | `+15` | `"Matches your preferred <realm> medium"` |
| Bookmark affinity (genre/cat/tag) | `+10 / +8 / +5` | `+30` | `"Because you bookmarked another title in <Genre/Category>"` |
| Editorial featured placement | `+18` | `+18` | `"Selected by the OtakuAtlas editorial team"` |
| Genuine freshness (0–90 days) | Linear `0..+12` | `+12` | `"Recently added to the directory"` |
| Cross-medium bonus | `+10` | `+10` | `"Cross-medium <realm> discovery sharing metadata..."` |

## 3. Diversity, Exclusions & Guest Honesty

- Strictly excludes `DRAFT` and `ARCHIVED` records (`status = 'PUBLISHED'`).
- Removes duplicates, seed items, and already-bookmarked items from personalized suggestions.
- Soft category (`maxPerCategory = 2`) and content-type caps keep recommendations diverse.
- **Explore Something Different** intentionally surfaces published entries outside the user's preferred mediums/categories.
- **Guest behavior:** Guests and users who opt out or have zero preferences/bookmarks receive **non-personalized** sections (`Editor's Picks`, `Most Bookmarked` only when real counts > 0, `Recently Added`, `Explore Something Different`).

## 4. Privacy & Consent

- Preferences are strictly **explicit** (chosen in `/account` → `PreferencesPanel`), with a toggleable `personalization_enabled` switch and one-click `Clear all preferences`.
- No sensitive traits are inferred and no hidden behavioral profiles are created.
- Personalized `/api/recommendations` responses return `Cache-Control: private, no-store`.

## 5. Caching & Invalidation

- `getCachedRecommendationPool()` caches the published catalog candidate pool, relations, and real bookmark counts via `unstable_cache` (`revalidate: 60`, tag `catalog-search`).
- Admin mutations and server bookmark toggles call Next.js 16 `updateTag("catalog-search")` so pools refresh immediately without redeploying.
- Strict 3-state semantics: `preview` (only when `DATABASE_URL` is unset), genuine empty `database` state (`0` published items), and distinct `error` state on DB failures.

## 6. Verification Status

- Unit tests (`tests/recommendations/recommendations.test.ts`): similarity, cross-medium, platform compatibility, guest honesty, consent opt-out, bookmark affinity, freshness, diversity caps, `Most Bookmarked` integrity, unpublished exclusion, and SQL pool status check.
- Live PostgreSQL execution of `0004_recommendations.sql`, preference persistence, and bookmark counts remain **blocked** until `DATABASE_URL` and `AUTH_SECRET` are provisioned.
