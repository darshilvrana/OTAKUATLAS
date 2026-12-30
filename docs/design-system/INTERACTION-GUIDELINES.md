# Interaction & Accessibility Guidelines

## 1. Animation Principles

- **Purposeful, not decorative clutter:** Animate only interactions that clarify hierarchy, state change, or spatial context (menus, dialogs, drawers, hovers, tabs, toasts).
- **Duration tokens:**
  - Fast (`--oa-duration-fast: 150ms`): button hovers, focus rings, toggles, tooltips.
  - Standard (`--oa-duration-standard: 240ms`): modals, drawers, dropdowns, toast entrances, tab fades.
  - Slow (`--oa-duration-slow: 420ms`): reserved for future editorial/cinematic transitions.
- **Easing curves:**
  - `--oa-ease-standard: cubic-bezier(0.22, 1, 0.36, 1)`
  - `--oa-ease-emphasized: cubic-bezier(0.16, 1, 0.3, 1)`
- **No scroll hijacking:** Native scrolling remains untouched across desktop and Android WebViews.

## 2. Hover, Focus & Active States

- Every interactive control must show a visible `:focus-visible` ring (`2px solid var(--oa-focus-ring)` with `2px` offset).
- **Hover effects are enhancements, not requirements:** No feature or critical label may be hidden strictly behind hover (crucial for touchscreens and the future Capacitor Android APK).
- Controlled glow shadows (`--oa-glow-indigo`, `--oa-glow-violet`, `--oa-glow-cyan`) are used selectively on primary CTAs, featured/interactive cards, and active switches.

## 3. Reduced Motion

- `src/app/globals.css` includes a global `@media (prefers-reduced-motion: reduce)` rule that collapses animation/transition durations and disables smooth scrolling for users requesting reduced motion.
- Future Motion/GSAP/Three.js work must also respect `prefers-reduced-motion` explicitly in JavaScript.

## 4. Responsive & Android WebView Guidelines

- Target viewport widths: `320px`, `360px`, `375px`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`, and `1920px`.
- Prevent horizontal overflow (`overflow-x: clip` on `html`/`body`, `min-w-0` on flex/grid children).
- Touch targets should meet `40px–48px` height (`MobileNavigation` drawer links use `min-h-[48px]`).
- Apply `viewportFit: "cover"` and `--oa-safe-top/right/bottom/left` (`env(safe-area-inset-*)`) to sticky headers, footers, drawers, and toast viewports so future Capacitor Android edge-to-edge layouts remain clear of system bars and notches.

## 5. Accessibility Checklist

- Semantic landmarks (`<header>`, `<nav>`, `<main id="main-content">`, `<footer>`).
- Skip-to-content link as first focusable element.
- Semantic `<button>` / `<a>` elements — never clickable `<div>` elements.
- Dialogs and drawers use `role="dialog"`, `aria-modal="true"`, Escape dismissal, and body scroll locking.
- Form inputs associate `<label htmlFor>`, `aria-invalid`, and `aria-describedby` error/helper text.
- Icon-only buttons require explicit `aria-label`.
- Live regions (`aria-live="polite"`) announce toast notifications and `LoadingState`.
