# NOOR Design Import Audit (`feat/figma-ui-redesign`)

Read-only audit of the uncommitted working tree on branch `feat/figma-ui-redesign` (base: `main` at `c9989cd`). No files were modified (except creating this audit document), no packages were installed, and the database was not touched.

---

## 1. File Inventory (`git status`, `git diff --stat`)

- **Deleted files:** None (`0` files).
- **Modified files (19):**
  - **Root / Config (2):** `index.html`, `tailwind.config.js`
  - **Public (1):** `public/favicon.svg`
  - **Styles (1):** `src/index.css`
  - **Components (2):** `src/components/AppLayout.tsx`, `src/components/ui.tsx`
  - **Pages (13):** `src/pages/AnalyticsPage.tsx`, `src/pages/AuthScreen.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/DuroodPage.tsx`, `src/pages/HabitsPage.tsx`, `src/pages/MotivationPage.tsx`, `src/pages/PrayerCalendarPage.tsx`, `src/pages/QazaPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/SurahsPage.tsx`, `src/pages/TahajjudPage.tsx`, `src/pages/TasbeehPage.tsx`
- **Untracked / New files (55, excluding `docs/DESIGN_IMPORT_AUDIT.md`):**
  - **`design-reference/` (16 PNGs, 1,811.49 KB / 1,854,964 bytes):** `01-overview-desktop.png` through `16-noor-web.png`
  - **`public/assets/` (33 SVGs total including `icons/`, 42.14 KB / 43,148 bytes):**
    - Top-level (4 SVGs): `mobile-hero-ornament.svg`, `noor-brand-mark.svg`, `overview-hero-ornament.svg`, `signin-ornament.svg`
    - `public/assets/icons/` (29 SVGs): `active-dot.svg`, `analytics.svg`, `arrow-right.svg`, `beads.svg`, `bell.svg`, `book.svg`, `calendar.svg`, `check.svg`, `crescent.svg`, `daily-reminders.svg`, `durood.svg`, `habit-tracker.svg`, `heart.svg`, `lock.svg`, `menu.svg`, `mobile-crescent.svg`, `mobile-open.svg`, `moon.svg`, `overview.svg`, `pin.svg`, `prayer-calendar.svg`, `qaza-salah.svg`, `qaza.svg`, `save.svg`, `settings.svg`, `surah-reminders.svg`, `tahajjud.svg`, `tasbeeh.svg`, `up-arrow.svg`
  - **`src/components/` (2 TSX):** `src/components/PrayerHeroCard.tsx`, `src/components/WorshipStatCard.tsx`
- **`src/lib/*`, `supabase/*`, `package.json`, `package-lock.json`:** **0** modifications.

```text
 index.html                       |   4 +-
 public/favicon.svg               |  32 ++-
 src/components/AppLayout.tsx     | 375 ++++++++++++++++---------
 src/components/ui.tsx            |  64 ++---
 src/index.css                    |  40 ++-
 src/pages/AnalyticsPage.tsx      | 152 +++++++---
 src/pages/AuthScreen.tsx         | 197 ++++++++-----
 src/pages/DashboardPage.tsx      | 578 +++++++++++++++++++++++++--------------
 src/pages/DuroodPage.tsx         | 372 ++++++++++++++++---------
 src/pages/HabitsPage.tsx         | 240 +++++++++++-----
 src/pages/MotivationPage.tsx     | 162 +++++++----
 src/pages/PrayerCalendarPage.tsx | 128 +++++----
 src/pages/QazaPage.tsx           | 330 ++++++++++++++--------
 src/pages/ResetPasswordPage.tsx  | 101 ++++---
 src/pages/SettingsPage.tsx       | 227 +++++++--------
 src/pages/SurahsPage.tsx         |  81 +++---
 src/pages/TahajjudPage.tsx       | 249 +++++++++--------
 src/pages/TasbeehPage.tsx        | 364 ++++++++++++++----------
 tailwind.config.js               |  51 ++--
 19 files changed, 2384 insertions(+), 1363 deletions(-)
```

