# Architecture Decisions

Key confirmed product and technical decisions as of Phase 0.

## 1. Confirmed Product Decisions

| Decision | Choice | Rationale |
| :--- | :--- | :--- |
| Brand | **OtakuAtlas** | Clear, memorable discovery brand identity. |
| Tagline | **Discover your next world.** | Aligns with anime-inspired exploration across platforms, games, and communities. |
| Product Scope | Discovery directory (General-first) | Legitimate platform metadata & comparison only; no streaming, manga/novel hosting, piracy, or paywall/anti-bot bypassing. |
| Deployment Separation | Separate General & future 18+ deployments | Prevents accidental content leakage and allows independent hosting, legal compliance, data access, search, and monitoring. |
| Accounts | Optional accounts | Visitors can discover immediately; accounts unlock bookmarks, collections, reviews, and ratings in later phases. |
| Target Platforms | Responsive website + Android APK (Capacitor) | Broad web reach plus installable Android experience from one codebase. |
| NOVARA | Completely independent | No shared production DB or mandatory API dependency; ordinary external links only unless separately authorized. |

## 2. Phase 0 Technology Decisions

### ADR-001: Modular Monolith with Next.js App Router
- **Decision:** Start with a single Next.js `16.5.3` App Router application rather than separate frontend/backend services.
- **Why:** Minimizes operational overhead while keeping clean server/client and service/repository boundaries so modules can be extracted later if scale demands it.
- **Trade-off:** Requires discipline enforcing `server-only` boundaries and avoiding tight coupling inside route handlers.

### ADR-002: Minimal Dependency Installation in Phase 0
- **Decision:** Install only `next`, `react`, `react-dom`, `zod`, `server-only`, Tailwind CSS 4, TypeScript, and ESLint.
- **Why:** Avoids version churn, unused bundle weight, and premature lock-in for animation/3D/state/DB/mobile packages whose phases have not started.

### ADR-003: Pin TypeScript 5.9.3 & ESLint 9.39.5
- **Decision:** Pin `typescript@5.9.3` and `eslint@9.39.5` instead of latest major versions (`typescript@7.x`, `eslint@10.x`).
- **Why:** `eslint-config-next@16.5.3` declares `peerDependencies: { eslint: ">=9.0.0", typescript: ">=4.8.4 <6.1.0" }`. Pinning keeps linting and typechecking cleanly compatible.

### ADR-004: Tailwind CSS 4 CSS-First Setup
- **Decision:** Use Tailwind CSS `4.3.5` with `@tailwindcss/postcss` and CSS-first configuration (`@import "tailwindcss";` and `@theme` in Phase 1).
- **Why:** Matches official Next.js + Tailwind v4 guidance without legacy `tailwind.config.js` overhead.

### ADR-005: Zod v4 for Trust-Boundary Validation
- **Decision:** Adopt `zod@4.6.7` for environment config (`src/lib/config/env.ts`) and external URL checks (`src/lib/security/url.ts`), and reuse it for API/form validation in future phases.
- **Why:** Single schema language across server and client boundaries with strict TypeScript inference.

### ADR-006: Single Shared Frontend for Web & Android (Capacitor)
- **Decision:** Target a Capacitor Android shell (`com.otakuatlas.app`) pointing to the hosted HTTPS General application rather than building a second native UI.
- **Why:** Eliminates duplicated UI/business logic and allows most web updates to ship without rebuilding an APK, while keeping native plugin hooks and offline fallback explicit.
- **Trade-off:** Requires careful attention to offline fallback (`errorPath`), session cookies in WebView, and Play Store wrapper-app review guidelines.

### ADR-007: Planned Database & ORM (PostgreSQL + Drizzle)
- **Decision:** Standardize on PostgreSQL + Drizzle ORM for Phase 6, without provisioning it in Phase 0.
- **Why:** Strong relational integrity for categories/listings/verifications/reviews and lightweight, type-safe SQL-first queries compatible with Next.js serverless and Node runtimes.
