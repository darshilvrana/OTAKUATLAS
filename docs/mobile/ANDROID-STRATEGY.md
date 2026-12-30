# Android & Capacitor Strategy

> **Phase 0 status:** Architecture documented only. Capacitor packages, native `android/` project files, and APK builds are **not** initialized or verified in this phase. (Note: `java` / Android SDK were not detected on this workstation during Phase 0 inspection.)

## 1. Core Architecture

- **Single shared frontend:** The Android application wraps the deployed **OtakuAtlas General** HTTPS website inside a **Capacitor** native Android WebView shell (`hosted server.url` strategy).
- **Planned Android Package ID:** `com.otakuatlas.app`
- **No duplicated codebase:** Business logic, UI components, API routes, and database access live once in the General Next.js application.
- **Independent product boundary:** The future 18+ product must **not** share this package ID, WebView origin, signing key, or app config.

## 2. How Website & Android Connect

1. **Web deployment:** OtakuAtlas General runs at its production HTTPS domain (e.g., `https://<production-domain>`).
2. **Hosted WebView loading:** In Capacitor configuration (`capacitor.config.ts`), `server.url` points to the HTTPS production origin, with `androidScheme: "https"` and `cleartext: false` in production.
3. **API communication:** The WebView talks to the same-origin `/api/*` endpoints directly over HTTPS — avoiding unnecessary cross-origin complexity.
4. **External links:** External platform links opened from discovery listings must **not** be added to `server.allowNavigation`; they should open in the device's system browser (or Custom Tabs) so untrusted third-party sites never gain access to the Capacitor bridge or app session.
   - Do **not** add API endpoints to `server.allowNavigation`.
5. **Store review & production caveat:** Official Capacitor documentation notes `server.url` is primarily designed for live-reload development and advises care when shipping a pure remote-URL wrapper in production (Google Play scrutinizes thin web wrappers without offline handling or native value). Adding a polished offline fallback, native navigation/share/deep-link polish, and clear native UX helps satisfy quality expectations.

## 3. Authentication & Sessions in WebView

- When optional accounts are added (Phase 7+), prefer **same-origin `HttpOnly`, `Secure`, `SameSite=Lax` cookies** served over HTTPS from the hosted domain.
- Verify Android WebView cookie persistence and third-party/OAuth redirect behavior (prefer system browser / App Links for OAuth callbacks rather than embedded WebView popups, which Google OAuth blocks).
- Never embed long-lived admin tokens or API secrets inside the APK bundle.
- Keep native-only secrets/tokens (if ever introduced, e.g., push tokens) in Android Keystore-backed secure storage via a maintained Capacitor plugin.

## 4. Native Capabilities Plan

Add Capacitor plugins incrementally only when a phase calls for them:
- Splash Screen & Status Bar theming (matching `#0B1020`)
- Native Share Sheet (sharing discovery listings/collections)
- App Links / Deep Links (`https://<domain>/...` -> in-app navigation)
- Network status detection (paired with offline fallback)
- External browser / Custom Tabs for outbound discovery links
- Optional push notifications / haptic feedback (later phases)

## 5. Offline Fallback Strategy

- Bundle a lightweight local fallback HTML page (e.g., `error.html`) inside Capacitor's `webDir`.
- Set `server.errorPath` to that local file so Capacitor gracefully displays a branded offline/retry screen instead of a raw WebView error when the hosted URL cannot be reached.
- Optionally pair with a conservative service worker / read-only cache for shell assets later (never cache authenticated private responses indiscriminately).

## 6. Web Update vs. New APK Release Matrix

| Change Type | Requires New APK? |
| :--- | :--- |
| UI copy, layout, themes, CSS, animations | No (ships via web deployment) |
| New General pages, cards, filters, search logic | No (ships via web deployment) |
| Backend API, validation, database, ranking updates | No (ships via web deployment) |
| Adding/upgrading Capacitor plugins or native permissions | **Yes** |
| Changing `appId`, `appName`, app icon, splash assets | **Yes** |
| Updating `capacitor.config.ts` (`server.url`, `errorPath`, `allowNavigation`) | **Yes** |
| Android Gradle/SDK/targetSdk or security-network-config changes | **Yes** |
| Updating bundled local offline fallback HTML | **Yes** |

## 7. Build, Signing & Release Requirements (Future Mobile Phase)

- Install JDK (matching Capacitor/Gradle requirements), Android Studio / Android SDK, and `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`.
- Store release keystore (`.jks`/`.keystore`) and passwords strictly outside Git (already ignored in `.gitignore`).
- Track `versionCode` (monotonically increasing) and `versionName` for every APK/AAB release.
- Verify HTTPS certificate validity, deep links, external link isolation, offline screen, and back-button handling on real Android devices before release.
- Never claim Android integration or APK builds are complete until actually executed and tested.