---

## 2. MUST-PRESERVE Verification Matrix

### `src/pages/TasbeehPage.tsx` & `src/pages/DuroodPage.tsx`
| Requirement | Status | Evidence (File & Lines) |
|---|---|---|
| `supabase.rpc('save_tasbeeh_session' / 'save_durood_session')` | **PRESERVED** | `TasbeehPage.tsx:143`, `DuroodPage.tsx:113` |
| `client_id` created once at first tap and reused on retry | **PRESERVED** | `TasbeehPage.tsx:36,91,126-127`, `DuroodPage.tsx:35,86,97-98` |
| Save disabled while saving | **PRESERVED** | `TasbeehPage.tsx:466`, `DuroodPage.tsx:420` |
| Count kept on failure (`setCount(0)` only after success) | **PRESERVED** | `TasbeehPage.tsx:144-170`, `DuroodPage.tsx:114-133` |
| `started_at` and `finished_at` from same client clock | **PRESERVED** | `buildSessionTimestamps(sessionStartedAt)` at `TasbeehPage.tsx:130`, `DuroodPage.tsx:101` |
| Edit/Remove (archive via `archived_at`, never `DELETE`) only for custom items | **PRESERVED** | `canManageCustomType` at `TasbeehPage.tsx:355,389,397`, `DuroodPage.tsx:340,489,497,529`; `buildArchivePayload` at `TasbeehPage.tsx:299`, `DuroodPage.tsx:283` |
| Archived section with Restore | **PRESERVED** | `TasbeehPage.tsx:327,351,598-619`, `DuroodPage.tsx:309,333,608-629` |
| Edit and Remove blocked while a count is in progress | **PRESERVED** | `TasbeehPage.tsx:218,223,237,293`, `DuroodPage.tsx:203,208,222,277` |
| `user_id` sent on custom inserts & `is_system: false` | **PRESERVED** | `TasbeehPage.tsx:191,195`, `DuroodPage.tsx:178,182` |
| Null-safe rendering of `arabic` / `translation` | **PRESERVED** | `TasbeehPage.tsx:407-415`, `DuroodPage.tsx:508-518` |
| Whole-number `>= 1` validation for target/goal | **PRESERVED** | `parsePositiveInteger` at `TasbeehPage.tsx:110`, `DuroodPage.tsx:170` |
| Duplicate-name (`23505`) message | **PRESERVED** | `TasbeehPage.tsx:201-202,270-271`, `DuroodPage.tsx:188-189,255-256` |

### `src/pages/QazaPage.tsx`
| Requirement | Status | Evidence (File & Lines) |
|---|---|---|
| Required empty `start_date` that must be before today | **PRESERVED** | `QazaPage.tsx:28,115,135,139,336-341` |
| Per-prayer preview before saving | **PRESERVED** | `QazaPage.tsx:114-129,424-436` |
| Confirmation required for an all-zero total | **PRESERVED** | `QazaPage.tsx:48,160-163,437-458` |
| `idempotency_key` generated once per completion action and reused on retry | **PRESERVED** | `QazaPage.tsx:194,200,527` (`+ Log` quick action also calls `generateIdempotencyKey()`) |
| `delta !== 0` and non-empty `reason` for adjustments | **PRESERVED** | `QazaPage.tsx:235-243,607-614` |
| Frequency slider `0..7` | **PRESERVED** | `QazaPage.tsx:383-384` |

### `src/pages/SettingsPage.tsx`
| Requirement | Status | Evidence (File & Lines) |
|---|---|---|
| Strict latitude/longitude validation (no `\|\| 0` fallback) | **PRESERVED** | `validateCoordinates` at `SettingsPage.tsx:61` |
| Helper text | **PRESERVED** | `LOCATION_HELPER_TEXT` at `SettingsPage.tsx:141` |
| Empty fields when nothing is saved | **PRESERVED** | `SettingsPage.tsx:27-32` |
| `"Prayer times for ..."` location summary line | **PRESERVED** | `formatLocationSummary` at `SettingsPage.tsx:144` |
| Full backup export with per-table counts and errors | **PRESERVED** | `buildBackupPayload` at `SettingsPage.tsx:93,195-225` |

