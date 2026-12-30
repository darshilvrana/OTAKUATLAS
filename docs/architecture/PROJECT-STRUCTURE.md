# Project Structure

This document reflects the **actual Phase 0 files** on disk alongside the **planned target layout** for future phases. Empty folders are intentionally avoided until their phase begins.

## 1. Current Phase 0 Structure (Implemented)

```text
.
├── .env.example                          # Placeholder env variable names (no secrets)
├── .gitignore                            # Ignores node_modules, .next, .env*, build/signing outputs
├── eslint.config.mjs                     # ESLint 9 flat config for Next.js 16 + TypeScript
├── next.config.ts                        # Next.js config + baseline security headers
├── package.json                          # Minimal Phase 0 scripts & dependencies
├── package-lock.json                     # Locked dependency tree
├── postcss.config.mjs                    # Tailwind CSS 4 PostCSS plugin
├── tsconfig.json                         # Strict TypeScript config (@/* -> ./src/*)
├── README.md                             # Project overview & local commands
├── docs/
│   ├── architecture/
│   │   ├── SYSTEM-ARCHITECTURE.md
│   │   └── PROJECT-STRUCTURE.md
│   ├── decisions/
│   │   └── ARCHITECTURE-DECISIONS.md
│   ├── design-system/
│   │   └── COLOR-AND-BRAND.md
│   ├── mobile/
│   │   └── ANDROID-STRATEGY.md
│   └── roadmap/
│       └── IMPLEMENTATION-ROADMAP.md
└── src/
    ├── app/
    │   ├── (general)/
    │   │   └── page.tsx                  # Minimal Phase 0 foundation anchor page
    │   ├── api/
    │   │   └── health/
    │   │       └── route.ts              # GET /api/health readiness check
    │   ├── globals.css                   # Tailwind v4 import + minimal dark baseline
    │   └── layout.tsx                    # Root layout, metadata, default dark theme
    ├── lib/
    │   ├── config/
    │   │   ├── env.ts                    # server-only Zod-validated env loader
    │   │   └── site.ts                   # Public non-secret brand constants
    │   └── security/
    │       └── url.ts                    # Safe external http(s) URL validator
    └── types/
        └── domain.ts                     # Minimal Phase 0 boundary types
```

*(Note: `.agent-cache/` exists in the workspace root as local tooling cache and is gitignored; it is not part of the application.)*

## 2. Planned Expansion (Future Phases)

Create these directories only when their corresponding phase starts:

```text
src/
├── app/
│   ├── (general)/                        # All General pages (home, explore, categories, listings, etc.)
│   └── api/                              # Route handlers (REST/webhooks/health)
├── components/
│   ├── ui/                               # Base primitives & design-system components (Phase 1)
│   ├── layout/                           # Header, footer, shell, theme switcher (Phase 1)
│   ├── navigation/                       # Desktop & mobile nav, command palette (Phase 1–2)
│   ├── discovery/                        # Filter bars, sort controls, comparison trays (Phase 3–4)
│   ├── cards/                            # Discovery listing cards (Phase 2–3)
│   ├── sections/                         # Homepage / landing sections (Phase 2)
│   └── feedback/                         # Toasts, skeletons, empty & error states (Phase 1)
├── features/
│   ├── search/                           # Client/server search workflows
│   ├── discovery/                        # Browse & comparison logic
│   ├── bookmarks/                        # Optional-account bookmarks
│   ├── collections/                      # User-curated collections
│   └── categories/                       # Category & tag browsing
├── hooks/                                # Reusable client hooks
├── lib/
│   ├── config/                           # Env & site config (started in Phase 0)
│   ├── utils/                            # Shared pure helpers
│   ├── validation/                       # Shared Zod schemas
│   └── security/                         # URL/SSRF/redirect helpers (started in Phase 0)
├── styles/                               # Additional design-system stylesheets (Phase 1)
├── data/                                 # Typed seed/static reference data (pre-DB phases)
├── server/
│   ├── db/                               # Drizzle client & schema (Phase 6)
│   ├── services/                         # Business logic (server-only)
│   └── repositories/                     # Data access layer (server-only)
└── mobile/
    └── capacitor/                        # Capacitor config helpers & bridge wrappers (Android phase)
android/                                  # Native Capacitor Android project (Android phase)
```

## 3. Server vs. Client Boundary Rules

1. **Default to Server Components.** Add `"use client"` only to interactive leaves (state, effects, browser APIs, animations, 3D).
2. **Guard server-only code.** Place `import "server-only";` at the top of `src/server/**` and secret-reading modules such as `src/lib/config/env.ts`.
3. **Explicit public config.** Only `NEXT_PUBLIC_*` non-secret values (or constants in `src/lib/config/site.ts`) may cross into client bundles.
4. **Shared pure modules.** Code in `src/lib/utils/`, `src/lib/security/url.ts`, `src/lib/validation/`, and `src/types/` must stay free of Node-only APIs and secrets so both server and client can safely import them.
5. **No cross-product imports.** Future 18+ code belongs in a separate repository/deployment, never under `src/app/`.
