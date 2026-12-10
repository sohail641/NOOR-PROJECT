-- NOOR — Read-only RLS & Privilege Verification Queries
-- Run these queries in the Supabase SQL Editor after applying M2c migrations.

-- (a) Verify pg_policies shows exactly ONE SELECT policy per shared table
--     with qual matching: ((user_id IS NULL) OR (auth.uid() = user_id))
SELECT
  tablename,
  COUNT(*) AS select_policy_count,
  ARRAY_AGG(policyname) AS policy_names,
  ARRAY_AGG(qual) AS quals
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('tasbeeh_types', 'durood_types', 'islamic_content')
  AND cmd = 'SELECT'
GROUP BY tablename
ORDER BY tablename;
-- Expected: 3 rows (durood_types, islamic_content, tasbeeh_types),
--           select_policy_count = 1 for each,
--           quals = {"((user_id IS NULL) OR (auth.uid() = user_id))"}.

-- (b) Verify RLS is enabled on every table in public schema
--     Expected: 0 rows returned (any returned row is a table WITHOUT RLS).
SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relrowsecurity = false
ORDER BY c.relname;

-- (c) Verify NO grants exist for the anon role on any public table
--     Expected: 0 rows returned.
SELECT
  table_schema,
  table_name,
  grantee,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'PUBLIC')
ORDER BY table_name, privilege_type;

-- (d) Verify islamic_content has NO write privileges for authenticated
--     Expected: only SELECT is returned (0 INSERT/UPDATE/DELETE rows).
SELECT
  table_name,
  grantee,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name = 'islamic_content'
  AND grantee = 'authenticated'
ORDER BY privilege_type;
