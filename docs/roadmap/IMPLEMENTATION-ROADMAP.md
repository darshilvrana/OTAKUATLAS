# Implementation Roadmap

Multi-phase plan for **OtakuAtlas (General)**. Phase 0 is complete once foundation verification passes; **do not start Phase 1 without explicit authorization.**

## Phase Overview

| Phase | Name | Primary Deliverable | Key Dependencies | Milestone |
| :--- | :--- | :--- | :--- | :--- |
| **0** | **Foundation & Architecture** *(Current)* | Repo init, strict TS/ESLint/Tailwind v4 baseline, security defaults, core docs | None | Runnable General skeleton + docs |
| **1** | **Design System & App Shell** | Full dark/light CSS tokens (`@theme`), typography (`next/font`), theme toggle, layout shell, navigation, base UI primitives | Phase 0 | Branded responsive shell |
| **2** | **Core Homepage & Visual Experience** | Homepage sections, curated motion (Motion / GSAP / CSS as justified), optional progressive 3D hero (R3F/Three.js), performance budgets | Phase 1 | Public visual preview (web) |
| **3** | **Discovery Directory UI & Mock Catalog** | Typed reference dataset, category/subcategory browsing, rich discovery cards, listing detail views, outbound link safety UI | Phase 1–2 | Navigable General directory (pre-DB) |
| **4** | **Search, Filtering & Comparison** | Client/server-ready search UX, multi-facet filters, sorting, side-by-side platform comparison | Phase 3 | Interactive discovery workflows |
| **5** | **Android Capacitor Integration (Alpha)** | Install Capacitor, scaffold `android/` (`com.otakuatlas.app`), hosted HTTPS config, offline `errorPath`, external browser link handling, debug APK | Phase 2–3 + JDK/Android SDK | First verified Android debug APK |
| **6** | **Database, Persistence & Backend APIs** | PostgreSQL + Drizzle schema & migrations (`DiscoveryListing`, `Category`, `Platform`, `Game`, `Language`, `Feature`, `ListingVerification`, `AvailabilityCheck`, etc.), S3 media storage, repositories/services | Phase 0, 3–4 | Live General data backend |
| **7** | **Optional Accounts, Bookmarks & Collections** | Secure auth/sessions, optional sign-in, bookmarks, personal collections, WebView auth verification | Phase 6 | Personalized General web + APK |
| **8** | **Community: Reviews, Ratings & Submissions** | Reviews, ratings, user listing submissions, reports, rate limiting, abuse prevention | Phase 7 | Community contributions live |
| **9** | **Moderation, Verification & Admin Tools** | Internal moderation records, verification workflow, SSRF-hardened `AvailabilityCheck` jobs, audit logging | Phase 6, 8 | Operations-ready General platform |
| **10** | **Hardening, QA & Production Launch** | Full security review, CSP/HSTS tuning, performance/a11y audits, automated test suite, General production deploy, signed Android APK/AAB release | Phase 5–9 | **Public General Website + Android APK v1.0** |
| **Future** | **Separate 18+ Product (Out of Scope Here)** | Independent repo, hosting policy & legal/age-assurance review, isolated DB/search/cache/recommendations/deployments | Separate authorization | Completely separate product |

## Key Milestone Checkpoints

- **Web Foundation Milestone:** Phase 0 (current) — clean Next.js 16 + React 19 + Tailwind 4 + Zod baseline with docs.
- **Web Alpha Milestone:** Phase 3–4 — full responsive General discovery experience backed by typed mock data.
- **Android Alpha Milestone:** Phase 5 — first verified debug APK loading the hosted General web app with offline fallback.
- **Web Beta Milestone:** Phase 6–8 — persistent PostgreSQL catalog, optional accounts, and community features.
- **General v1.0 Launch Milestone:** Phase 10 — hardened production website + signed Android APK/AAB release.

## Governance Rules

- One phase at a time; obtain approval before advancing.
- Do not install future-phase libraries ahead of their phase.
- Preserve General/18+ and NOVARA isolation boundaries in every phase.
