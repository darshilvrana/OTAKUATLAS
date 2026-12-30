# Phase 14 — Directory Expansion, Verification & Data Quality Completion

## Overview

Phase 14 builds directly on the Phase 13 canonical catalog checkpoint (`126d6d5`) to expand, verify, audit, and clean the real-world **OtakuAtlas (General)** directory while strictly preserving SFW, licensing/rights, deduplication, and anti-bypass rules.

- **Canonical catalog:** `data/catalog/sources/entries.json` (**1,223** unique published destinations, **2,404** category placements, 2,227,096 bytes)
- **Taxonomy:** `data/catalog/categories/taxonomy.json` (unchanged **22** General categories across 3 groups)
- **Manual verification audit:** `data/catalog/manifests/manual-verification-audit.json` (re-audit of all **72** Phase 13 `MANUAL_VERIFICATION_REQUIRED` records)
- **Combined verification manifest:** `data/catalog/manifests/verification-results.json` (**1,432** unique URLs checked across Waves 1–7)
- **Coverage report:** `data/catalog/manifests/coverage-report.json`
- **Review queue (unpublished):** `data/catalog/review-queue/pending-review.json` (**18** held entries)
- **Rejections log:** `data/catalog/rejected/rejected.json` (**29** documented exclusions)

Neon PostgreSQL remains intentionally **disconnected** in Phase 14. Existing migrations `0000`–`0005` are untouched, and no fake credentials or remote migrations were introduced.

## Summary Totals: Phase 13 vs. Phase 14

| Metric | Phase 13 (`126d6d5`) | Phase 14 | Delta |
| --- | ---: | ---: | ---: |
| Total researched candidates | 620 | 1,270 | +650 |
| Unique canonical published entries | 589 | 1,223 | +634 |
| Total published category placements | 1,196 | 2,404 | +1,208 |
| `LIVE_VERIFIED` (published) | 517 | 979 | +462 |
| `MANUAL_VERIFICATION_REQUIRED` (published) | 72 | 244 | +172 |
| `UNCHECKED` (published) | 0 | 0 | 0 |
| `SFW_VERIFIED` (strictly SFW) | — | 1,134 | — |
| `SFW_MIXED_DEFAULT_FILTER` | — | 89 | — |
| Held in `pending-review.json` (unpublished) | 11 | 18 | +7 |
| Rejected in `rejected.json` | 20 | 29 | +9 |
| Duplicates prevented (logged in `rejected.json`) | 8 | 8 | 0 |
| Categories at target (≥ 100) | 1 / 22 | 14 / 22 | +13 |
| Categories below target (< 100) | 21 / 22 | 8 / 22 | -13 |

## Expansion Waves & Verification Runs (Polite HTTPS, No Bypass)

All candidate URLs were probed politely via `scripts/catalog/verify-urls.mjs` (reading at most the first 64 KB of `<head>` for title/meta inspection, never bypassing Cloudflare, CAPTCHAs, robots walls, paywalls, or login gates):

| Wave | Candidates Probed | `LIVE_VERIFIED` | `MANUAL_VERIFICATION_REQUIRED` |
| --- | ---: | ---: | ---: |
| Wave 4 (`wave4-verification.json`) | 290 | 164 | 126 |
| Wave 5 (`wave5-verification.json`) | 371 | 271 | 100 |
| Wave 6 (`wave6-verification.json`) | 126 | 91 | 35 |
| Wave 7 (`wave7-verification.json`) | 6 | 4 | 2 |

Combined across Waves 1–7 (`verification-results.json`): **1,432** unique URLs checked (`1,063 LIVE_VERIFIED`, `366 MANUAL_VERIFICATION_REQUIRED`, `3 DEAD_OR_PARKED`).

New modular seed definition files added under `scripts/catalog/seed-defs/`:
- `phase14-watch-read.ts`
- `phase14-play.ts`
- `phase14-community-tools.ts`
- `phase14-wave6.ts` (includes Wave 7 additions `last-cloudia`, `grand-summoners`, `sao-integral-factor`, `mario-kart-tour`)

### Validation Safeguards Added (`scripts/catalog/validate-catalog.ts`)
- Added `"kirapo.jp"` to `SHARED_HOST_ALLOWLIST` for Flex Comix's official magazines (`comic-meteor` and `comic-polaris`).
- Added duplicate display-name detection (`seenNames`).
- Added explicit `uncheckedPublished`, `sfwVerifiedOnly`, and `sfwMixedDefaultFilter` totals in `coverage-report.json`.
- Note: 5 duplicate definitions (`medialink`, `tms-entertainment`, `spike-chunsoft-en`, `tales-channel`, `coffee-stain`) already present in Phase 13 are automatically skipped during canonical compilation.

## 22-Category Coverage Breakdown (Target: 100 Each)

### Reached Target (14 / 22)

