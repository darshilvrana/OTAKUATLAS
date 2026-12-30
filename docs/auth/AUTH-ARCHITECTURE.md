# Authentication & Authorization Architecture (Phase 7)

OtakuAtlas (General) implements **optional, server-enforced authentication** built on top of the Phase 6 PostgreSQL + Drizzle ORM foundation. Public discovery routes remain accessible without registration or login.

## 1. Library Selection & Rationale

- **Chosen library:** [`better-auth`](https://www.better-auth.com/) `1.7.32` with `@better-auth/drizzle-adapter` `1.7.32`.
- **Compatibility:** Supports Next.js `16.5.3` App Router (`nextCookies()` plugin, `toNextJsHandler`), React `19.3.1`, Drizzle ORM `0.45.4`, `drizzle-kit` `0.31.11`, and `pg` `8.23.1`.
- **Why Better Auth instead of custom auth:** Maintained, database-backed session lifecycle, native PostgreSQL Drizzle adapter, built-in `scrypt` password hashing, CSRF/origin checks, configurable database-backed rate limiting, OAuth provider adapters, and typed `additionalFields` with `input: false` to block client-side privilege escalation.

## 2. Database Schema (`src/db/schema/auth.ts`)

Migration: `drizzle/migrations/0001_auth_tables.sql`.

| Table | Purpose | Notable Constraints |
| :--- | :--- | :--- |
| `users` | Account identity, RBAC role, status | UUID PK, unique `email`, unique `email_normalized` (`CHECK email_normalized = lower(btrim(email))`), `role` enum (`USER`/`MODERATOR`/`ADMIN`/`OWNER`, default `USER`), `status` enum (`ACTIVE`/`SUSPENDED`/`DISABLED`, default `ACTIVE`), `last_login_at` |
| `sessions` | Server-side sessions | UUID PK, unique `token`, `expires_at`, FK `user_id` → `users.id` (`ON DELETE CASCADE`) |
| `accounts` | Password credentials & OAuth accounts | UUID PK, unique `(provider_id, account_id)`, FK `user_id` → `users.id` (`ON DELETE CASCADE`), `scrypt`-hashed `password` |
| `verifications` | Email verification & password reset records | UUID PK, indexed hashed `identifier`, `value`, `expires_at` |
| `rate_limits` | Database-backed auth rate limits | UUID PK, unique `key`, `count`, `last_request` (`bigint` ms) |

> **Honest note on token storage:** Passwords are hashed using Better Auth's built-in **`scrypt`** hashing (`accounts.password`). Verification and password-reset identifiers are **SHA-256 hashed at rest** via `verification: { storeIdentifier: "hashed" }`. Session lookup tokens in `sessions.token` are stored as generated opaque tokens by Better Auth (paired with signed `HttpOnly` cookies); they are **not** additionally hashed in PostgreSQL.

## 3. Security Controls

- **Cookies:** `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` enabled automatically in production (`NODE_ENV === "production"`).
- **Sessions:** 7-day expiry (`expiresIn`), 24-hour refresh/rotation (`updateAge`), invalidated on sign-out and password reset (`revokeSessionsOnPasswordReset: true`).
- **Password policy (`src/lib/validation/auth.ts`):** 10–128 characters, requiring at least one lowercase letter, one uppercase letter, and one digit.
- **Privilege-escalation protection:**
  - All Zod auth schemas use `.strict()` so unexpected keys (`role`, `status`, `emailVerified`) fail validation.
  - Better Auth `user.additionalFields` sets `input: false` on `emailNormalized`, `role`, `status`, and `lastLoginAt`.
  - `databaseHooks.user.create.before` forcibly assigns `role: "USER"` and `status: "ACTIVE"`.
- **Account status enforcement:** `databaseHooks.session.create.before` rejects non-`ACTIVE` (`SUSPENDED` / `DISABLED`) users with `403`, and `getCurrentSession()` re-checks `isActiveAccount(status)` on every request.
- **Rate limiting (`storage: "database"`):**
  - Default: 60 requests / 60s
  - `/sign-in/email`: 8 requests / 60s
  - `/sign-up/email`: 5 requests / 300s
  - `/request-password-reset`: 5 requests / 300s
- **Account enumeration & open redirects:** Generic error messages on login/reset failures; `getSafeRedirectPath()` (`src/lib/auth/redirects.ts`) allows only safe relative paths.

## 4. Roles & Permissions (`src/lib/auth/permissions.ts`)

| Role | `catalog:read_public` | `account:read_own` / `update_own` | `submission:moderate` | `catalog:manage` / `users:manage` | `roles:assign` / `system:owner` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `USER` (default) | Yes | Yes | No | No | No |
| `MODERATOR` | Yes | Yes | Yes | No | No |
| `ADMIN` | Yes | Yes | Yes | Yes (USER/MOD only) | No |
| `OWNER` | Yes | Yes | Yes | Yes | Yes |

Server helpers (`src/lib/auth/session.ts`): `getCurrentSession()`, `getCurrentUser()`, `requireAuth()`, `requireRole(role)`, `requirePermission(permission)`. All fail closed when auth is unconfigured or the user is inactive.

## 5. Environment Configuration

Copy `.env.example` to `.env.local` (never commit secrets):

| Variable | Required for Auth | Purpose |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (`postgres://` or `postgresql://`) |
| `AUTH_SECRET` | Yes | Secret string, **minimum 32 characters** (e.g. `openssl rand -base64 32`) |
| `AUTH_URL` | Recommended | Canonical base URL for callbacks/cookies (falls back to `NEXT_PUBLIC_SITE_URL`) |
| `EMAIL_PROVIDER_API_KEY` / `EMAIL_FROM` | Optional | Enables transactional mail adapter status (adapter must be wired in `src/lib/auth/server.ts`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional | Enables Google OAuth button & handler when both are set |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | Optional | Enables Discord OAuth button & handler when both are set |

When `DATABASE_URL` or `AUTH_SECRET` is missing:
- Public browsing on all 13 discovery routes continues normally without errors.
- `/api/auth/[...all]` returns `503 AUTH_UNAVAILABLE`.
- `/api/auth/capabilities` returns safe booleans (`{ configured: false, emailPassword: true, emailDeliveryConfigured: false, oauthProviders: { google: false, discord: false } }`).
- Auth UI pages (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/account`) display honest configuration notices instead of failing or faking email delivery.
- Navigation shell skips `useSession()` polling when `authConfigured` is `false` to prevent console 503 noise.

## 6. Routes & UI

- `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/account` (`export const dynamic = "force-dynamic"`).
- `AccountEntry` / `UserMenu` (`src/components/navigation/account-entry.tsx`), `MobileNavigation` (`src/components/navigation/mobile-navigation.tsx`), and `CommandMenu` (`src/components/ui/command-menu.tsx`) integrate live session state and real account links.
- API handlers: `src/app/api/auth/[...all]/route.ts`, `src/app/api/auth/capabilities/route.ts`.

## 7. Email Delivery & OAuth Status

- **Email delivery:** **Not wired to a provider yet.** `sendVerificationEmail` and `sendResetPassword` log a safe warning without tokens when unconfigured; the UI explicitly warns that email delivery is unavailable and never claims emails were sent.
- **OAuth:** Google and Discord handlers mount dynamically **only** when their environment variables are provided. No OAuth credentials are hardcoded or invented.

## 8. Verification Status

- Unit tests (`tests/auth/auth.test.ts`): validation, `.strict()` privilege-escalation rejection, open-redirect checks, RBAC matrix, and inactive-account denial.
- Live PostgreSQL migration (`0001_auth_tables.sql`) and live session integration tests remain **blocked** until a PostgreSQL instance, `DATABASE_URL`, and `AUTH_SECRET` are provisioned.
