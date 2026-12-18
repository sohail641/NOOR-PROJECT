# NOOR — Architecture & Security Decisions

## M1: Safety and Cleanup (`chore/m1-stabilize`)

1. **Signup Gating (`VITE_ALLOW_SIGNUP`):**
   - `VITE_ALLOW_SIGNUP` defaults to `false` (`import.meta.env.VITE_ALLOW_SIGNUP === 'true'`). When `false`, `AuthScreen` hides the "Create account" option and `useAuth.signUp` refuses to call `supabase.auth.signUp`.
   - **Security Note:** The client-side `VITE_ALLOW_SIGNUP` flag is a UI/UX guard only and **is not security**. Anyone with the public `anon` key can still call Supabase Auth APIs directly unless public signups are disabled in the **Supabase / Bolt Dashboard (Authentication > Providers / Settings > Disable Signups)**.

2. **Password Reset (`/reset-password`):**
   - "Forgot password?" on `AuthScreen` calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: '${origin}/reset-password' })` and always displays the same confirmation message regardless of whether the email exists (preventing user enumeration).
   - `/reset-password` enforces a minimum 12-character password and confirmation match before calling `supabase.auth.updateUser({ password })`.

3. **Backup Export (`src/lib/backup.ts`):**
   - Exports all 19 user-accessible tables used by the application using `.range()` pagination in pages of `1000` rows to prevent Supabase's default 1000-row cap from silently truncating data.
   - Missing/unmigrated tables (e.g., `user_durood_favourites` prior to migration) are recorded in `metadata.skipped_tables` and `metadata.errors` without aborting the export.

4. **Dependencies & Tooling:**
   - Removed unused `date-fns`; retained `@tanstack/react-query` for future data-fetching consolidation.
   - Replaced `eslint-plugin-react-hooks@5.1.0-rc.0` with `^5.2.0` (latest stable 5.x compatible with ESLint 9 without v7 React Compiler rules breaking existing effects).
   - Kept `TasbeehPage` two-step session/daily-total save design until Milestone M3, adding explicit error surfacing for `tasbeeh_daily_totals` writes.


## M2: Schema Review & Corrective Migrations (`chore/m2c-schema-fixes`)

1. **Migration Filename Normalization:**
   - Renamed `20261207104550_20261207000000_initial_schema.sql.sql` to `20261207104550_initial_schema.sql`, preserving the leading `20261207104550` version tracked by `supabase_migrations.schema_migrations`.

2. **Shared-Table RLS & Ownership Integrity (`20261210000000_fix_shared_tables_rls_and_ownership.sql`):**
   - Tightened `SELECT` policies on `tasbeeh_types`, `durood_types`, and `islamic_content` from `USING (true)` to `USING (user_id IS NULL OR auth.uid() = user_id)` so custom user rows are never readable by other authenticated users.
   - Revoked `INSERT`, `UPDATE`, and `DELETE` on `islamic_content` from `authenticated` (system-managed read-only table).
   - Added `CHECK ((is_system = true AND user_id IS NULL) OR (is_system = false AND user_id IS NOT NULL))` on `tasbeeh_types` and `durood_types` to prevent users from spoofing `is_system = true`, plus partial unique indexes `WHERE user_id IS NULL` to prevent duplicate system rows.

3. **Indexes & Constraints (`20261210000100_add_missing_indexes.sql`, `20261210000200_add_missing_check_constraints.sql`):**
   - Added missing `user_id`/date indexes (`qaza_adjustments`, `qaza_completions`, `habits`, `habit_logs`, `islamic_content`) and dropped the redundant `idx_user_durood_favourites_user` index.
   - Added `CHECK` constraints for coordinates, non-negative/positive counts and targets, non-zero adjustments with non-empty reasons, and `finished_at >= started_at`.

4. **System Seed Data (`20261210000300_tasbeeh_arabic_optional_and_seed.sql`):**
   - Altered `tasbeeh_types.arabic` to nullable (`DROP NOT NULL`) and updated `TasbeehType.arabic` to `string | null` (with safe empty/null rendering in `TasbeehPage.tsx`).
   - Seeded the 5 core system `tasbeeh_types` (`SubhanAllah`, `Alhamdulillah`, `Allahu Akbar`, `Astaghfirullah`, `La ilaha illallah`) with `user_id = NULL`, `is_system = true`, `default_target`, and `sort_order` only (leaving `arabic`, `transliteration`, and `translation` `NULL`). `durood_types` and `islamic_content` are intentionally left unseeded pending verified text.

5. **Revoke `anon` Grants (`20261211125817_revoke_anon_grants.sql`):**
   - Explicitly revoked `ALL` on existing and future tables and sequences in `public` from `anon`.

6. **Revoke Extra Table Privileges (`20261211131024_revoke_extra_privileges.sql`):**
   - Revoked `TRUNCATE`, `REFERENCES`, and `TRIGGER` on existing and future tables in `public` from `authenticated`.
   - Revoked `ALL` on `public.islamic_content` from `authenticated` and re-granted `SELECT` only.

7. **Remote Migration Versions (`NOOR` / `dmvsdsffwdylhcctzhlg`):**
   Local migration files were renamed with `git mv` to match the remote versions recorded by Supabase:

   | Previous Local Filename | Renamed Local File (Remote Version) | Remote Name |
   |---|---|---|
   | `20261207104550_initial_schema.sql` | `20261211125603_initial_schema.sql` | `initial_schema` |
   | `20261209170000_qaza_completions_count_idempotency.sql` | `20261211125608_qaza_completions_count_idempotency.sql` | `qaza_completions_count_idempotency` |
   | `20261209170500_user_durood_favourites.sql` | `20261211125614_user_durood_favourites.sql` | `user_durood_favourites` |
   | `20261210000000_fix_shared_tables_rls_and_ownership.sql` | `20261211125719_fix_shared_tables_rls_and_ownership.sql` | `fix_shared_tables_rls_and_ownership` |
   | `20261210000100_add_missing_indexes.sql` | `20261211125758_add_missing_indexes.sql` | `add_missing_indexes` |
   | `20261210000200_add_missing_check_constraints.sql` | `20261211125804_add_missing_check_constraints.sql` | `add_missing_check_constraints` |
   | `20261210000300_tasbeeh_arabic_optional_and_seed.sql` | `20261211125809_tasbeeh_arabic_optional_and_seed.sql` | `tasbeeh_arabic_optional_and_seed` |
   | `20261210000400_revoke_anon_grants.sql` | `20261211125817_revoke_anon_grants.sql` | `revoke_anon_grants` |
   | `20261211000500_revoke_extra_privileges.sql` | `20261211131024_revoke_extra_privileges.sql` | `revoke_extra_privileges` |
   | `20261211202000_durood_arabic_optional.sql` | `20261211150143_durood_arabic_optional.sql` | `durood_arabic_optional` |

## M2f: Current Prayer Window (`fix/m2f-current-prayer`)

1. **Isha End-Time Assumption (`DEFAULT_ISHA_END_RULE = 'fajr'`):**
   - In `src/lib/prayer.ts`, `getPrayerState` treats the Isha prayer window as lasting until the next Fajr (default `'fajr'`), including after midnight before today's Fajr (where `currentStartedAt` is yesterday's Isha and `currentEndsAt` is today's Fajr).
   - An alternative `'midnight'` rule option is typed in `IshaEndRule` but intentionally left unimplemented.
   - **Assumption pending scholar review:** Whether to treat Isha's preferred/end boundary as Islamic midnight or next Fajr depends on madhab and scholarly guidance; NOOR keeps `'fajr'` as a single named constant pending review.

## M2h: Tahajjud Night Window (`fix/m2h-tahajjud-timeline`)

1. **Night Window Definition (`NIGHT_WINDOW_BOUNDARIES = { start: 'maghrib', end: 'fajr' }`):**
   - `getNightWindow` in `src/lib/prayer.ts` defines the night window as **Maghrib to Fajr**, with `midnight = start + (end - start) / 2` and `lastThirdStart = end - (end - start) / 3`.
   - **Assumption pending scholar review:** Defining night boundaries from Maghrib to Fajr (specifically Fajr Sadiq rather than sunrise) follows the standard juristic night definition; kept as a single named constant pending review.

## M3: Atomic & Idempotent Session Saves (`feat/m3-safe-saves`)

1. **Atomic RPCs (`20261216133335_atomic_session_saves.sql`):**
   - Added nullable `client_id uuid` to `public.tasbeeh_sessions` and `public.durood_sessions` with partial unique indexes `WHERE client_id IS NOT NULL` on `(user_id, client_id)`.
   - Added `SECURITY INVOKER` (`SET search_path = ''`) functions `public.save_tasbeeh_session(...)` and `public.save_durood_session(...)` that derive `user_id` from `auth.uid()`, insert the session (`ON CONFLICT DO NOTHING`), and update the daily total only when a new session row is inserted.
   - Revoked `EXECUTE` from `PUBLIC` and `anon`; granted `EXECUTE` to `authenticated` only.
   - Remote version recorded on `NOOR` (`dmvsdsffwdylhcctzhlg`): `20261216133335` (`atomic_session_saves`).

## M2g: Manage Custom Tasbeeh & Durood (`feat/m2g-manage-custom-zikr`)

1. **Soft-Archive (`20261216183926_types_archive.sql`):**
   - Added nullable `archived_at timestamptz` to `public.tasbeeh_types` and `public.durood_types` so custom items can be hidden and restored without triggering `ON DELETE CASCADE` on historical sessions, daily totals, or `user_durood_favourites`.
   - Remote version recorded on `NOOR` (`dmvsdsffwdylhcctzhlg`): `20261216183926` (`types_archive`).
2. **Block Hard Deletes (`20261216185315_types_no_delete.sql`):**
   - Drops the `DELETE` RLS policies and revokes `DELETE` from `authenticated` on `public.tasbeeh_types` and `public.durood_types`.
   - Remote version recorded on `NOOR` (`dmvsdsffwdylhcctzhlg`): `20261216185315` (`types_no_delete`).

## UI Redesign (`feat/figma-ui-redesign`)

1. **Palette Change (Cream, Brown, Green, and Orange replacing Black & Gold):**
   - The warm cream/parchment (`#F4EFE1` / `#FFFDFA`), espresso brown (`#473C33`), olive green (`#ABC270` / `#B0C972`), and warm amber/terracotta (`#FEC868` / `#FDA769` / `#B56E3B`) palette replaces the earlier `#080808` black and `#C6A15B` gold dark-mode design **on purpose**, following the NOOR Figma design system while keeping all Supabase queries, auth, RLS, and pure calculations unchanged.
   - `index.html` (`<meta name="theme-color" content="#F4EFE1" />`) and `public/favicon.svg` (`#473C33`, `#645447`, `#FEC868`, `#ABC270`) were updated to match the new palette.
   - Full color tokens, contrast ratios, typography, spacing, and component inventory are documented in `docs/DESIGN_SYSTEM.md`.
