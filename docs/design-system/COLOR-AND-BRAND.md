# Color, Brand & Design System Specification

> **Phase 1 status:** Implemented in `src/styles/tokens.css`, `src/app/globals.css`, `src/lib/theme/theme-script.ts`, and `src/components/theme/theme-provider.tsx`.

## 1. Brand Identity

- **Name:** OtakuAtlas
- **Tagline:** Discover your next world.
- **Visual Direction:** Futuristic, anime-inspired editorial discovery universe — crisp layering, restrained indigo/violet/cyan accents, dark-first atmosphere, high readability.
- **Default Theme:** **Dark** (`html.dark`, `[data-theme="dark"]`). Light theme is fully supported (`[data-theme="light"]`, `.light`).
- **Scope:** General (SFW only).

## 2. Official Dark Theme Palette (Default)

| Role | CSS Variable | Tailwind Token | Hex |
| :--- | :--- | :--- | :--- |
| Main background | `--oa-bg-main` | `bg-bg-main` | `#0B1020` |
| Secondary background | `--oa-bg-secondary` | `bg-bg-secondary` | `#10182B` |
| Card surface | `--oa-surface-card` | `bg-surface-card` | `#151E35` |
| Elevated surface | `--oa-surface-elevated` | `bg-surface-elevated` | `#1C2945` |
| Primary brand | `--oa-brand-primary` | `brand-primary` | `#635BFF` |
| Primary hover | `--oa-brand-primary-hover` | `brand-primary-hover` | `#7C75FF` |
| Secondary brand | `--oa-brand-secondary` | `brand-secondary` | `#A855F7` |
| Accent cyan | `--oa-accent-cyan` | `accent-cyan` | `#22D3EE` |
| Discovery mint | `--oa-accent-mint` | `accent-mint` | `#34D399` |
| Premium gold | `--oa-accent-gold` | `accent-gold` | `#F5C451` |
| Primary text | `--oa-text-primary` | `text-text-primary` | `#F8FAFC` |
| Secondary text | `--oa-text-secondary` | `text-text-secondary` | `#B8C0D9` |
| Muted text | `--oa-text-muted` | `text-text-muted` | `#7E8AA6` |
| Border | `--oa-border` | `border-border` | `#283550` |
| Error | `--oa-status-error` | `status-error` | `#FB7185` |
| Success | `--oa-status-success` | `status-success` | `#34D399` |
| Warning | `--oa-status-warning` | `status-warning` | `#FBBF24` |

## 3. Official Brand Gradients

| Gradient | Utility Class | Definition (Dark) |
| :--- | :--- | :--- |
| Primary Brand Gradient | `.oa-gradient-brand` / `.oa-text-gradient-brand` | `linear-gradient(110deg, #635BFF, #A855F7, #22D3EE)` |
| Cosmic Background Gradient | `.oa-gradient-cosmic` | `linear-gradient(110deg, #0B1020, #20214D, #42246A)` |
| Card Gradient | `.oa-gradient-card` | `linear-gradient(110deg, #151E35, #24345A)` |

## 4. Official Light Theme Palette

| Role | CSS Variable | Hex |
| :--- | :--- | :--- |
| Background | `--oa-bg-main` | `#F7F8FC` |
| Surface | `--oa-surface-card` | `#FFFFFF` |
| Elevated surface | `--oa-surface-elevated` | `#F0F2FA` |
| Primary text | `--oa-text-primary` | `#111827` |
| Secondary text | `--oa-text-secondary` | `#475569` |
| Primary brand | `--oa-brand-primary` | `#5148E5` |
| Secondary brand | `--oa-brand-secondary` | `#9333EA` |
| Accent | `--oa-accent-cyan` | `#0891B2` |
| Border | `--oa-border` | `#E2E8F0` |

Light mode adds calibrated accessible status/muted tones (`--oa-text-muted: #5B667A`, `--oa-accent-mint: #059669`, `--oa-accent-gold: #B45309`, `--oa-status-error: #E11D48`, `--oa-status-warning: #B45309`) to preserve contrast on `#FFFFFF` and `#F0F2FA`.

## 5. Typography System

Loaded via `next/font/google` in `src/app/layout.tsx` with `display: "swap"` and `subsets: ["latin"]`:

- **Display / Headings:** `Space Grotesk` (`500`, `600`, `700`) → `--font-display`
- **UI & Body:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`) → `--font-sans`
- **Metadata / Shortcuts / IDs:** `JetBrains Mono` (`400`, `500`) → `--font-mono`
- **Numeric values (ratings/counts):** `.oa-tabular` (`font-variant-numeric: tabular-nums`)

Fluid heading scale:
- `--oa-text-display`: `clamp(2.15rem, 4.4vw, 3.75rem)`
- `--oa-text-h1`: `clamp(1.75rem, 3.2vw, 2.75rem)`
- `--oa-text-h2`: `clamp(1.375rem, 2.2vw, 2rem)`
- `--oa-text-h3`: `clamp(1.125rem, 1.5vw, 1.375rem)`
- `--oa-text-body`: `0.9375rem`
- `--oa-text-caption`: `0.75rem`

## 6. Design-Token Conventions

- Define all palette, gradient, spacing, radius, shadow, glow, motion, layout, safe-area (`env(safe-area-inset-*)`), and z-index tokens centrally in `src/styles/tokens.css`.
- Bridge tokens into Tailwind CSS 4 utility classes inside `src/app/globals.css` (`@theme inline`).
- **Rule:** Never scatter raw hex values inside UI components; reference semantic Tailwind classes or `var(--oa-*)` custom properties.
- **Colour balance:** Indigo dominates, violet adds atmosphere, cyan marks interactive focus, gold marks special highlights, and mint signals discovery/verification.

## 7. Theme Behaviour

- **Default:** Dark theme on first visit when no preference is stored.
- **Persistence:** Saved in `localStorage` under `otakuatlas-theme` (`"dark" | "light" | "system"`).
- **System Detection:** Selecting `"system"` tracks `prefers-color-scheme` live via `matchMedia`.
- **No-Flash & Hydration Safety:** `THEME_INIT_SCRIPT` runs synchronously inside `<head>` before first paint. `<html suppressHydrationWarning>` plus `useSyncExternalStore` in `ThemeProvider` avoid React hydration mismatches.

## 8. Approved UI Resource Ecosystem

- **Component Libraries:** Origin UI (`https://www.originkit.dev/components`), Cursify (`https://cursify.ui-layouts.com/components`), Uiverse (`https://uiverse.io/elements`), React Bits (`https://reactbits.dev/get-started/index`)
- **3D:** Three.js (`https://threejs.org/`), React Three Fiber (`https://r3f.docs.pmnd.rs/`)
- **Animation:** GSAP (`https://gsap.com/`), Motion (`https://motion.dev/`), Anime.js (`https://animejs.com/`), Animista (`https://animista.net/`)
- **Framework & Styling:** Next.js (`https://nextjs.org/`), React (`https://react.dev/`), TypeScript (`https://www.typescriptlang.org/`), Tailwind CSS (`https://tailwindcss.com/`)

### Policy
- Check official docs, licenses, and compatibility before adopting external components.
- In Phase 1, components were authored directly against OtakuAtlas tokens using `lucide-react`, `clsx`, and `tailwind-merge` (no external component library bundles added yet).
- Complex 3D hero scenes and advanced animation engines belong to later phases.
