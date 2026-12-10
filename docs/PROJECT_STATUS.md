# NOOR — Project Status

**Current Milestone:** NOOR-003 — Milestone 1: Controlled Stabilisation (Complete, pending review)  
**Working Directory:** `D:\temp\noor_project-v1`  
**Git Status:** Not a git repository.

## Completed in Milestone 1 (`NOOR-003`)

- **Dependencies & Testing:**
  - Ran `npm ci` against `package-lock.json`.
  - Installed `adhan` (runtime) and `vitest` (devDependency); added `"test": "vitest run"` to `package.json`.
- **Qaza Data Integrity (Option C):**
  - Created local migration `supabase/migrations/20261209170000_qaza_completions_count_idempotency.sql` (not applied).
  - Updated `src/lib/qaza.ts`, `src/lib/types.ts`, `src/pages/QazaPage.tsx`, `src/pages/DashboardPage.tsx`, and `src/pages/AnalyticsPage.tsx` to use batch `count` event rows, `SUM(count)`, `idempotency_key`, `estimateQaza()` (with Ramadan exclusion), `outstandingPerPrayer()`, and `qaza_adjustments` UI.
- **Prayer Calculation Replacement (`adhan`):**
  - Replaced custom trigonometry in `src/lib/prayer.ts` with `adhan` (`MuslimWorldLeague`, `Egyptian`, `UmmAlQura`, `NorthAmerica`/ISNA, `Karachi`, `Singapore`; `Madhab.Shafi` / `Madhab.Hanafi`; `SunnahTimes`).
  - Added `src/lib/usePrayerSettings.ts` to load `prayer_settings` (with documented defaults and device timezone fallback) in `DashboardPage.tsx`, `TahajjudPage.tsx`, and all date-aware pages.
  - Updated `TahajjudPage.tsx` to use `computeTahajjudWindow()` (handling after-midnight, before-Fajr).
- **Local Date Handling:**
  - Created `src/lib/date.ts` (`toLocalDateStr`, `parseLocalDate`, `shiftLocalDate`, `monthDateRange`).
  - Replaced all 9 `new Date().toISOString().slice(0, 10)` local-date usages and fixed `PrayerCalendarPage.tsx` month-end bounds for Feb/Apr/Jun/Sep/Nov.
- **Durood Favourites:**
  - Created local migration `supabase/migrations/20261209170500_user_durood_favourites.sql` (not applied).
  - Created `src/lib/durood.ts` and updated `src/pages/DuroodPage.tsx` to manage per-user favourites via `user_durood_favourites`.

## Verification Results

- `npm test` (`vitest run`): **4 test files passed, 18 tests passed** (`date.test.ts`, `durood.test.ts`, `prayer.test.ts`, `qaza.test.ts`).
- `npm run typecheck`: **Passed (0 errors)**.
- `npm run lint`: **Passed (0 errors, 0 warnings)**.
- `npm run build`: **Passed** (`dist/` built in 6.58s).

## Database Operations NOT Performed

- No migrations were applied to any remote or local database (`supabase db push`, `supabase migration up`, SQL execution, and seeding were **not** run).
- Local schema validation against a disposable Supabase/PostgreSQL test instance is pending Chief Architect approval.
