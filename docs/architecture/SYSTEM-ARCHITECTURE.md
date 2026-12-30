# System Architecture

## 1. Architectural Style

OtakuAtlas starts as a **modular monolith** built on **Next.js App Router** (React Server Components + Route Handlers/Server Actions) with strict TypeScript and Tailwind CSS 4. Microservices are intentionally avoided until real operational scale requires splitting a subsystem.

```text
+-------------------------------------------------------------------+
|                     Clients (Shared Frontend)                     |
|  - Responsive Website (Desktop, Laptop, Tablet, Mobile Browser)   |
|  - Android APK (Capacitor Hosted HTTPS WebView: com.otakuatlas.app)|
+---------------------------------+---------------------------------+
                                  | HTTPS
                                  v
+-------------------------------------------------------------------+
|                OtakuAtlas General (Modular Monolith)              |
|  Next.js App Router  |  Zod Validation  |  Security Headers       |
|  Route Group: (general)  |  API Routes: /api/*                    |
|  Future: server/services/*  |  server/repositories/*              |
+---------------------------------+---------------------------------+
                                  | (Planned Phase 6+)
              +-------------------+-------------------+
              v                                       v
+---------------------------+           +---------------------------+
| PostgreSQL + Drizzle ORM  |           | S3-Compatible Storage     |
| (General DB boundary)     |           | (Media / brand assets)    |
+---------------------------+           +---------------------------+
```

## 2. Website & Android Relationship

- **Single shared frontend:** Both the responsive website and the Android APK consume the same deployed **OtakuAtlas General** Next.js application over HTTPS.
- **Single backend & database:** No duplicated business logic or separate mobile backend.
- **Native bridge:** Capacitor provides native Android capabilities (deep links, share sheet, status bar, splash screen, secure storage when needed) without rewriting UI.
- See [ANDROID-STRATEGY.md](../mobile/ANDROID-STRATEGY.md) for hosted WebView, offline fallback, auth session, and APK release boundaries.

## 3. Planned Backend & Data Domain (Phase 6+)

Database, ORM, migrations, and object storage are **not** provisioned in Phase 0. The planned General data domain comprises:

- **Catalog:** `DiscoveryListing`, `Category`, `Subcategory`, `Platform`, `Game`, `Language`, `Feature`, `ListingVerification`
- **Availability:** `AvailabilityCheck` (strictly SSRF-hardened, policy-compliant, no bypassing login/paywall/anti-bot)
- **Users & Community (optional accounts):** `User`, `Bookmark`, `Collection`, `Review`, `Rating`
- **Moderation & Safety:** `Submission`, `Report`, `ModerationRecord`

When implemented, repositories will sit under `src/server/repositories/` and domain logic under `src/server/services/`, separated from UI components and enforcing `import "server-only"`.

## 4. Product Isolation: General vs. Future 18+

OtakuAtlas **General** and the future **18+** experience are **two independent products**, not a hidden toggle or route group inside one app.

| Boundary | OtakuAtlas General (This Repo) | Future OtakuAtlas 18+ (Separate Project) |
| :--- | :--- | :--- |
| Deployment | Independent host, domain, CI/CD | Independent host, domain, CI/CD |
| Environment | Separate env vars & secrets (`NEXT_PUBLIC_PRODUCT_SCOPE=general`) | Separate env vars & secrets |
| Content Models | SFW-only catalog & validation rules | Separate content models where needed |
| Database Access | Dedicated DB / credentials / least-privilege role | Isolated DB / credentials (no cross-DB reads) |
| Search Indexes | Dedicated General search index | Separate search index |
| Recommendations | Dedicated General pipeline | Separate pipeline |
| Cache Namespaces | `otakuatlas:general:*` | Separate namespace & instance/ACL |
| Authorization | Optional accounts, General roles | Independent auth rules & legal/age-assurance gates |
| Monitoring & Access | Separate logs, alerts, access controls | Separate logs, alerts, access controls |

The current Phase 0 `env.ts` schema enforces `NEXT_PUBLIC_PRODUCT_SCOPE = "general"` as a literal so a misconfigured General deployment fails fast.

## 5. NOVARA Independence

- **NOVARA** is a completely independent project.
- No shared production database, no shared runtime secrets, and no mandatory API coupling.
- Any future cross-project discovery uses ordinary external HTTPS links unless separately authorized.

## 6. Deployment & Environment Strategy

### General Website
- **Environments:** Local (`development`), preview deployments per PR/branch (once Git + CI are configured), and isolated `production`.
- **Transport:** HTTPS enforced end-to-end; security headers set in `next.config.ts` (expanded with CSP once assets/scripts are finalized in Phase 1+).
- **Secrets:** Managed exclusively through hosting platform environment variables; `.env.example` holds placeholder names only.

### Android APK
- Builds against the General `com.otakuatlas.app` identity with release signing keys stored outside source control.
- Detailed in [ANDROID-STRATEGY.md](../mobile/ANDROID-STRATEGY.md).

### Future 18+
- Requires hosting provider policy verification, legal and age-assurance review, and fully isolated infrastructure before any implementation begins.

## 7. Security Foundation

- **Secrets & config:** Server-only Zod-validated env access (`src/lib/config/env.ts`).
- **Authorization:** Server-side enforcement on every mutation and private read (Phase 6+/7+).
- **Input validation & output encoding:** Zod schemas at every trust boundary; React automatic escaping; never render untrusted HTML or execute external scripts.
- **Auth & sessions:** Secure, `HttpOnly`, `SameSite`, HTTPS-only session cookies when optional accounts are introduced; CSRF protection for state-changing requests.
- **Rate limiting:** Applied to auth, submissions, reports, search, and public write endpoints when implemented.
- **External links & SSRF protection:** `src/lib/security/url.ts` enforces `http(s)` and rejects embedded credentials. Any future `AvailabilityCheck` worker must block private/loopback/link-local/metadata IP ranges (IPv4 & IPv6), re-validate redirects, set strict timeouts/byte limits, and never bypass login, paywall, or anti-bot controls.
- **Uploads:** Strict MIME, extension, size, and content verification before storing to private/scoped S3 buckets (no executable uploads).
- **Safe redirects:** Only allow same-origin relative paths or explicitly allow-listed destinations.
- **Security headers:** Baseline `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `poweredByHeader: false` configured now; HSTS and CSP tuned at deployment/Phase 1+.
- **Privacy-conscious analytics:** Avoid invasive third-party trackers; minimize PII collection.
