# NOOR — Repository Audit (`docs/AUDIT.md`)

**Date:** 2026-12-10  
**Scope:** Read-only audit of the NOOR codebase (`D:\temp\noor_project-v1`). No source files or database state were modified during this audit.

---

## 1. Stack & Dependencies

- **Framework:** React `^18.3.1` (`react-router-dom ^7.18.7` SPA)
- **Language:** TypeScript `^5.5.3` (`strict: true` in `tsconfig.app.json`)
- **Build Tool:** Vite `^7.3.7` (`@vitejs/plugin-react ^5.1.1`)
- **Package Manager:** `npm` `11.21.3` (`package-lock.json` present; `pnpm` is not installed)
- **Node Version:** `v22.16.0`
- **Styling:** Tailwind CSS `^3.4.1` + PostCSS `^8.4.35` + Autoprefixer `^10.4.18`

### Runtime Dependencies (`package.json`)
| Package | Version | Status / Notes |
|---|---|---|
| `@supabase/supabase-js` | `^2.57.4` | Active — database & auth client |
| `@tanstack/react-query` | `^5.108.6` | **UNUSED** — never imported in `src/` |
| `adhan` | `^4.4.6` | Active — astronomical prayer & Tahajjud calculations |
| `date-fns` | `^4.4.0` | **UNUSED** — never imported in `src/` |
| `lucide-react` | `^0.446.0` | Active — icons |
| `react` | `^18.3.1` | Active |
| `react-dom` | `^18.3.1` | Active |
| `react-router-dom` | `^7.18.7` | Active — routing |
| `recharts` | `^3.11.3` | Active — Analytics bar charts (contributes to large 881 kB JS bundle) |
| `sonner` | `^2.0.8` | Active — toast notifications |
| `zustand` | `^5.1.0` | Active — auth state (`useAuth`) |

### Dev Dependencies (`package.json`)
| Package | Version | Status / Notes |
|---|---|---|
| `@eslint/js` | `^9.9.1` | Active |
| `@types/react` | `^18.3.5` | Active |
| `@types/react-dom` | `^18.3.0` | Active |
| `@vitejs/plugin-react` | `^5.1.1` | Active |
| `autoprefixer` | `^10.4.18` | Active |
| `eslint` | `^9.9.1` | Active |
| `eslint-plugin-react-hooks` | `^5.1.0-rc.0` | Active (pre-release `rc.0` tag) |
| `eslint-plugin-react-refresh` | `^0.4.11` | Active |
| `globals` | `^15.9.0` | Active |
| `postcss` | `^8.4.35` | Active |
| `tailwindcss` | `^3.4.1` | Active |
| `typescript` | `^5.5.3` | Active |
| `typescript-eslint` | `^8.3.0` | Active |
| `vite` | `^7.3.7` | Active |
| `vitest` | `^5.1.2` | Active — unit test runner |

*Note: `npm ci` (run earlier in the workspace) reported 14 npm audit vulnerabilities (1 low, 4 moderate, 8 high, 1 critical) in the lockfile.*

---

## 2. Folder Structure (Excluding `node_modules`)

