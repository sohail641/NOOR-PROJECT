# NOOR Design System

This document records the active NOOR design system implemented in `tailwind.config.js`, `src/index.css`, `index.html`, `src/components/`, and `src/pages/`.

---

## 1. Color Palette & Contrast Ratios

All contrast ratios are computed using WCAG 2.1 relative luminance against each token's usual background.

### Surfaces & Backgrounds
| Token (`tailwind.config.js`) | Hex | Usual Usage | Contrast vs Usual Pair |
|---|---|---|---|
| `noor-background` | `#F4EFE1` | App canvas (`body`, `AppLayout`, `index.html` `theme-color`) | Base canvas (`9.12:1` vs `#473C33`) |
| `noor-surface` | `#FCF8EE` | Top bar, mobile header, card hover surface, secondary containers | `9.98:1` vs `#473C33` |
| `noor-surface-remembrance` | `#FFF6E7` | `A moment of remembrance` card background | `9.85:1` vs `#473C33` |
| `noor-surface-remembrance-hover` | `#FCF0DB` | `A moment of remembrance` hover state | `9.35:1` vs `#473C33` |
| `noor-surface-badge` | `#F5E7CC` | Icon pill badges, Arabic highlight box, Tasbeeh active item | `8.74:1` vs `#473C33` |
| `noor-card` | `#FFFDFA` | Primary card surface (`Card`, `WorshipStatCard`, `PrayerHeroCard` strip) | `10.45:1` vs `#473C33` |
| `noor-card-hover` | `#F5F1E8` | Inset metric panels, default prayer time cells, hover states | `9.30:1` vs `#473C33` |
| `noor-input` | `#F4EFE4` | Form inputs and `<select>` fields | `9.13:1` vs `#473C33` |

### Borders & Dividers
| Token (`tailwind.config.js`) | Hex | Usual Usage | Contrast vs Usual Background |
|---|---|---|---|
| `noor-border` | `#DDD0BA` | Section dividers, table borders, input borders, prayer cell borders | `1.53:1` vs `#FFFDFA` (decorative divider) |
| `noor-border-button` | `#CBB99E` | Outline CTA button border (`WorshipStatCard`) | `1.94:1` vs `#FFFDFA` |
| `noor-border-accent` | `#B56E3B` | Card outlines (`WorshipStatCard`, `PrayerHeroCard`, `Card`) | **`4.19:1`** vs `#FFFDFA`, **`3.88:1`** vs `#F4EFE1` (passes WCAG AA 3:1 UI contrast) |

### Sidebar (Espresso)
| Token (`tailwind.config.js`) | Hex | Usual Usage | Contrast vs `#473C33` |
|---|---|---|---|
| `noor-sidebar` | `#473C33` | Desktop sidebar, auth brand panel, hover CTA background | Base dark surface |
| `noor-sidebar-border` | `#645447` | Sidebar divider & right border | `1.44:1` (structural divider) |
| `noor-sidebar-muted` | `#E0D0BA` | Inactive nav labels, group headers, footer caption | **`6.95:1`** vs `#473C33` |
| `noor-sidebar-light` | `#FBF4E6` | Highlighted sidebar text (`Private workspace`, hover state) | **`10.02:1`** vs `#473C33` |

### Olive & Amber Accents
| Token (`tailwind.config.js`) | Hex | Usual Usage | Contrast vs Usual Text/Surface |
|---|---|---|---|
| `noor-olive` | `#ABC270` | Active sidebar nav pill, active checkboxes/switches | `5.32:1` vs `#473C33` |
| `noor-olive-soft` | `#ECF0DB` | Active prayer cell, Tasbeeh inset box, icon pill, button hover fill | `9.05:1` vs `#473C33` |
| `noor-olive-dark` | `#8AA44C` | Accent bars, active borders, progress ring stroke | `3.48:1` vs `#FFFDFA` (non-text stroke/border) |
| `noor-olive-hero` | `#B0C972` | `PrayerHeroCard` background | **`6.68:1`** vs `noor-ink-deep` (`#3B3129`) |
| `noor-olive-hero-hover` | `#A8C268` | `PrayerHeroCard` hover background | **`6.22:1`** vs `noor-ink-deep` (`#3B3129`) |
| `noor-olive-active-border` | `#8C9E64` | Current prayer cell border | `2.38:1` vs `#ECF0DB` |
| `noor-olive-progress` | `#506428` | Progress bar fill (`WorshipStatCard`, `TasbeehPage`) | `5.89:1` vs `#ECF0DB` |
| `noor-olive-progress-track` | `#DED7C5` | Progress bar track | `1.39:1` vs `#FFFDFA` |
| `noor-amber` | `#FEC868` | Primary CTA buttons, countdown pill, NOOR wordmark | **`7.09:1`** vs `#473C33` (`#473C33` text on `#FEC868`); **`7.22:1`** on `#473C33` sidebar |
| `noor-amber-hover` | `#F5B94E` | Amber hover state | `6.14:1` vs `#473C33` |
| `noor-amber-terracotta` | `#FDA769` | Sidebar nav hover pill, hero moon illustration | **`5.31:1`** vs `#473C33` (`#473C33` text on `#FDA769`) |

