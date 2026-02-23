-- ====================================================================
-- Verification Script - Check After Fix
-- ====================================================================
-- Purpose: Verify that the fix was successful
-- Run this after executing 02-fix-uuid-to-text-clean.sql

-- ====================================================================
-- TEST 1: Verify Column Types
-- ====================================================================
-- Expected: All data_type values should be 'text'

SELECT
    'COLUMN_TYPE_CHECK' AS check_type,
    table_name,
    column_name,
    data_type,
    CASE
        WHEN data_type = 'text' THEN 'PASS'
        ELSE 'FAIL'
    END AS status
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;

-- ====================================================================
-- TEST 2: Verify Foreign Key Constraints
-- ====================================================================
-- Expected: 4 constraints (word_progress, user_stats, app_settings, licenses)

SELECT
    'FOREIGN_KEY_CHECK' AS check_type,
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table,
    CASE
        WHEN confrelid::regclass = 'users'::regclass THEN 'PASS'
        ELSE 'FAIL'
    END AS status
FROM pg_constraint
WHERE conrelid::regclass IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
    AND contype = 'f'
ORDER BY conrelid::regclass;

-- ====================================================================
-- TEST 3: Verify RLS is Enabled
-- ====================================================================
-- Expected: All rowsecurity = true

SELECT
    'RLS_STATUS_CHECK' AS check_type,
    tablename,
    rowsecurity AS rls_enabled,
    CASE
        WHEN rowsecurity = true THEN 'PASS'
        ELSE 'FAIL'
    END AS status
FROM pg_tables
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename;

-- ====================================================================
-- TEST 4: Verify RLS Policies Exist
-- ====================================================================
-- Expected: Multiple policies for each table

SELECT
    'RLS_POLICIES_CHECK' AS check_type,
    tablename,
    policyname,
    cmd,
    CASE
        WHEN qual IS NOT NULL OR with_check IS NOT NULL THEN 'PASS'
        ELSE 'FAIL'
    END AS status
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;

-- ====================================================================
-- TEST 5: Check for Application Data
-- ====================================================================
-- Expected: Should see rows with user_id like 'user_%'

SELECT
    'DATA_CHECK' AS check_type,
    'word_progress' AS table_name,
    COUNT(*) AS total_rows,
    COUNT(*) FILTER (WHERE user_id LIKE 'user_%') AS app_user_rows,
    COUNT(*) FILTER (WHERE user_id NOT LIKE 'user_%') AS other_rows
FROM word_progress

UNION ALL

SELECT
    'DATA_CHECK' AS check_type,
    'user_stats' AS table_name,
    COUNT(*) AS total_rows,
    COUNT(*) FILTER (WHERE user_id LIKE 'user_%') AS app_user_rows,
    COUNT(*) FILTER (WHERE user_id NOT LIKE 'user_%') AS other_rows
FROM user_stats

UNION ALL

SELECT
    'DATA_CHECK' AS check_type,
    'users' AS table_name,
    COUNT(*) AS total_rows,
    COUNT(*) FILTER (WHERE id LIKE 'user_%') AS app_user_rows,
    COUNT(*) FILTER (WHERE id NOT LIKE 'user_%') AS other_rows
FROM users;

-- ====================================================================
-- TEST 6: Sample Data Inspection
-- ====================================================================
-- Expected: Should see actual user_id values in 'user_xxx' format

SELECT
    'SAMPLE_DATA' AS check_type,
    'users' AS table_name,
    id AS user_id,
    created_at
FROM users
ORDER BY created_at DESC
LIMIT 5;
