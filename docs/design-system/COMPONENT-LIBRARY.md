# Component Library

All Phase 1 reusable UI primitives live under `src/components/ui/` and are re-exported from `src/components/ui/index.ts`. Shell and navigation components live under `src/components/layout/` and `src/components/navigation/`.

## 1. Application Shell (`src/components/layout/` & `src/components/navigation/`)

| Component | Purpose |
| :--- | :--- |
| `AppShell` | Global wrapper with skip link, `SiteHeader`, `MainContainer`, `SiteFooter`, `SearchOverlay`, and `CommandMenu` (`Cmd/Ctrl+K`). |
| `SiteHeader` | Sticky frosted header (`oa-glass`), safe-area top padding, responsive layout with zero horizontal overflow. |
| `BrandLogo` | Custom SVG geometric compass/star-portal emblem + `OtakuAtlas` wordmark (`compact`, `showTagline` variants). |
| `DesktopNavigation` | Primary nav links (`Discover`, `Anime`, `Manga`, `Novels`, `Games`, `Explore`) with active route underline indicator. |
| `MobileNavigation` | Slide-over accessible drawer with search trigger, `48px` touch targets, theme switcher, and safe-area padding. |
| `SearchTrigger` | Compact icon trigger below `md`, pill trigger with `⌘K` shortcut hint on `md+`. |
| `ThemeToggle` | Compact dropdown menu (header) or segmented pill (`compact={false}`) switching `dark`, `light`, and `system`. |
| `AccountEntry` / `UserMenu` | Optional-account entry point and dropdown menu foundation (unauthenticated until Phase 7). |
| `SiteFooter` | Multi-column footer (brand + tagline, Product, Categories, Company with explicit contact placeholder, SFW note, copyright). |
| `MainContainer`, `PageContainer`, `SectionContainer` | Semantic layout wrappers enforcing container max-width (`80rem`), fluid gutters, and safe-area insets. |
| `Breadcrumbs` | Semantic `<nav aria-label="Breadcrumb"><ol>` trail with `aria-current="page"`. |

## 2. Buttons (`src/components/ui/button.tsx`)

| Component | Variants / Sizes | Notes |
| :--- | :--- | :--- |
| `Button` (base) | `primary`, `secondary`, `outline`, `ghost`, `destructive` × `sm`, `md`, `lg` | Defaults to `type="button"`, supports `isLoading`, `leftIcon`, `rightIcon`. |
| `PrimaryButton` | Fixed `primary` | Main call-to-action with controlled indigo hover glow. |
| `SecondaryButton` | Fixed `secondary` | Elevated surface action. |
| `OutlineButton` | Fixed `outline` | Bordered action with cyan hover accent. |
| `GhostButton` | Fixed `ghost` | Subtle inline/toolbar action. |
| `DestructiveButton` | Fixed `destructive` | Semantic rose error styling. |
| `IconButton` | `label` required | Enforces `aria-label` and `40px+` minimum hit area on `md`/`lg`. |

## 3. Inputs (`src/components/ui/input.tsx`)

- `TextInput`, `SearchInput` (with clear button), `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch` (`role="switch"`, `aria-checked`).
- All form fields auto-wire `useId()`, `<label htmlFor>`, `aria-invalid`, and `aria-describedby` for helper/error messages.

## 4. Surfaces (`src/components/ui/surface.tsx`)

- `Card`, `GlassCard`, `ElevatedCard` (official card gradient), `InteractiveCard` (hover elevation + controlled indigo glow), `Panel`, `SectionHeading`, `Divider` (plain or centered label).

## 5. Feedback (`src/components/ui/feedback.tsx` & `src/components/ui/toast.tsx`)

- `Badge` (`neutral`, `brand`, `violet`, `cyan`, `mint`, `gold`, `error`, `warning`)
- `StatusBadge` (`verified`, `online`, `pending`, `offline`, `beta`)
- `Tooltip` (CSS hover + focus-within; never sole carrier of essential info on touch devices)
- `Skeleton` (reduced-motion safe shimmer)
- `LoadingState`, `EmptyState`, `ErrorState`
- `ToastProvider` + `useToast()` (`info`, `success`, `warning`, `error`, `aria-live="polite"`, max 4 stacked, safe-area bottom offset)

## 6. Overlays (`src/components/ui/overlay.tsx` & `src/components/ui/command-menu.tsx`)

- `Dialog` (modal backdrop, Escape & outside click dismiss, body scroll lock, `aria-modal`, `aria-labelledby`)
- `Dropdown` + `DropdownItem` (`role="menu"`, `role="menuitem"`)
- `Popover` (Escape & outside click dismiss)
- `Tabs` (`role="tablist"`, Left/Right arrow navigation)
- `ExpandablePanel` (accessible accordion button with `aria-expanded` & `aria-controls`)
- `CommandMenu` (`Cmd/Ctrl+K` quick jump modal with client filter)
- `SearchOverlay` (UI foundation only — no backend connected)

## 7. Discovery Card Foundations (`src/components/ui/discovery-cards.tsx`)

- `DiscoveryCard` (validates outbound `href` with `getSafeExternalHref()` from `src/lib/security/url.ts`, `rel="noopener noreferrer"`)
- `CategoryCard`
- `FeaturedCard` (official cosmic gradient + brand top hairline)
- `PlatformCard`
- `GameCard`
- `CollectionCard`

## 8. Usage Conventions

- Import from `@/components/ui` when consuming multiple primitives.
- Keep `"use client"` strictly on interactive leaves.
- Never hardcode hex values; extend tokens in `src/styles/tokens.css` instead.
- All General components must remain strictly SFW and free of invented business/contact data.