### Ink & Semantic Status
| Token (`tailwind.config.js`) | Hex | Usual Usage | Contrast vs `#FFFDFA` / `#F4EFE1` |
|---|---|---|---|
| `noor-ink-primary` | `#473C33` | Primary headings, body text, metrics | **`10.45:1`** vs `#FFFDFA`, **`9.12:1`** vs `#F4EFE1` |
| `noor-ink-secondary` | `#635447` | Subtitles, metadata, labels | **`7.30:1`** vs `#FFFDFA`, **`6.37:1`** vs `#F4EFE1` |
| `noor-ink-deep` | `#3B3129` | Text on `#B0C972` / `#A8C268` hero and `#ECF0DB` hover CTAs | **`6.68:1`** vs `#B0C972` |
| `noor-ink-slash` | `#806E57` | Breadcrumb `/` separator in top bar | **`4.59:1`** vs `#FCF8EE` |
| `noor-success` | `#4F7A46` | Success badges and completion indicators | `4.95:1` vs `#FFFDFA` |
| `noor-warning` | `#C98A2C` | Warning states | `2.90:1` vs `#FFFDFA` (used with `#473C33` text or tinted container) |
| `noor-error` | `#B54B4B` | Error states, inline retry messages, destructive actions | **`4.81:1`** vs `#FFFDFA` |

---

## 2. Typography

Loaded in `index.html` from Google Fonts (`https://fonts.googleapis.com`):

- **Display / Headings / Metrics:** `Fraunces` (`opsz 9..144`, `SOFT 0`, `WONK 1`, weights `400`, `600`, `700`) via `.font-fraunces` (`src/index.css`) and `font-display`.
  - Greeting (`Assalamu alaikum`): `51px` (`leading-[56px]`, desktop) / `32px` (`leading-[38px]`, mobile) Bold.
  - Hero Prayer Name: `50px` (`leading-[56px]`, desktop) / `40px` (`leading-[46px]`, mobile) Bold.
  - Section Headings: `21px` (desktop) / `20px` (mobile) Bold.
  - Card Metrics: `28px` (desktop Row 1) / `27px` (Row 2) / `24px` (mobile) Regular (`400`).
- **UI Body & Labels:** `Inter` (`400`, `500`, `600`, `700`) via `font-sans`.
  - Body: `14px` / `12px`; Labels/CTAs: `13px` / `11px`; Uppercase Eyebrows: `10px` (`tracking-[1.6px]` desktop) / `9px` (`tracking-[1.3px]` mobile).
- **Arabic Script:** `Amiri` (`400`, `700`) via `.font-amiri` (`'Amiri', 'Noto Naskh Arabic', serif`) and `Noto Naskh Arabic` (`400`, `500`, `600`, `700`) via `font-arabic`.

---

## 3. Spacing, Radii, Shadows & Motion

- **Layout Grid:**
  - Desktop sidebar: `240px` fixed (`px-[20px] pt-[24px] pb-[18px]`).
  - Desktop top bar: `72px` height (`px-[40px] py-[14px]`).
  - Workspace content padding: `px-[20px] py-[20px]` mobile, `lg:px-[36px] lg:py-[24px]` desktop.
  - Grid gaps: `16px` desktop (`grid-cols-3` for main worship cards, `grid-cols-2` for Surahs/Calendar), `9px` mobile (`grid-cols-2`).
- **Border Radii:**
  - Cards & Hero: `22px` desktop (`16px` mobile).
  - Inset metric panels: `14px` desktop.
  - Icon pill badges (`28×28`) & CTA buttons (`min-h-[44px]`): `10px`.
  - Sidebar nav items (`min-h-[44px]`): `rounded-full`.
- **Shadows:**
  - Default card: `shadow-card` (`0 4px 14px rgba(71, 60, 51, 0.06)`).
  - Hover card: `shadow-card-hover` (`0 14px 30px rgba(71, 60, 51, 0.11)`).
- **Motion:**
  - Subtle `300ms cubic-bezier(0.22, 1, 0.36, 1)` hover/button transitions, `.animate-noor-enter` (`420ms` fade-up), and floating moon/star SVG keyframes (`moonFloat` `4.8s`, `starTwinkle` `3.2s`).
  - Global `@media (prefers-reduced-motion: reduce)` disables animations and transitions.

---

## 4. Component Inventory

- **Shell & Primitives (`src/components/`):**
  - `AppLayout.tsx` — Espresso desktop sidebar, `72px` parchment top bar, mobile header, and slide-out drawer.
  - `ui.tsx` — `Button` (`min-h-[44px]`), `Card`, `SectionTitle`, `PageHeader`, `ProgressRing`, `EmptyState`, `LoadingState`, `Modal`, `Input`, `Badge`.
  - `PrayerHeroCard.tsx` — Combined olive hero banner (with floating moon ornament) + integrated 5-column prayer times strip + missing-location Settings prompt.
  - `WorshipStatCard.tsx` — Reusable worship shortcut card with icon pill badge, inset metric panel, progress bar, `44×44px` corner link, CTA button, and inline retry error state.
  - `surahCatalog.ts` — Shared `SURAHS` list and `TRACKED_SURAH_COUNT` constant.
  - `ErrorBoundary.tsx` — Root error boundary.
- **Pages (`src/pages/`):**
  - `DashboardPage.tsx`, `QazaPage.tsx`, `TasbeehPage.tsx`, `DuroodPage.tsx`, `TahajjudPage.tsx`, `SurahsPage.tsx`, `PrayerCalendarPage.tsx`, `MotivationPage.tsx`, `HabitsPage.tsx`, `AnalyticsPage.tsx`, `SettingsPage.tsx`, `AuthScreen.tsx`, `ResetPasswordPage.tsx`.