```text
.bolt/
  config.json
  memory.md
  prompt
docs/
  AUDIT.md
  PROJECT_STATUS.md
src/
  components/
    AppLayout.tsx
    ui.tsx
  lib/
    auth.ts
    date.test.ts
    date.ts
    durood.test.ts
    durood.ts
    habits.ts
    prayer.test.ts
    prayer.ts
    qaza.test.ts
    qaza.ts
    supabase.ts
    types.ts
    usePrayerSettings.ts
  pages/
    AnalyticsPage.tsx
    AuthScreen.tsx
    DashboardPage.tsx
    DuroodPage.tsx
    HabitsPage.tsx
    MotivationPage.tsx
    PrayerCalendarPage.tsx
    QazaPage.tsx
    SettingsPage.tsx
    SurahsPage.tsx
    TahajjudPage.tsx
    TasbeehPage.tsx
  App.tsx
  index.css
  main.tsx
  vite-env.d.ts
supabase/
  migrations/
    20261207104550_20261207000000_initial_schema.sql.sql
    20261209170000_qaza_completions_count_idempotency.sql
    20261209170500_user_durood_favourites.sql
.env
.gitignore
eslint.config.js
index.html
package-lock.json
package.json
postcss.config.js
tailwind.config.js
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

---

## 3. Features Status

| Feature | Status | Files | Notes |
|---|---|---|---|
| **Auth** | **PARTIAL** | `src/pages/AuthScreen.tsx`, `src/lib/auth.ts`, `src/App.tsx` | Email/password sign-in, sign-up, sign-out; missing password reset & email-confirmation handling. |
| **Dashboard** | **IMPLEMENTED** | `src/pages/DashboardPage.tsx` | Greeting, Hijri date, next prayer countdown, quick links, monthly Qaza count (`SUM(count)`), daily reminder. |
| **Qaza calculator** | **IMPLEMENTED** | `src/pages/QazaPage.tsx`, `src/lib/qaza.ts` | Uses `estimateQaza()` with Ramadan exclusion, `outstandingPerPrayer()`, and `qaza_adjustments`. |
| **Qaza calendar** | **IMPLEMENTED** | `src/pages/PrayerCalendarPage.tsx`, `src/lib/date.ts` | Monthly grid with per-prayer status dots (`on_time`, `qaza_completed`, `missed`, etc.) & exact month bounds. |
| **Qaza completion** | **PARTIAL** | `src/pages/QazaPage.tsx`, `supabase/migrations/20261209170000_qaza_completions_count_idempotency.sql` | Code uses Option C (`count` + `idempotency_key`), **pending migration application on Bolt Database**. |
| **Tasbeeh** | **IMPLEMENTED** | `src/pages/TasbeehPage.tsx` | Tap ring, haptics, targets (33/100/500), custom zikr, session history; requires seeded `tasbeeh_types`. |
| **Durood** | **PARTIAL** | `src/pages/DuroodPage.tsx`, `src/lib/durood.ts`, `supabase/migrations/20261209170500_user_durood_favourites.sql` | Counter, goals, custom Durood work; `user_durood_favourites` **pending migration application on Bolt Database**. |
| **Tahajjud** | **PARTIAL** | `src/pages/TahajjudPage.tsx`, `src/lib/prayer.ts` | Night window timeline (`adhan` `SunnahTimes`), woke-up/completed/notes, reminder prefs saved to DB (no push notifications). |
| **Surah reminders** | **PARTIAL** | `src/pages/SurahsPage.tsx` | Tracks Al-Mulk (67) & Al-Waqi'ah (56) read status & reminder time prefs; **reader modal is a placeholder** (no ayah text/audio, no push). |
| **Habits** | **IMPLEMENTED** | `src/pages/HabitsPage.tsx`, `src/lib/habits.ts` | Auto-seeds 9 defaults, daily/weekly targets, streak & weekly %, add/delete. |
| **Daily motivation** | **IMPLEMENTED** | `src/pages/MotivationPage.tsx` | Daily featured content, library, copy, favourites (`user_favourites`); requires seeded `islamic_content`. |
| **Prayer times** | **IMPLEMENTED** | `src/lib/prayer.ts`, `src/lib/usePrayerSettings.ts` | Powered by `adhan` using `prayer_settings` (methods 1, 2, 3, 4, 5, 14; Shafi/Hanafi; timezone). |
| **Analytics** | **IMPLEMENTED** | `src/pages/AnalyticsPage.tsx` | 14-day Recharts bar charts for Tasbeeh/Durood, Qaza (`SUM(count)`), and habit consistency. |
| **Settings** | **IMPLEMENTED** | `src/pages/SettingsPage.tsx` | Saves lat/lng, calculation method, Asr madhab, timezone, and sign-out. |
| **Export / backup** | **PARTIAL** | `src/pages/SettingsPage.tsx` | JSON export covers only **8 of 21** tables (omits `qaza_estimates`, `qaza_adjustments`, `prayer_settings`, `durood_types`, etc.). |
| **PWA / offline** | **MISSING** | — | No `manifest.webmanifest`, no service worker, no offline queue/cache. |

---

## 4. Data Layer

### Storage Mechanisms
- **Supabase (Bolt Database):** Primary persistent store for all user & shared data.
- **`localStorage` / `sessionStorage`:** Not used directly by application code (only internally by `@supabase/supabase-js` for session persistence).
- **In-memory:** Zustand `useAuth` (`session`, `loading`) and component-level React `useState`.
- **Hardcoded:** `DEFAULT_PRAYER_COORDS` (`29.9587, 31.5619`, method `3`, `'standard'` in `src/lib/prayer.ts`), `DEFAULT_HABITS` (9 habits in `src/pages/HabitsPage.tsx`), `SURAHS` metadata (67 & 56 in `src/pages/SurahsPage.tsx`).

### Tables & Columns Expected by Code
- `prayer_settings`: `id`, `user_id`, `calculation_method`, `asr_madhab`, `latitude`, `longitude`, `timezone`, `updated_at`
- `prayer_occurrences`: `id`, `user_id`, `prayer_date`, `prayer`, `status`, `completed_at`, `notes`, `updated_at`
- `qaza_estimates`: `id`, `user_id`, `prayer`, `start_date`, `estimated_outstanding`, `weekly_frequency`, `ramadan_excluded`, `updated_at`
- `qaza_completions`: `id`, `user_id`, `prayer`, `completed_on`, `source_date`, `count` *(pending migration)*, `idempotency_key` *(pending migration)*
- `qaza_adjustments`: `id`, `user_id`, `prayer`, `delta`, `reason`, `created_at`
- `tasbeeh_types`: `id`, `user_id`, `name`, `arabic`, `transliteration`, `translation`, `default_target`, `is_system`, `sort_order`
- `tasbeeh_sessions`: `id`, `user_id`, `type_id`, `count`, `target`, `started_at`, `finished_at`
- `tasbeeh_daily_totals`: `id`, `user_id`, `total_date`, `type_id`, `total`, `updated_at`
- `durood_types`: `id`, `user_id`, `name`, `arabic`, `transliteration`, `translation`, `daily_goal`, `is_favourite`, `is_system`, `sort_order`
- `durood_sessions`: `id`, `user_id`, `type_id`, `count`, `started_at`, `finished_at`
- `durood_daily_totals`: `id`, `user_id`, `total_date`, `type_id`, `total`, `updated_at`
- `user_durood_favourites` *(pending migration)*: `id`, `user_id`, `durood_type_id`, `created_at`
- `tahajjud_records`: `id`, `user_id`, `record_date`, `woke_up`, `completed`, `notes`
- `tahajjud_reminders`: `id`, `user_id`, `enabled`, `mode`, `custom_time`
- `surah_reminders`: `id`, `user_id`, `surah_number`, `enabled`, `time_of_day`
- `surah_reading_history`: `id`, `user_id`, `surah_number`, `read_date`
- `habits`: `id`, `user_id`, `name`, `icon`, `schedule`, `daily_target`, `weekly_target`, `is_active`, `sort_order`
- `habit_logs`: `id`, `user_id`, `habit_id`, `log_date`, `value`
- `islamic_content`: `id`, `user_id`, `kind`, `arabic`, `transliteration`, `translation`, `source`, `day_index`
- `user_favourites`: `id`, `user_id`, `content_id`

*(Note: `surah_bookmarks` and `content_reading_history` exist in `initial_schema.sql` but are not yet queried by `src/`.)*

### SQL Migrations in Repo
1. `supabase/migrations/20261207104550_20261207000000_initial_schema.sql.sql` (initial 21 tables + RLS)
2. `supabase/migrations/20261209170000_qaza_completions_count_idempotency.sql` (local, unapplied)
3. `supabase/migrations/20261209170500_user_durood_favourites.sql` (local, unapplied)

---

## 5. Supabase Usage

- **Client & Keys:** Defined in `src/lib/supabase.ts` using `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_ANON_KEY`.
- **`service_role`:** Does **not** appear anywhere in the codebase.
- **RLS:** Enabled on all 21 initial tables in `initial_schema.sql` and on `user_durood_favourites` in the local migration, scoped `TO authenticated` with `auth.uid() = user_id`.
- **Public Signup:** **Yes** — `AuthScreen.tsx` exposes a "Create account" toggle calling `supabase.auth.signUp({ email, password })` with no invite code or allowlist.

---

## 6. Secrets & Committed URLs

- `.env` exists locally (with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) and is listed in `.gitignore` (not committed).
- No hardcoded API keys, tokens, or credentials exist in `src/`.
- `index.html` (lines 14–16) contains Bolt.new OpenGraph/Twitter image URLs: `https://bolt.new/static/og_default.png`.

