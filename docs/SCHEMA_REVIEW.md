# NOOR — Schema Review (M2b)

**Scope:** Read-only review of the three files in `supabase/migrations/` against `src/`. No database was connected and no migrations were executed.

Reviewed migration files:
1. [20261207104550_20261207000000_initial_schema.sql.sql](file:///D:/projects/noor/supabase/migrations/20261207104550_20261207000000_initial_schema.sql.sql)
2. [20261209170000_qaza_completions_count_idempotency.sql](file:///D:/projects/noor/supabase/migrations/20261209170000_qaza_completions_count_idempotency.sql)
3. [20261209170500_user_durood_favourites.sql](file:///D:/projects/noor/supabase/migrations/20261209170500_user_durood_favourites.sql)

---

## 1. Code vs. Migrations: Missing & Unused Tables/Columns

### 1.1 Tables/columns used in `src/` that are MISSING from migrations
- **None.** Every table and column explicitly queried, inserted, updated, upserted, or filtered on in `src/` exists across the three migration files.

### 1.2 Tables in migrations NEVER used in `src/`
| Table | Defined in | Status in `src/` |
|---|---|---|
| `public.surah_bookmarks` | Initial schema | Never queried or mutated in `src/`; omitted from `BACKUP_TABLES` in [backup.ts](file:///D:/projects/noor/src/lib/backup.ts). |
| `public.content_reading_history` | Initial schema | Never queried or mutated in `src/`; omitted from `BACKUP_TABLES` in [backup.ts](file:///D:/projects/noor/src/lib/backup.ts). |

### 1.3 Columns in migrations NEVER used in `src/`
Note: Most pages use `.select('*')` and `SettingsPage` exports `*` via `BACKUP_TABLES`, so these columns are fetched over the wire, but **never read in UI/business logic or written by `src/`**:

| Table | Unused columns | Notes |
|---|---|---|
| `prayer_settings` | `created_at` | `updated_at` is written in [SettingsPage.tsx](file:///D:/projects/noor/src/pages/SettingsPage.tsx). |
| `prayer_occurrences` | `notes`, `created_at` | `notes` is typed in [types.ts](file:///D:/projects/noor/src/lib/types.ts) but never read or written in UI. |
| `qaza_estimates` | `note`, `created_at` | `note` is not even in `QazaEstimate` in [types.ts](file:///D:/projects/noor/src/lib/types.ts). |
| `qaza_completions` | `source_date`, `created_at` | `source_date` is typed in [types.ts](file:///D:/projects/noor/src/lib/types.ts) but never read or written in UI. |
| `tasbeeh_types` | `transliteration`, `created_at` | `translation` is rendered in [TasbeehPage.tsx](file:///D:/projects/noor/src/pages/TasbeehPage.tsx); `transliteration` is never rendered. |
| `tasbeeh_sessions` | `created_at` | `finished_at` is written on insert, never read in UI. |
| `tasbeeh_daily_totals` | `created_at`, `updated_at` | `updated_at` is written on update, never read. |
| `durood_types` | `is_favourite`, `created_at` | `is_favourite` is intentionally retained for Milestone 1 rollback safety; [DuroodPage.tsx](file:///D:/projects/noor/src/pages/DuroodPage.tsx) now uses `user_durood_favourites`. |
| `durood_sessions` | `started_at`, `created_at` | `durood_sessions` is only `INSERT`ed (with `type_id`, `count`, `finished_at`) and exported in backup; never `SELECT`ed in `DuroodPage.tsx`. |
| `durood_daily_totals` | `created_at`, `updated_at` | `updated_at` is written on update, never read. |
| `tahajjud_records` | `created_at`, `updated_at` | `notes` is used in [TahajjudPage.tsx](file:///D:/projects/noor/src/pages/TahajjudPage.tsx). |
| `tahajjud_reminders` | `created_at`, `updated_at` | — |
| `surah_reminders` | `created_at`, `updated_at` | — |
| `surah_reading_history` | `created_at` | — |
| `surah_bookmarks` | All (`id`, `user_id`, `surah_number`, `last_ayah`, `updated_at`) | Entire table unused. |
| `habits` | `is_active`, `created_at`, `updated_at` | `is_active` is typed in [types.ts](file:///D:/projects/noor/src/lib/types.ts) but never filtered or toggled in [HabitsPage.tsx](file:///D:/projects/noor/src/pages/HabitsPage.tsx). |
| `habit_logs` | `created_at`, `updated_at` | — |
| `islamic_content` | `created_at` | `transliteration` is used in [MotivationPage.tsx](file:///D:/projects/noor/src/pages/MotivationPage.tsx). |
| `user_favourites` | `created_at` | — |
| `user_durood_favourites` | `created_at` | — |
| `content_reading_history` | All (`id`, `user_id`, `content_id`, `shown_date`, `created_at`) | Entire table unused. |

---

## 2. Per-Table RLS & Role Access Audit

- **RLS Enabled:** Yes, on all 22 tables.
- **`anon` Access:** No table grants privileges to `anon` (or `PUBLIC`), and no policy targets `anon` or `public`. All grants and policies are scoped `TO authenticated`. Therefore, **no table is readable or writable by `anon`**.
- **Per-table policy matrix (`TO authenticated`):**

| Table | RLS | SELECT | INSERT | UPDATE | DELETE | Scoped to `auth.uid() = user_id`? |
|---|---|---|---|---|---|---|
| `prayer_settings` | Yes | Yes | Yes | Yes | Yes | Yes |
| `prayer_occurrences` | Yes | Yes | Yes | Yes | Yes | Yes |
| `qaza_estimates` | Yes | Yes | Yes | Yes | Yes | Yes |
| `qaza_completions` | Yes | Yes | Yes | No | Yes | Yes (append-only; undo = delete) |
| `qaza_adjustments` | Yes | Yes | Yes | No | Yes | Yes (append-only; undo = delete) |
| `tasbeeh_sessions` | Yes | Yes | Yes | Yes | Yes | Yes |
| `tasbeeh_daily_totals` | Yes | Yes | Yes | Yes | Yes | Yes |
| `durood_sessions` | Yes | Yes | Yes | Yes | Yes | Yes |
| `durood_daily_totals` | Yes | Yes | Yes | Yes | Yes | Yes |
| `tahajjud_records` | Yes | Yes | Yes | Yes | Yes | Yes |
| `tahajjud_reminders` | Yes | Yes | Yes | Yes | Yes | Yes |
| `surah_reminders` | Yes | Yes | Yes | Yes | Yes | Yes |
| `surah_reading_history` | Yes | Yes | Yes | No | Yes | Yes |
| `surah_bookmarks` | Yes | Yes | Yes | Yes | Yes | Yes |
| `habits` | Yes | Yes | Yes | Yes | Yes | Yes |
| `habit_logs` | Yes | Yes | Yes | Yes | Yes | Yes |
| `user_favourites` | Yes | Yes | Yes | No | Yes | Yes |
| `user_durood_favourites` | Yes | Yes | Yes | No | Yes | Yes |
| `content_reading_history` | Yes | Yes | Yes | No | No | Yes |
| `tasbeeh_types` | Yes | **USING (true)** | Yes | Yes | Yes | **NO on SELECT** (see §3) |
| `durood_types` | Yes | **USING (true)** | Yes | Yes | Yes | **NO on SELECT** (see §3) |
| `islamic_content` | Yes | **USING (true)** | Yes | Yes | Yes | **NO on SELECT** (see §3) |

---

## 3. Shared Tables (`islamic_content`, `tasbeeh_types`, `durood_types`)

### How ownership is modelled
- `user_id` is nullable (`uuid REFERENCES auth.users(id) ON DELETE CASCADE`, with no `DEFAULT auth.uid()`).
- System/shared rows are intended to have `user_id IS NULL` (and `is_system = true` on `tasbeeh_types` and `durood_types`; `islamic_content` has no `is_system` column).
- Custom user rows have `user_id = auth.uid()`.

### Is it safe?
- **No — Critical Cross-User Privacy Leak on `SELECT`:**
  All three tables have:
  ```sql
  CREATE POLICY "..." ON public.<table_name>
    FOR SELECT TO authenticated USING (true);
  ```
  Because `USING (true)` does not filter by `user_id IS NULL OR auth.uid() = user_id`, **any signed-in user can read every other user's custom tasbeeh types, custom durood types, and custom `islamic_content` rows** (and `SettingsPage` backup exports them too!).
- **Missing `is_system` / `user_id` integrity check:**
  On `tasbeeh_types` and `durood_types`, an authenticated user can `INSERT` a row with their own `user_id` AND `is_system = true` (spoofing a system row), because there is no `CHECK` constraint enforcing `(is_system = true AND user_id IS NULL) OR (is_system = false AND user_id IS NOT NULL)`.

### Who can write to them?
- `INSERT`, `UPDATE`, and `DELETE` policies require `auth.uid() = user_id`. Because `auth.uid()` is never `NULL` for an `authenticated` session and `NULL = uuid` is falsy in SQL, regular users **cannot** insert, update, or delete system rows (`user_id IS NULL`). Only `service_role` / database admin roles (which bypass RLS) can write system rows.
- However, `islamic_content` grants `INSERT, UPDATE, DELETE` to `authenticated` even though the application treats it as strictly read-only system content.

---

## 4. Missing Indexes & Missing Unique Constraints

### 4.1 Missing Indexes on `user_id` and Date Columns
(Note: `UNIQUE (user_id, ...)` constraints automatically create a B-tree index with `user_id` as the leading column.)

| Table | Missing Index | Query Pattern in `src/` |
|---|---|---|
| `qaza_adjustments` | `(user_id, created_at DESC)` | `QazaPage.tsx`: `select('*').order('created_at', { ascending: false })` |
| `qaza_completions` | `(user_id, completed_on DESC)` | `AnalyticsPage.tsx`: `.gte('completed_on', sinceStr)` (existing index has `prayer` before `completed_on`) |
| `habits` | `(user_id, sort_order)` | `HabitsPage.tsx`: `select('*').order('sort_order')` |
| `habit_logs` | `(user_id, log_date DESC)` | `HabitsPage.tsx` & `AnalyticsPage.tsx`: `.gte('log_date', ...)` without `habit_id` |
| `islamic_content` | `(day_index)` | `MotivationPage.tsx` & `DashboardPage.tsx`: `.order('day_index')` |

Also note: `idx_user_durood_favourites_user (user_id, durood_type_id)` in migration 3 is redundant with `UNIQUE (user_id, durood_type_id)`.

### 4.2 Missing Unique Constraints
- Daily records (`prayer_occurrences`, `tasbeeh_daily_totals`, `durood_daily_totals`, `tahajjud_records`, `surah_reading_history`, `habit_logs`, `content_reading_history`), completions (`qaza_completions.idempotency_key`), and favourites (`user_favourites`, `user_durood_favourites`) all have appropriate `UNIQUE` constraints.
- **Missing partial unique constraints for system rows:**
  - `tasbeeh_types`: `UNIQUE (user_id, name)` treats `NULL` `user_id` values as distinct in standard PostgreSQL `UNIQUE` constraints, so **duplicate system rows with `user_id IS NULL` and the same `name` are not prevented**. Needs `CREATE UNIQUE INDEX ... ON public.tasbeeh_types (name) WHERE user_id IS NULL;`.
  - `durood_types`: Same issue. Needs `CREATE UNIQUE INDEX ... ON public.durood_types (name) WHERE user_id IS NULL;`.

---

## 5. Missing CHECK Constraints

| Table | Column(s) | Missing Constraint |
|---|---|---|
| `prayer_settings` | `latitude`, `longitude` | `CHECK (latitude BETWEEN -90 AND 90)`, `CHECK (longitude BETWEEN -180 AND 180)` |
| `qaza_estimates` | `estimated_outstanding`, `weekly_frequency` | `CHECK (estimated_outstanding >= 0)`, `CHECK (weekly_frequency >= 0 AND weekly_frequency <= 7)` |
| `qaza_adjustments` | `delta`, `reason` | `CHECK (delta <> 0)`, `CHECK (length(trim(reason)) > 0)` |
| `tasbeeh_types` | `default_target`, `is_system`/`user_id` | `CHECK (default_target > 0)`, `CHECK ((is_system = true AND user_id IS NULL) OR (is_system = false AND user_id IS NOT NULL))` |
| `tasbeeh_sessions` | `count`, `target`, timestamps | `CHECK (count >= 0)`, `CHECK (target IS NULL OR target > 0)`, `CHECK (finished_at IS NULL OR finished_at >= started_at)` |
| `tasbeeh_daily_totals` | `total` | `CHECK (total >= 0)` |
| `durood_types` | `daily_goal`, `is_system`/`user_id` | `CHECK (daily_goal > 0)`, `CHECK ((is_system = true AND user_id IS NULL) OR (is_system = false AND user_id IS NOT NULL))` |
| `durood_sessions` | `count`, timestamps | `CHECK (count >= 0)`, `CHECK (finished_at IS NULL OR finished_at >= started_at)` |
| `durood_daily_totals` | `total` | `CHECK (total >= 0)` |
| `surah_bookmarks` | `last_ayah` | `CHECK (last_ayah >= 1)` |
| `habits` | `daily_target`, `weekly_target` | `CHECK (daily_target > 0)`, `CHECK (weekly_target IS NULL OR weekly_target > 0)` |
| `habit_logs` | `value` | `CHECK (value >= 0)` |

Enums and status values (`prayer_name`, `prayer_status`, `content_kind`, `habit_schedule`, `asr_madhab`, `tahajjud_reminders.mode`, `surah_number IN (56, 67)`) and `date` types are already properly constrained.

---

## 6. Seed Data Status

- **Is anything seeded at all?** **No.** There is no `supabase/seed.sql`, no `INSERT` statements in `supabase/migrations/`, and no client-side auto-seeding for `tasbeeh_types`, `durood_types`, or `islamic_content` in `src/`. (Only `habits` has client-side auto-seeding in [HabitsPage.tsx](file:///D:/projects/noor/src/pages/HabitsPage.tsx)).
- **Impact on a fresh database:**
  - `TasbeehPage` and `DuroodPage` load zero system presets (users only see "+ Add custom").
  - `DashboardPage` and `MotivationPage` show no daily reminder/content.
- **How seed data should be loaded:**
  - Add an idempotent seed migration (using `INSERT ... ON CONFLICT DO NOTHING` backed by the partial unique indexes on `WHERE user_id IS NULL`) so both local resets and `supabase db push` deployments populate system `tasbeeh_types`, `durood_types`, and `islamic_content`.

---

## 7. Double `.sql.sql` Migration Filename

File: `supabase/migrations/20261207104550_20261207000000_initial_schema.sql.sql` (also has a doubled timestamp prefix).

**Safe way to fix it:**
- Supabase CLI tracks applied migrations in `supabase_migrations.schema_migrations` by the leading **version** (`20261207104550`).
- **Keep the leading version `20261207104550`** and rename the file to `20261207104550_initial_schema.sql`:
  ```powershell
  git mv supabase/migrations/20261207104550_20261207000000_initial_schema.sql.sql supabase/migrations/20261207104550_initial_schema.sql
  ```
- **If the migration has NOT been applied to any remote DB:** nothing else is needed.
- **If it HAS already been applied to a remote DB:** verify with `supabase migration list` that version `20261207104550` is marked applied. Do **not** change `20261207104550` to `20261207000000`, or the CLI will treat it as a brand-new unapplied migration and attempt to re-run it.

---

## 8. Proposed Ordered Corrective Migrations (NOT Applied)

### Migration 1: `20261210000000_fix_shared_tables_rls_and_ownership.sql`
Fixes the cross-user `SELECT` leak, enforces `is_system` / `user_id` consistency, adds partial unique indexes for system rows, and locks down writes on `islamic_content`.

```sql
-- 1. Fix SELECT policies on shared tables so users only see system rows + their own rows
DROP POLICY IF EXISTS "Anyone signed in can read tasbeeh types" ON public.tasbeeh_types;
CREATE POLICY "Users can read system or own tasbeeh types" ON public.tasbeeh_types
  FOR SELECT TO authenticated
  USING (user_id IS NULL OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone signed in can read durood types" ON public.durood_types;
CREATE POLICY "Users can read system or own durood types" ON public.durood_types
  FOR SELECT TO authenticated
  USING (user_id IS NULL OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone signed in can read islamic content" ON public.islamic_content;
CREATE POLICY "Users can read system or own islamic content" ON public.islamic_content
  FOR SELECT TO authenticated
  USING (user_id IS NULL OR auth.uid() = user_id);

-- 2. Lock down islamic_content writes from authenticated users (read-only system table)
DROP POLICY IF EXISTS "Users can insert own content" ON public.islamic_content;
DROP POLICY IF EXISTS "Users can update own content" ON public.islamic_content;
DROP POLICY IF EXISTS "Users can delete own content" ON public.islamic_content;
REVOKE INSERT, UPDATE, DELETE ON public.islamic_content FROM authenticated;

-- 3. Prevent users from spoofing is_system = true on custom rows
DO $$ BEGIN
  ALTER TABLE public.tasbeeh_types
    ADD CONSTRAINT tasbeeh_types_system_ownership_chk
    CHECK ((is_system = true AND user_id IS NULL) OR (is_system = false AND user_id IS NOT NULL));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.durood_types
    ADD CONSTRAINT durood_types_system_ownership_chk
    CHECK ((is_system = true AND user_id IS NULL) OR (is_system = false AND user_id IS NOT NULL));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 4. Prevent duplicate system rows where user_id IS NULL
CREATE UNIQUE INDEX IF NOT EXISTS uq_tasbeeh_types_system_name
  ON public.tasbeeh_types (name) WHERE user_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_durood_types_system_name
  ON public.durood_types (name) WHERE user_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_islamic_content_system_day_source
  ON public.islamic_content (day_index, source) WHERE user_id IS NULL;
```

### Migration 2: `20261210000100_add_missing_indexes.sql`
Adds missing `user_id` and date-range indexes, and removes the redundant index on `user_durood_favourites`.

```sql
CREATE INDEX IF NOT EXISTS idx_qaza_adjustments_user_created
  ON public.qaza_adjustments (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_qaza_completions_user_date
  ON public.qaza_completions (user_id, completed_on DESC);

CREATE INDEX IF NOT EXISTS idx_habits_user_sort
  ON public.habits (user_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_habit_logs_user_date
  ON public.habit_logs (user_id, log_date DESC);

CREATE INDEX IF NOT EXISTS idx_islamic_content_day_index
  ON public.islamic_content (day_index);

-- Covered by UNIQUE (user_id, durood_type_id)
DROP INDEX IF EXISTS public.idx_user_durood_favourites_user;
```

### Migration 3: `20261210000200_add_missing_check_constraints.sql`
Adds missing `CHECK` constraints for counts, targets, coordinates, and timestamps.

```sql
DO $$ BEGIN
  ALTER TABLE public.prayer_settings
    ADD CONSTRAINT prayer_settings_lat_lng_chk
    CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.qaza_estimates
    ADD CONSTRAINT qaza_estimates_nonneg_chk
    CHECK (estimated_outstanding >= 0 AND weekly_frequency >= 0 AND weekly_frequency <= 7);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.qaza_adjustments
    ADD CONSTRAINT qaza_adjustments_valid_chk
    CHECK (delta <> 0 AND length(trim(reason)) > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.tasbeeh_types
    ADD CONSTRAINT tasbeeh_types_target_positive_chk CHECK (default_target > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.tasbeeh_sessions
    ADD CONSTRAINT tasbeeh_sessions_valid_chk
    CHECK (count >= 0 AND (target IS NULL OR target > 0) AND (finished_at IS NULL OR finished_at >= started_at));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.tasbeeh_daily_totals
    ADD CONSTRAINT tasbeeh_daily_totals_nonneg_chk CHECK (total >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.durood_types
    ADD CONSTRAINT durood_types_goal_positive_chk CHECK (daily_goal > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.durood_sessions
    ADD CONSTRAINT durood_sessions_valid_chk
    CHECK (count >= 0 AND (finished_at IS NULL OR finished_at >= started_at));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.durood_daily_totals
    ADD CONSTRAINT durood_daily_totals_nonneg_chk CHECK (total >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.surah_bookmarks
    ADD CONSTRAINT surah_bookmarks_ayah_positive_chk CHECK (last_ayah >= 1);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.habits
    ADD CONSTRAINT habits_targets_positive_chk
    CHECK (daily_target > 0 AND (weekly_target IS NULL OR weekly_target > 0));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.habit_logs
    ADD CONSTRAINT habit_logs_value_nonneg_chk CHECK (value >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
```

### Migration 4: `20261210000300_seed_system_content.sql`
Idempotently seeds default system `tasbeeh_types`, `durood_types`, and `islamic_content` (`user_id = NULL`).

```sql
INSERT INTO public.tasbeeh_types (user_id, name, arabic, transliteration, translation, default_target, is_system, sort_order)
VALUES
  (NULL, 'SubhanAllah', 'سُبْحَانَ اللَّهِ', 'SubhanAllah', 'Glory be to Allah', 33, true, 1),
  (NULL, 'Alhamdulillah', 'الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'All praise is due to Allah', 33, true, 2),
  (NULL, 'Allahu Akbar', 'اللَّهُ أَكْبَرُ', 'Allahu Akbar', 'Allah is the Greatest', 34, true, 3),
  (NULL, 'Astaghfirullah', 'أَسْتَغْفِرُ اللَّهَ', 'Astaghfirullah', 'I seek forgiveness from Allah', 100, true, 4),
  (NULL, 'La ilaha illallah', 'لَا إِلَٰهَ إِلَّا اللَّهُ', 'La ilaha illallah', 'There is no deity worthy of worship except Allah', 100, true, 5)
ON CONFLICT (name) WHERE user_id IS NULL DO NOTHING;

INSERT INTO public.durood_types (user_id, name, arabic, transliteration, translation, daily_goal, is_system, sort_order)
VALUES
  (NULL, 'Salawat (Short)', 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ', 'Allahumma salli ''ala Muhammadin wa ''ala ali Muhammad', 'O Allah, send prayers upon Muhammad and upon the family of Muhammad.', 100, true, 1),
  (NULL, 'Durood Ibrahim', 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ', 'Allahumma salli ''ala Muhammadin wa ''ala ali Muhammadin kama sallayta ''ala Ibrahima wa ''ala ali Ibrahima innaka Hamidun Majid', 'O Allah, send prayers upon Muhammad and the family of Muhammad, as You sent prayers upon Ibrahim and the family of Ibrahim; indeed You are Praiseworthy and Glorious.', 10, true, 2)
ON CONFLICT (name) WHERE user_id IS NULL DO NOTHING;

INSERT INTO public.islamic_content (user_id, kind, arabic, transliteration, translation, source, day_index)
VALUES
  (NULL, 'ayah', 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', 'Fa inna ma''al-''usri yusra', 'For indeed, with hardship will be ease.', 'Quran 94:5', 0),
  (NULL, 'ayah', 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', 'Ala bidhikrillahi tatma''innul-qulub', 'Unquestionably, by the remembrance of Allah hearts are assured.', 'Quran 13:28', 1),
  (NULL, 'hadith', NULL, NULL, 'The most beloved of deeds to Allah are those that are most consistent, even if they are small.', 'Sahih al-Bukhari 6464', 2)
ON CONFLICT (day_index, source) WHERE user_id IS NULL DO NOTHING;
```
