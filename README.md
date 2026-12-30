# OtakuAtlas

**Discover your next world.**

OtakuAtlas is a premium anime-inspired discovery platform for exploring and comparing legitimate entertainment websites, platforms, games, and communities.

> **Current status:** Phase 11 — Community, Reviews, Submissions & Moderation (General product only; live PostgreSQL/`AUTH_SECRET` provisioning and S3 object storage pending).

## Product Boundaries

- Discovery directory only — **not** a streaming host, novel/manga host, or piracy platform.
- Does not bypass login walls, paywalls, or anti-bot protections.
- General contains zero NSFW content.
- Future 18+ experience is architecturally isolated as a separate deployment (not implemented in this repo/phase).
- **NOVARA** remains completely independent with no shared production database or mandatory API dependency.

## Technology Stack (Phase 0 Foundation)

| Layer | Technology | Version |
| :--- | :--- | :--- |
| Framework | Next.js (App Router) | `16.5.3` |
| UI Runtime | React / React DOM | `19.3.1` |
| Language | TypeScript (strict) | `5.9.3` |
| Styling | Tailwind CSS (PostCSS v4) | `4.3.5` |
| Validation | Zod | `4.6.7` |
| Server Boundary | `server-only` | `0.0.1` |
| Linting | ESLint (flat config) + `eslint-config-next` | `9.39.5` / `16.5.3` |
| UI Helpers | `lucide-react` / `clsx` / `tailwind-merge` | `1.97.0` / `2.1.1` / `3.7.3` |

Planned for later phases (intentionally **not** installed yet): PostgreSQL, Drizzle ORM, S3-compatible object storage, Motion for React, GSAP, Anime.js, Three.js / React Three Fiber, Zustand, TanStack Query, and Capacitor (Android APK).

## Local Setup

Prerequisites:
- Node.js `>=20.9.0` (verified on `v24.22.0`)
- npm (verified on `11.19.1`)

```bash
npm install
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Health endpoint: `GET http://localhost:3000/api/health`.

## Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Run production server |
| `npm run lint` | Run ESLint flat config (`eslint .`) |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |

## Conventions

- **Server/client separation:** Use `import "server-only"` for server-only modules such as `src/lib/config/env.ts`. Never expose secrets via `NEXT_PUBLIC_*`.
- **Safe links:** Validate external URLs with `src/lib/security/url.ts` before rendering external anchors.
- **No premature dependencies:** Add libraries only in the phase that needs them after verifying docs, compatibility, and licenses.
- **No direct pushes/deploys:** Deployments and APK releases require explicit authorization.

## Documentation

- [System Architecture](docs/architecture/SYSTEM-ARCHITECTURE.md)
- [Project Structure](docs/architecture/PROJECT-STRUCTURE.md)
- [Architecture Decisions](docs/decisions/ARCHITECTURE-DECISIONS.md)
- [Color & Brand Design System](docs/design-system/COLOR-AND-BRAND.md)
- [Component Library](docs/design-system/COMPONENT-LIBRARY.md)
- [Interaction & Accessibility Guidelines](docs/design-system/INTERACTION-GUIDELINES.md)
- [Android & Capacitor Strategy](docs/mobile/ANDROID-STRATEGY.md)
- [Authentication & Authorization](docs/auth/AUTH-ARCHITECTURE.md)
- [Admin Dashboard & Catalog Management](docs/admin/ADMIN-ARCHITECTURE.md)
- [Search & Discovery Architecture](docs/database/SEARCH-ARCHITECTURE.md)
- [Recommendation Engine Architecture](docs/recommendations/RECOMMENDATION-ARCHITECTURE.md)
- [Community, Reviews & Moderation](docs/community/COMMUNITY-AND-MODERATION.md)
- [Implementation Roadmap](docs/roadmap/IMPLEMENTATION-ROADMAP.md)
