# OtakuAtlas Real Website Directory — Research & Evidence Ledger

This directory is the **single canonical source of truth** for the OtakuAtlas (General — strictly SFW) real website directory.

It feeds **both**:
1. The **Preview Mode** provider (used when `DATABASE_URL` is not yet configured, e.g. on `https://otakuatlas.vercel.app/` prior to Neon PostgreSQL integration).
2. The **Idempotent PostgreSQL Seed Importer** (`src/db/seed/import-catalog.ts`) for Neon PostgreSQL / Drizzle ORM once the database is connected.

## Directory Layout

- `categories/taxonomy.json` — Exact 22 General categories across 3 groups (`Watch & Read`, `Play`, `Community & Tools`), matching `ALL_CATEGORIES`.
- `sources/entries.json` — Verified, canonical, deduplicated real destinations intended for publication.
- `review-queue/pending-review.json` — Real websites requiring manual verification, SFW scoping review, or rights clarification (e.g., `THIRD_PARTY_RIGHTS_UNVERIFIED`, Cloudflare/bot-gated sites, mixed-content platforms). Never auto-published.
- `rejected/rejected.json` — Rejected candidates with documented reasons (NSFW, piracy/unauthorized distribution, dead/parked domains, duplicates, impersonation, off-scope).
- `manifests/verification-results.json` — Timestamped HTTP/TLS/title metadata checks produced by `scripts/catalog/verify-urls.mjs`. Reads at most the first 64 KB of HTML `<head>` to verify identity; **never** scrapes copyrighted content and **never** bypasses anti-bot/Cloudflare/login walls.
- `manifests/coverage-report.json` — Generated per-category audit across all 22 categories showing researched, distinct canonical, live-verified, SFW-verified, rights-verified, pending-review, rejected, published, and remaining shortfall to 100.

## Classification Rules

### Rights Status (`rightsStatus`)
- `OFFICIAL_PUBLISHER` — First-party publisher/rights holder storefront or reader.
- `LICENSED_DISTRIBUTOR` — Authorized streaming, digital reading, or retail distribution platform.
- `OFFICIAL_STUDIO_OR_DEVELOPER` — First-party game studio, developer, or official game website.
- `INDEPENDENT_CREATOR_PLATFORM` — Platform where creators publish original works directly (terms grant distribution).
- `COMMUNITY_PLATFORM` — Established community forum, wiki, or social platform (not hosting pirated media).
- `REFERENCE_DATABASE` — Metadata catalog, tracker, release calendar, or discovery/review database.
- `THIRD_PARTY_RIGHTS_UNVERIFIED` — Third-party aggregator/MTL/unverified distributor whose licensing cannot be independently established. Kept in `review-queue/pending-review.json` (unpublished).

### SFW Status (`sfwStatus`)
- `SFW_VERIFIED` — Public experience is suitable for General SFW discovery.
- `MIXED_WITH_DEFAULT_SFW_FILTER` — Mixed-content platform where public unauthenticated browsing defaults to SFW / hides explicit adult content; documented in `limitations`.
- `NEEDS_SFW_REVIEW` — Cannot confirm safe SFW public experience; kept in review queue.
- `REJECTED_NSFW` — Primarily adult/NSFW; logged in `rejected/rejected.json` and excluded.

### Operational Status (`operationalStatus`)
- `LIVE_VERIFIED` — Direct HTTPS request resolved cleanly (`200–299`), final URL matched canonical domain, and page title/metadata confirmed service identity.
- `MANUAL_VERIFICATION_REQUIRED` — Host blocked automated access (`403`, `429`, `503` challenge, Cloudflare/anti-bot gate, geo-block, or timeout). **Never bypassed**; recorded honestly and verified separately or held in review.
- `DEAD_OR_PARKED` — DNS failure, parked domain, expired certificate, or defunct service; excluded from publication.
- `UNCHECKED` — Not yet checked programmatically.

## Strict Integrity Rules
1. Never invent domains, URLs, descriptions, features, ratings, rankings, view counts, or verification dates.
2. Never duplicate canonical websites across records to inflate category counts — multi-category sites exist **once** in `sources/entries.json` with multiple `categorySlugs`.
3. Never pad categories below 100 with off-scope, mirror, parameter-variant, or questionable websites. Report exact shortfalls honestly.
4. Keep Neon PostgreSQL disconnected until the dedicated database integration phase; never fabricate `DATABASE_URL` or run remote migrations here.