---

## 7. Fake / Placeholder Data & Embedded Religious Text

- `src/pages/SurahsPage.tsx:21-22`: Hardcoded Surah metadata:
  - `{ number: 67, name: 'Al-Mulk', arabicName: 'سُورَةُ الْمُلْك', ayat: 30, meaning: 'The Sovereignty', defaultTime: '22:00' }`
  - `{ number: 56, name: "Al-Waqi'ah", arabicName: "سُورَةُ الْوَاقِعَة", ayat: 96, meaning: 'The Inevitable Event', defaultTime: '19:30' }`
- `src/pages/SurahsPage.tsx:184-187`: Placeholder reader text: *"The full verified Arabic text, transliteration, translation and recitation audio are delivered by the reading view. Mark the Surah as read once complete."*
- `src/pages/TasbeehPage.tsx:265`: Input placeholder `placeholder="سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ"`.
- `src/pages/DuroodPage.tsx:160`: Subtitle `"Send blessings upon the Prophet ﷺ"`.
- No hardcoded full Quranic ayat, Hadith, or Dua collections exist in `src/`; those are queried from `islamic_content`, `tasbeeh_types`, and `durood_types` in Supabase.

---

## 8. Business Logic (Qaza)

- **Location:** `src/lib/qaza.ts` (`estimateQaza`, `outstandingPerPrayer`, `sumQazaCompletions`, `sumQazaAdjustments`, `dateRange`, `isRamadan`) and `src/pages/QazaPage.tsx`.
- **Rules Applied:**
  - Counts days from `start_date` to `today` (inclusive) using local calendar dates.
  - Multiplies non-excluded days by `weeklyFrequency / 7` per prayer (`fajr`, `dhuhr`, `asr`, `maghrib`, `isha`), flooring via `Math.floor`.
  - When `ramadanExcluded` is true, skips days where `Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', { month: 'numeric' })` returns month `9`.
  - Computes `remaining = Math.max(0, estimated + adjusted - completed)`.