| # | Category | Group | Phase 13 | Phase 14 Published | Live Verified | Pending | Rejected | Status |
| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | PC Games (`pc-games`) | Play | 123 | 249 | 217 | 3 | 0 | Reached |
| 2 | Discovery Tools (`discovery-tools`) | Community & Tools | 97 | 198 | 129 | 2 | 1 | Reached |
| 3 | Gaming Communities (`gaming-communities`) | Community & Tools | 77 | 169 | 113 | 0 | 0 | Reached |
| 4 | Mobile Games (`mobile-games`) | Play | 65 | 149 | 135 | 1 | 2 | Reached |
| 5 | Manga Platforms (`manga-platforms`) | Watch & Read | 82 | 145 | 116 | 1 | 4 | Reached |
| 6 | Anime RPGs (`anime-rpgs`) | Play | 76 | 145 | 130 | 1 | 2 | Reached |
| 7 | Anime Discovery Tools (`anime-discovery-tools`) | Watch & Read | 93 | 134 | 111 | 0 | 1 | Reached |
| 8 | Digital Books (`digital-books`) | Watch & Read | 59 | 134 | 94 | 0 | 2 | Reached |
| 9 | Indie Games (`indie-games`) | Play | 73 | 128 | 111 | 0 | 0 | Reached |
| 10 | Art & Illustration (`art-illustration`) | Community & Tools | 61 | 122 | 97 | 1 | 0 | Reached |
| 11 | MMORPGs (`mmorpgs`) | Play | 37 | 115 | 96 | 0 | 0 | Reached |
| 12 | Entertainment Trackers (`entertainment-trackers`) | Community & Tools | 42 | 109 | 62 | 1 | 0 | Reached |
| 13 | Gacha Games (`gacha-games`) | Play | 47 | 102 | 94 | 1 | 2 | Reached |
| 14 | Light Novel Platforms (`light-novel-platforms`) | Watch & Read | 47 | 100 | 88 | 5 | 4 | Reached |

### Remaining Below Target (8 / 22 — Honest Shortfalls, Zero Padding)

| # | Category | Group | Phase 13 | Phase 14 Published | Live Verified | Pending | Rejected | Shortfall |
| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 15 | Browser Games (`browser-games`) | Play | 29 | 68 | 64 | 0 | 2 | 32 |
| 16 | Web Novel Platforms (`web-novel-platforms`) | Watch & Read | 36 | 65 | 49 | 6 | 2 | 35 |
| 17 | Anime Streaming Platforms (`anime-streaming-platforms`) | Watch & Read | 30 | 62 | 54 | 0 | 6 | 38 |
| 18 | Manga Communities (`manga-communities`) | Community & Tools | 32 | 58 | 44 | 1 | 0 | 42 |
| 19 | Anime Communities (`anime-communities`) | Community & Tools | 30 | 54 | 41 | 0 | 0 | 46 |
| 20 | Visual Novels (`visual-novels`) | Play | 24 | 43 | 33 | 4 | 3 | 57 |
| 21 | Manhwa Platforms (`manhwa-platforms`) | Watch & Read | 23 | 30 | 29 | 5 | 3 | 70 |
| 22 | Manhua Platforms (`manhua-platforms`) | Watch & Read | 13 | 25 | 22 | 0 | 5 | 75 |

**Why 8 categories remain under 100:** OtakuAtlas refuses to fabricate entries, double-count subpages/imprints, or include piracy/MTL/NSFW destinations to hit arbitrary numbers. Specialized markets such as licensed SFW `manhua-platforms` (25), `manhwa-platforms` (30), and all-ages `visual-novels` (43) genuinely have fewer than 100 distinct legitimate global portals.

## Manual Verification Audit (`manual-verification-audit.json`)

All **72** Phase 13 `MANUAL_VERIFICATION_REQUIRED` entries were re-probed politely in Phase 14:

- **`VERIFIED`: 2** — promoted to `LIVE_VERIFIED`:
  - `kuro-games` (`https://www.kurogames.com/`, HTTP 200, Byte-nginx)
  - `infinity-nikki` (`https://infinitynikki.infoldgames.com/`, HTTP 200, nginx/1.17.10)
- **`TEMPORARILY_UNAVAILABLE`: 70** — remained restricted by Cloudflare challenges, HTTP `403`/`405`/`429`, timeouts, or network fetch failures (never bypassed).

Operational verification is strictly separated from identity, SFW, and rights verification: a `200 OK` response does not prove licensing or SFW-only compliance, and a `403` anti-bot challenge does not disqualify an established official site.

## Review Queue (`pending-review.json` — 18 Unpublished Items)

All **18** entries remain strictly unpublished (returning 404 on `/item/<slug>` and omitted from `/api/catalog/lookup`):

- **User-requested MTL aggregators (3):**
  - **WTR-LAB** (`wtr-lab.com`): Phase 14 independent web check confirmed it operates as an unofficial AI/MTL aggregator sourcing raw works from platforms such as Qidian, JJWXC, and Kakao without publisher licensing agreements, monetized via Gems/Patreon with reactive DMCA takedowns only, and hosts mature/adult/smut/ecchi tags behind user filters.
  - **WuxiaBox** (`wuxiabox.com`): Unofficial MTL aggregator with DMCA policy only; no verified publisher licensing or strict SFW-only catalog enforcement.
  - **FanMTL** (`fanmtl.com`): Automated MTL web-novel and franchise fan-fiction aggregator with DMCA policy only; no verified publisher licensing.
