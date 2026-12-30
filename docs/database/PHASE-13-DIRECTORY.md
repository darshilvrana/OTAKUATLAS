# Phase 13 — Real Website Directory Architecture & Audit

## Overview

Phase 13 replaces the earlier illustrative directory slots with a genuinely researched, deduplicated, strictly SFW **OtakuAtlas (General)** directory stored in one canonical ledger:

- **Canonical source:** `data/catalog/sources/entries.json` (**589** unique published destinations, **1,196** category placements)
- **Taxonomy:** `data/catalog/categories/taxonomy.json` (exact **22** General categories across 3 groups)
- **Review queue (unpublished):** `data/catalog/review-queue/pending-review.json` (**11** items held for rights/SFW review)
- **Rejections log:** `data/catalog/rejected/rejected.json` (**20** documented exclusions)
- **Verification manifests:** `data/catalog/manifests/verification-results.json` (**730** unique URLs checked) & `data/catalog/manifests/coverage-report.json`

This single canonical dataset feeds both:
1. **Preview Mode** (used automatically while `DATABASE_URL` is unset, via `src/lib/catalog/load-entries.ts` -> `src/lib/data/directory.ts`).
2. **Idempotent PostgreSQL / Drizzle Import** (`npm run db:import-catalog` -> `src/db/seed/import-catalog.ts`) once Neon PostgreSQL is connected.

## Summary Totals (2026-12-30)

| Metric | Count |
| --- | ---: |
| Total researched candidates | 620 |
| Unique canonical published entries | 589 |
| Total published category placements | 1,196 |
| `LIVE_VERIFIED` (published) | 517 |
| `MANUAL_VERIFICATION_REQUIRED` (published, honestly flagged) | 72 |
| Held in `pending-review.json` (unpublished) | 11 |
| Rejected in `rejected.json` | 20 |
| Duplicates prevented during normalization | 8 |
| Categories at target (≥ 100) | 1 |
| Categories below target (< 100) | 21 |

## Verification Methodology

`scripts/catalog/verify-urls.mjs` performs polite HTTPS verification (`concurrency=12`, `timeout=10s`, reads at most the first 64 KB of HTML `<head>` for title/meta confirmation). It **never** scrapes copyrighted content and **never** bypasses Cloudflare, CAPTCHAs, robots walls, paywalls, or login gates. Hosts returning `403`, `429`, `503` challenges, anti-bot pages, or timeouts are honestly flagged `MANUAL_VERIFICATION_REQUIRED`.

Validate schema, deduplication, SFW/rights gates, and regenerate `coverage-report.json` with:

```bash
npm run catalog:validate
```

## Category-by-Category Coverage (Target: 100 Each)

| Category | Group | Published | Live Verified | Pending | Rejected | Shortfall |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Anime Streaming Platforms | Watch & Read | 30 | 27 | 0 | 5 | 70 |
| Anime Discovery Tools | Watch & Read | 93 | 82 | 0 | 1 | 7 |
| Manga Platforms | Watch & Read | 82 | 75 | 1 | 4 | 18 |
| Manhwa Platforms | Watch & Read | 23 | 23 | 4 | 2 | 77 |
| Manhua Platforms | Watch & Read | 13 | 12 | 0 | 4 | 87 |
| Web Novel Platforms | Watch & Read | 36 | 28 | 5 | 0 | 64 |
| Light Novel Platforms | Watch & Read | 47 | 42 | 4 | 3 | 53 |
| Digital Books | Watch & Read | 59 | 49 | 0 | 2 | 41 |
| **PC Games** | Play | **123** | 108 | 1 | 0 | **0 (Reached)** |
| Mobile Games | Play | 65 | 60 | 1 | 1 | 35 |
| Browser Games | Play | 29 | 26 | 0 | 1 | 71 |
| Anime RPGs | Play | 76 | 68 | 1 | 1 | 24 |
| Gacha Games | Play | 47 | 42 | 1 | 1 | 53 |
| MMORPGs | Play | 37 | 35 | 0 | 0 | 63 |
| Visual Novels | Play | 24 | 20 | 1 | 2 | 76 |
| Indie Games | Play | 73 | 66 | 0 | 0 | 27 |
| Anime Communities | Community & Tools | 30 | 21 | 0 | 0 | 70 |
| Manga Communities | Community & Tools | 32 | 22 | 1 | 0 | 68 |
| Gaming Communities | Community & Tools | 77 | 63 | 0 | 0 | 23 |
| Art & Illustration | Community & Tools | 61 | 54 | 0 | 0 | 39 |
| Entertainment Trackers | Community & Tools | 42 | 28 | 1 | 0 | 58 |
| Discovery Tools | Community & Tools | 97 | 74 | 1 | 0 | 3 |