### `src/pages/DashboardPage.tsx` & `src/components/PrayerHeroCard.tsx`
| Requirement | Status | Evidence (File & Lines) |
|---|---|---|
| `getPrayerState` (current prayer, ends at, countdown, next) | **PRESERVED** | `DashboardPage.tsx:98-100`, `PrayerHeroCard.tsx:92-128` |
| `"No obligatory prayer now"` gap | **PRESERVED** | `PrayerHeroCard.tsx:113-122` |
| `"Set your location in Settings"` card when no valid location is saved | **PRESERVED** | `PrayerHeroCard.tsx:34-56` |
| Highlight of the current prayer | **PRESERVED** | `PrayerHeroCard.tsx:158-162` (`border-[#8C9E64] bg-[#ECF0DB]`) |
| *Note on additions:* | **CHANGED (Additive)** | `DashboardPage.tsx:58-92` adds read-only `select` queries for `qaza_estimates`, `qaza_adjustments`, `habits`, `habit_logs`, and `surah_reading_history` to populate the new live Dashboard cards. |

### `src/pages/TahajjudPage.tsx`
| Requirement | Status | Evidence (File & Lines) |
|---|---|---|
| `getNightWindow` | **PRESERVED** | `TahajjudPage.tsx:11,65` |
| Markers in chronological order | **PRESERVED** | `TahajjudPage.tsx:137-142,155-183` |
| Progress bar inside the track | **PRESERVED** | `TahajjudPage.tsx:143,150-154` |

### `src/pages/AuthScreen.tsx` & `src/pages/ResetPasswordPage.tsx`
| Requirement | Status | Evidence (File & Lines) |
|---|---|---|
| `VITE_ALLOW_SIGNUP` gating (no sign-up when false) | **PRESERVED** | `ALLOW_SIGNUP` at `AuthScreen.tsx:3,44,105,156,173` |
| Forgot-password flow with same message for any email | **PRESERVED** | `AuthScreen.tsx:37-42` |
| `12`-character minimum on new password | **PRESERVED** | `MIN_PASSWORD_LENGTH = 12` at `ResetPasswordPage.tsx:7,22-23,89` |

### `HabitsPage`, `PrayerCalendarPage`, `SurahsPage`, `MotivationPage`, `AnalyticsPage`
| Page | Status | Supabase Calls & `handleSupabaseError` Lines |
|---|---|---|
| `HabitsPage.tsx` | **PRESERVED** | `select` (`45-46`), `insert` (`61,85,97`), `delete` (`79,115`), `handleSupabaseError` (`64,80,88,107,116`) |
| `PrayerCalendarPage.tsx` | **PRESERVED** | `select` (`54`), `upsert` (`80`), `handleSupabaseError` (`90`) |
| `SurahsPage.tsx` | **PRESERVED** | `select` (`38-39`), `upsert` (`58`), `insert` (`70`), `handleSupabaseError` (`63,78`) |
| `MotivationPage.tsx` | **PRESERVED** | `select` (`29-30`), `delete` (`50`), `insert` (`58`), `handleSupabaseError` (`51,59`) |
| `AnalyticsPage.tsx` | **PRESERVED** | `select` (`33,36-38,43`) |

### `Date.now()` & Browser Timezone Check
- **Zero** new or changed `Date.now()` calls.
- All `today` calculations across `AnalyticsPage.tsx:28`, `DashboardPage.tsx:53`, `DuroodPage.tsx:69`, `HabitsPage.tsx:35`, `PrayerCalendarPage.tsx:98`, `QazaPage.tsx:61`, `SurahsPage.tsx:47`, `TahajjudPage.tsx:43`, and `TasbeehPage.tsx:74` pass `settings.timezone` to `toLocalDateStr(...)`.
- `SettingsPage.tsx:67` (`Intl.DateTimeFormat().resolvedOptions().timeZone`) and `SettingsPage.tsx:111` (`toLocalDateStr(new Date())`) are unchanged from `HEAD`.