- **Separation of Estimated vs. Confirmed:** Yes — `qaza_estimates` stores `estimated_outstanding`, `qaza_adjustments` stores manual `delta` + `reason`, and `qaza_completions` stores confirmed `count` events (`SUM(count)`).

---

## 9. Quality & Real Command Output

`npm ci` was executed earlier in this session (`added 331 packages`). Below is the real output from running `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`:

```text
> vite-react-typescript-starter@0.0.0 test
> vitest run


 RUN  v5.1.2 D:/temp/noor_project-v1

 ✓ src/lib/durood.test.ts (4 tests) 11ms
 ✓ src/lib/date.test.ts (3 tests) 39ms
 ✓ src/lib/qaza.test.ts (5 tests) 58ms
 ✓ src/lib/prayer.test.ts (6 tests) 24ms

 Test Files  4 passed (4)
      Tests  18 passed (18)
   Start at  18:55:13
   Duration  2.63s (import 81%, transform 13%, tests 4%, worker 2%)

---

> vite-react-typescript-starter@0.0.0 lint
> eslint .

---

> vite-react-typescript-starter@0.0.0 typecheck
> tsc --noEmit -p tsconfig.app.json

---

> vite-react-typescript-starter@0.0.0 build
> vite build

vite v7.3.7 building client environment for production...
transforming...
✓ 2300 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   1.12 kB │ gzip:   0.57 kB
dist/assets/index-CA1Kdc_t.css   29.00 kB │ gzip:   5.74 kB
dist/assets/index-1yTUhxAz.js   881.52 kB │ gzip: 258.54 kB

(!) Some chunks are larger than 500 kB after minification.
✓ built in 9.06s
```