## Why 21 Categories Remain Below 100

OtakuAtlas enforces **quality over artificial counts** — no invented websites, no piracy aggregators, no NSFW storefronts, and no duplicate subdomains/pages to inflate totals. Narrow official licensed SFW markets (e.g., `manhua-platforms` with 13, `manhwa-platforms` with 23, `visual-novels` with 24, `anime-streaming-platforms` with 30) genuinely do not have 100 distinct legitimate global portals.

Potential legitimate future expansion paths (requiring separate approval):
- Add verified regional publishers/broadcasters (EU/LATAM/SEA/MENA/JP/KR/CN official portals) and official studio/game sub-pages where distinct services exist.
- Expand `discovery-tools` (+3), `anime-discovery-tools` (+7), `manga-platforms` (+18), `gaming-communities` (+23), `anime-rpgs` (+24), and `indie-games` (+27) first — these are realistic near-term 100-entry candidates.

## User-Requested Novel Websites (`PENDING_REVIEW`, Unpublished)

All three user-requested sites were checked live on `2026-12-30` (without bypassing Cloudflare) and remain **held unpublished** in `data/catalog/review-queue/pending-review.json`:

| Site | URL | Operational | Rights Classification | SFW Status | Decision |
| --- | --- | --- | --- | --- | --- |
| WTR-LAB | `https://wtr-lab.com/` | `LIVE_VERIFIED` (HTTP 200, Cloudflare) | `THIRD_PARTY_RIGHTS_UNVERIFIED` | `NEEDS_SFW_REVIEW` | `PENDING_REVIEW` |
| WuxiaBox | `https://www.wuxiabox.com/` | `LIVE_VERIFIED` (HTTP 200, Cloudflare) | `THIRD_PARTY_RIGHTS_UNVERIFIED` | `NEEDS_SFW_REVIEW` | `PENDING_REVIEW` |
| FanMTL | `https://www.fanmtl.com/` | `LIVE_VERIFIED` (HTTP 200, Cloudflare) | `THIRD_PARTY_RIGHTS_UNVERIFIED` | `NEEDS_SFW_REVIEW` | `PENDING_REVIEW` |

All three explicitly advertise machine-translated (MTL) raw novels sourced from third-party platforms (and DMCA takedown policies do not establish publisher distribution licenses). WTR-LAB also hosts mature/ecchi/smut tags gated behind user filters rather than a General SFW-only catalog. None of the three appear in `sources/entries.json` or public routes (`/item/wtr-lab` returns 404).

## Database & Migration Status

- **Existing migrations `0000`–`0005` are untouched.** No remote DB migrations were executed because Neon PostgreSQL is not yet connected.
- `src/db/seed/import-catalog.ts` (`npm run db:import-catalog`) is ready for Neon once `DATABASE_URL` is provided:
  - Validates every row with `catalogEntrySchema`, blocks `THIRD_PARTY_RIGHTS_UNVERIFIED` and non-SFW-cleared items, and enforces unique slugs.
  - Upserts by unique `slug` and deliberately **preserves existing `status`** on conflict so admin moderation/archive actions survive re-imports.
  - Uses existing tables (`catalog_items`, `categories`, `platforms`, `genres`, `tags`, and junction tables) — no duplicate catalog tables.
- **Optional future migration (`0006_directory_metadata.sql`, deferred):** If full parity with rich JSON evidence fields is desired inside PostgreSQL later, consider adding nullable/array columns on `catalog_items`: `normalized_domain`, `service_type`, `supported_regions`, `pricing_note`, `rights_status`, `sfw_status`, `evidence_urls`, `verification_note`.
- **Database pagination note:** `src/server/catalog/data-source.ts` currently fetches `pageSize: 100` when PostgreSQL is configured. Before switching live traffic onto Neon with 589+ items, ensure listing pages paginate via `searchCatalog` instead of loading a single 100-row slice.