---

## 3. New Files, Styles, and Config Audit

- **Asset Folder Sizes:**
  - `design-reference/`: **16 files**, **1,811.49 KB** (`1,854,964` bytes). Standalone Figma screenshots (not imported in `src/`, not bundled by Vite).
  - `public/assets/`: **33 files** (`4` top-level SVGs + `29` SVGs in `icons/`), **42.14 KB** (`43,148` bytes). All wired into `AppLayout.tsx`, `PrayerHeroCard.tsx`, `WorshipStatCard.tsx`, `DashboardPage.tsx`, `AuthScreen.tsx`, and `ResetPasswordPage.tsx`.
- **New TSX Components:** `src/components/PrayerHeroCard.tsx` and `src/components/WorshipStatCard.tsx` — wired into `DashboardPage.tsx`. Contain hardcoded NOOR palette hex colors (`#ABC270`, `#FEC868`, `#FDA769`, `#FFFDFA`, `#ECF0DB`, `#F5F1E8`, `#473C33`, `#635447`) and fixed pixel sizes matching the Figma frames.
- **`index.html`:** `theme-color` updated to `#F4EFE1`; loads Google Fonts (`Amiri`, `Fraunces`, `Inter`, `Noto Naskh Arabic`) from `https://fonts.googleapis.com`.
- **`public/favicon.svg`:** Local `#473C33`/`#FEC868`/`#ABC270` Rub el Hizb + crescent SVG.
- **`tailwind.config.js` & `src/index.css`:** Light theme color tokens, `Fraunces` / `Inter` / `Amiri` font classes, `@keyframes noorFadeUp`, and `@media (prefers-reduced-motion: reduce)`.
- **Security Scan:** **0** temporary Figma asset URLs, **0** inline `<script>` tags, and **0** keys, tokens, or secrets in any new or modified file.

---

## 4. Verification Output (`test`, `lint`, `typecheck`, `build`)

All four commands ran on the current working tree and exited with code **0**:

