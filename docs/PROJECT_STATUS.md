# NOOR — Project Status

**Current Branch:** `fix/m2e-save-errors`  
**Latest Milestone:** Milestone M2e — Save Error Fixes & Nullable `durood_types.arabic`  
**Working Directory:** `D:\projects\noor`

## Completed in Milestone M1

1. **Git Baseline & Branching:** Initialized git baseline on `main` and completed all M1 work in logical commits on `chore/m1-stabilize`.
2. **Dependencies & Audit:** Ran `npm audit fix` (reduced vulnerabilities from 14 to 12; remaining 12 are dev-only tooling), removed unused `date-fns`, kept `@tanstack/react-query`, and updated `eslint-plugin-react-hooks` to `^5.2.0`.
3. **HTML Metadata (`index.html`):** Removed `bolt.new` OpenGraph/Twitter image URLs; set `<title>NOOR</title>`, description, `theme-color: #080808`, and `/favicon.svg`.
4. **Auth Hardening:** Added `VITE_ALLOW_SIGNUP` (default `false`, documented in `.env.example`), non-enumerating "Forgot password?" request flow, and `/reset-password` route enforcing a 12-character minimum password.
5. **Complete Paginated Backup (`src/lib/backup.ts`, `SettingsPage.tsx`):** Exports all 19 user-accessible tables in 1000-row `.range()` pages with `1.0` metadata, graceful skipping of unmigrated tables, per-table count summary, and 3 Vitest tests.
6. **Performance (`src/App.tsx`):** Converted all 13 page routes to `React.lazy` + `Suspense` with themed `LoadingState`.
7. **Error Handling (`ErrorBoundary.tsx`, `TasbeehPage.tsx`):** Added top-level `ErrorBoundary` and surfaced `tasbeeh_daily_totals` write errors.
8. **Docs:** Added `.env.example`, `docs/DECISIONS.md`, and updated `docs/PROJECT_STATUS.md`.

## Database Status

- Applied all 10 migrations to Supabase project **`NOOR`** (`dmvsdsffwdylhcctzhlg`) on `2026-12-11` (remote versions `20261211125603` through `20261211150143`, including `durood_arabic_optional`).
- Both `tasbeeh_types.arabic` and `durood_types.arabic` are nullable (`is_nullable = YES`).
- Renamed local migration files in `supabase/migrations/` with `git mv` so prefixes match the remote versions recorded in `docs/DECISIONS.md`.
- All 22 tables exist in `public` with `rls_enabled = true`; `anon`/`PUBLIC` have 0 grants; `authenticated` has 0 `TRUNCATE`/`REFERENCES`/`TRIGGER` privileges; `islamic_content` grants `SELECT` only to `authenticated`.
- `public.tasbeeh_types` contains the 5 seeded system rows (`user_id = NULL`, `is_system = true`).