- **Tests:** 4 test files, **18 tests**, all passing.

---

## 10. UI & Design System

- **Routes (`src/App.tsx`):** `/auth`, `/`, `/qaza`, `/calendar`, `/tasbeeh`, `/durood`, `/tahajjud`, `/surahs`, `/habits`, `/motivation`, `/analytics`, `/settings`, and `*` → `/`.
- **Design Tokens (`tailwind.config.js`):** Matches black + gold (`background: '#080808'`, `surface: '#141414'`, `card: '#1B1B1B'`, `card-hover: '#232323'`, `border: '#2A2A2A'`, `gold.DEFAULT: '#C6A15B'`, `gold.light: '#E2C98E'`, `gold.dark: '#9A7B3F'`, `ink.primary: '#F5F1E8'`, `ink.secondary: '#A7A29A'`, `success: '#5FA97F'`, `warning: '#D9A441'`, `error: '#C75C5C'`).
- **Responsiveness:** Yes — fixed 252px desktop sidebar (`lg:flex`) collapsing to a mobile header + 5-item bottom tab bar + slide-over drawer (`AppLayout.tsx`).

---

## 11. Top 10 Risks & Problems (Ranked by Severity)

1. **Critical — Schema Drift Between Frontend and Bolt Database:** The two NOOR-003 migrations (`qaza_completions.count`/`idempotency_key` and `user_durood_favourites`) are not yet applied to Bolt Database, so Qaza writes and Durood favourites will fail against the live DB until applied.
2. **High — Incomplete Backup Export (`SettingsPage.tsx`):** `exportData()` omits 13 of 21 tables (including `qaza_estimates`, `qaza_adjustments`, `prayer_settings`, `durood_types`).
3. **High — Missing Seed Migrations:** `tasbeeh_types`, `durood_types`, and `islamic_content` have no `INSERT` seed SQL in `supabase/migrations/`.
4. **High — Public Signup Open (`AuthScreen.tsx`):** Anyone with the URL can create an account; no invite/allowlist or email-confirmation UX handling.
5. **Medium — Placeholder Surah Reader (`SurahsPage.tsx`):** Reader modal has no actual Surah Arabic text, translation, audio, or `surah_bookmarks` persistence.
6. **Medium — No Push/Notification Delivery:** `tahajjud_reminders` and `surah_reminders` save preferences to DB only; no service worker or web/push notification scheduling exists.
7. **Medium — No Offline / PWA Support:** App fails to load or record worship offline.
8. **Medium — Non-Atomic Tasbeeh & Durood Session Saves:** `TasbeehPage.tsx` and `DuroodPage.tsx` write to `*_sessions` and `*_daily_totals` in two separate client calls without a transaction/RPC; `TasbeehPage.tsx` does not check errors on `tasbeeh_daily_totals`.
9. **Low — Large Single JS Bundle (`881.52 kB`):** No route-level `React.lazy` code splitting (`recharts` is bundled eagerly).
10. **Low — Unused Dependencies & Pre-Release Lint Plugin:** `@tanstack/react-query` and `date-fns` are unused; `eslint-plugin-react-hooks` is on `5.1.0-rc.0`; `index.html` still references `bolt.new` OG images.

---

## 12. Recommendation

**Keep and restructure incrementally — do NOT rebuild.**  
The codebase has a clean, cohesive black-and-gold UI, a solid 21-table RLS-protected PostgreSQL schema, pure TypeScript domain modules (`qaza.ts`, `prayer.ts`, `habits.ts`, `date.ts`, `durood.ts`) with 18 passing unit tests, and clean `lint`/`typecheck`/`build` results. Rebuilding would discard working UI and schema design unnecessarily. Instead:
1. Apply the two pending NOOR-003 migrations in Bolt.new and verify against Bolt Database.
2. Expand `SettingsPage` backup export to cover all user tables, and add system seed SQL if needed.
3. Implement the real Surah reader (`SurahsPage.tsx`) and route-level code splitting, then remove unused dependencies (`@tanstack/react-query`, `date-fns`).