```text
> vite-react-typescript-starter@0.0.0 test
> vitest run

 RUN  v5.1.2 D:/projects/noor

 ✓ src/lib/backup.test.ts (3 tests) 6ms
 ✓ src/lib/durood.test.ts (4 tests) 7ms
 ✓ src/lib/customTypes.test.ts (5 tests) 6ms
 ✓ src/lib/sessionSave.test.ts (4 tests) 7ms
 ✓ src/lib/validation.test.ts (11 tests) 8ms
 ✓ src/lib/date.test.ts (3 tests) 29ms
 ✓ src/lib/qaza.test.ts (5 tests) 46ms
 ✓ src/lib/prayer.test.ts (24 tests) 29ms

 Test Files  9 passed (9)
      Tests  63 passed (63)
   Start at  23:16:03
   Duration  2.03s (import 89%, transform 5%, tests 4%, worker 2%)

=== LINT ===

> vite-react-typescript-starter@0.0.0 lint
> eslint .

=== TYPECHECK ===

> vite-react-typescript-starter@0.0.0 typecheck
> tsc --noEmit -p tsconfig.app.json

=== BUILD ===

> vite-react-typescript-starter@0.0.0 build
> vite build

vite v7.3.7 building client environment for production...
transforming...
✓ 2309 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                               1.07 kB │ gzip:   0.55 kB
dist/assets/index-CSwyZvtk.css               49.77 kB │ gzip:   8.70 kB
dist/assets/loader-circle-D5CpcpEm.js         0.14 kB │ gzip:   0.15 kB
dist/assets/plus-CPwu58iD.js                  0.15 kB │ gzip:   0.15 kB
dist/assets/clock-qdhBKLLk.js                 0.18 kB │ gzip:   0.17 kB
dist/assets/heart-D7MZ8GUU.js                 0.24 kB │ gzip:   0.21 kB
dist/assets/types-B1peDHCC.js                 0.24 kB │ gzip:   0.19 kB
dist/assets/map-pin-B-aHEGgY.js               0.25 kB │ gzip:   0.22 kB
dist/assets/trash-2-C68U8QpM.js               0.35 kB │ gzip:   0.25 kB
dist/assets/errors-BfqG3BXk.js                0.44 kB │ gzip:   0.30 kB
dist/assets/habits-41xn8n6o.js                0.77 kB │ gzip:   0.43 kB
dist/assets/qaza-DiK0LdqO.js                  1.79 kB │ gzip:   0.93 kB
dist/assets/sessionSave-D7GrVAuQ.js           2.08 kB │ gzip:   0.95 kB
dist/assets/ResetPasswordPage-BRd0mPim.js     3.24 kB │ gzip:   1.37 kB
dist/assets/AuthScreen-DH2cfA1Q.js            4.17 kB │ gzip:   1.60 kB
dist/assets/PrayerCalendarPage-CK5a-p6O.js    5.47 kB │ gzip:   2.11 kB
dist/assets/MotivationPage-CAIKT-dR.js        5.59 kB │ gzip:   2.06 kB
dist/assets/SurahsPage-Cd-w-ueZ.js            6.34 kB │ gzip:   2.48 kB
dist/assets/TahajjudPage-BJjO04aV.js          8.06 kB │ gzip:   2.78 kB
dist/assets/SettingsPage-ByFpCYI5.js          8.47 kB │ gzip:   3.20 kB
dist/assets/HabitsPage-5yIIdM-G.js            8.73 kB │ gzip:   3.01 kB
dist/assets/DuroodPage-6IFo0C--.js           14.66 kB │ gzip:   4.13 kB
dist/assets/TasbeehPage-BO0in6ne.js          15.06 kB │ gzip:   4.66 kB
dist/assets/QazaPage-D1xyK22X.js             18.19 kB │ gzip:   4.93 kB
dist/assets/DashboardPage-B49wchHh.js        23.20 kB │ gzip:   5.98 kB
dist/assets/index-Cs7Jf4WR.js               383.94 kB │ gzip: 117.39 kB
dist/assets/AnalyticsPage-CotkGrVK.js       434.14 kB │ gzip: 125.00 kB
✓ built in 4.49s
```

---

## 5. Per-File Recommendations (`KEEP` / `MERGE` / `DISCARD`)

- **KEEP (no `MERGE` or `git restore` needed — all MUST-PRESERVE logic is intact):**
  - `index.html`, `tailwind.config.js`, `src/index.css`, `public/favicon.svg`
  - `public/assets/*.svg` (`4` files) & `public/assets/icons/*.svg` (`29` files)
  - `src/components/AppLayout.tsx`, `src/components/ui.tsx`, `src/components/PrayerHeroCard.tsx`, `src/components/WorshipStatCard.tsx`
  - `src/pages/DashboardPage.tsx`, `src/pages/TasbeehPage.tsx` (visually refined & verified with user)
  - `src/pages/AuthScreen.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/pages/DuroodPage.tsx`, `src/pages/QazaPage.tsx`, `src/pages/TahajjudPage.tsx`, `src/pages/HabitsPage.tsx`, `src/pages/MotivationPage.tsx`, `src/pages/AnalyticsPage.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/PrayerCalendarPage.tsx`, `src/pages/SurahsPage.tsx` *(all pass every MUST-PRESERVE check; keep unless you want to re-implement any individual page's Figma frame separately)*.
- **DISCARD before merging to `main` (optional):**
  - `design-reference/*.png` (`16` files, `1,811.49 KB`) — Keep locally while finishing remaining screens, or remove/ignore before merging so ~1.8 MB of PNGs aren't committed to Git history.
