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