- **Prior Phase 13 holds retained (8):** Lezhin Comics, Toomics, Bomtoon, MrBlue, Sekai Project, BrownDust2, NovelUpdates, MangaDex Forums.
- **New Phase 14 holds (7):** Delitoon / Lezhin FR (redirects to `lezhinfr.com`), Novelpia, Shiravune, NekoNyan Soft, Nitroplus, Itaku, Meet New Books.

## New Rejections Added in Phase 14 (`rejected.json` — 29 Total, +9 New)

| Name | Domain | Rejection Code | Reason |
| --- | --- | --- | --- |
| Yonder | `yonderstory.com` | `DEAD_OR_PARKED` | Permanently shut down July 31, 2025 |
| Peanutoon | `peanutoon.com` | `DEAD_OR_PARKED` | Permanently shut down February 28, 2025 |
| NaNoWriMo | `nanowrimo.org` | `DEAD_OR_PARKED` | Nonprofit dissolved March/April 2025 |
| Alchemy Stars | `alchemystars.com` | `DEAD_OR_PARKED` | End of Service January 24, 2025 |
| Shepherd.com | `shepherd.com` | `DEAD_OR_PARKED` | Redirects to domain-for-sale landing (`brannans.com`) |
| Boiteajeux.net | `boiteajeux.net` | `SECURITY_OR_SCAM_RISK` | Domain takeover / French casino spam |
| Dajiaochong | `dajiaochong.com` | `OFF_SCOPE` | Repurposed into unrelated sports livestreaming site |
| AnimeBox.es | `animebox.es` | `OFF_SCOPE` | Third-party booru client (Gelbooru/Danbooru/Shimmie 2) |
| Yuzusoft | `yuzu-soft.com` | `NSFW_PRIMARY` | Primarily develops adult 18+ visual novels/eroge |

## Directory Pagination & Lookup Fixes

To eliminate the silent 100-row slice limit flagged in Phase 13 before future Neon PostgreSQL activation:

- `src/db/queries/catalog.ts`:
  - `listPublishedCatalogItems` now computes total `count` first, clamps `safePage` and `safeOffset` to `totalPages`, then fetches the requested slice.
  - Added `listPublishedCatalogItemsByIdsOrSlugs(db, identifiers)` (strictly `PUBLISHED`-only, UUID/slug safe, max 100 IDs).
- `src/db/queries/search.ts`:
  - `searchPublishedCatalog` now computes `count` and `facets` before fetching rows, clamping `safePage`/`safeOffset` cleanly (preventing empty items when `?page=999`).
  - Aligned `suggestPublishedCatalog` item links to `/item/${row.slug}`.
- `src/server/catalog/data-source.ts`:
  - Removed the silent `pageSize: 100` cap.
  - Added `loadPaginatedDirectoryListings(options)` returning `{ source, reason, data, total, page, pageSize, totalPages, hasMore, isTruncated }` identically in both PostgreSQL and Preview modes.
  - Updated `loadDirectoryListings(options)` to delegate to `loadPaginatedDirectoryListings`.
- `src/app/api/catalog/lookup/route.ts`:
  - Uses `listPublishedCatalogItemsByIdsOrSlugs` when `isDatabaseConfigured()` (no 100-row slice limit) while keeping Preview mode reading `DIRECTORY_LISTINGS`.

## Future Neon PostgreSQL Import Readiness

`src/db/seed/import-catalog.ts` (`npm run db:import-catalog`) remains ready for idempotent import once `DATABASE_URL` is configured in a future phase:
- Validates all 1,223 entries with `catalogEntrySchema`.
- Blocks `THIRD_PARTY_RIGHTS_UNVERIFIED` and non-SFW-cleared items.
- Upserts by unique `slug` while preserving existing `status` on conflict so admin moderation survives re-imports.
- Uses existing `catalog_items`, `categories`, `platforms`, `genres`, `tags`, and junction tables without schema drift.
- Keep `entries.json` server-only (never import it into client components; `/bookmarks` uses `/api/catalog/lookup`).

## Recommended Next Phase

1. Connect **Neon PostgreSQL**, run existing migrations `0000`–`0005`, execute `npm run db:import-catalog`, and verify live DB-backed pagination, search, suggestions, and bookmarks against all 1,223 rows.
2. Perform targeted human-browser review for the **18** held `pending-review.json` entries (especially mixed-catalog official publishers like Lezhin/Novelpia/Itaku) and the **70** `TEMPORARILY_UNAVAILABLE` entries if desired.
3. Expand remaining shortfall categories (`browser-games`, `web-novel-platforms`, `anime-streaming-platforms`, `manga-communities`, `anime-communities`, `visual-novels`, `manhwa-platforms`, `manhua-platforms`) only as genuinely distinct, legitimate SFW destinations are verified.
