-- ====================================================================
-- Detailed Database State Diagnosis
-- ====================================================================
-- Purpose: Get comprehensive view of current database state

-- 1. Column types (most important)
SELECT
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;

-- 2. Row counts for all tables
SELECT
    'users' AS table_name,
    COUNT(*) AS total_rows,
    COUNT(*) FILTER (WHERE id::text LIKE 'user_%') AS app_format_ids,
    COUNT(*) FILTER (WHERE id::text NOT LIKE 'user_%') AS other_format_ids
FROM users
UNION ALL
SELECT
    'word_progress' AS table_name,
    COUNT(*) AS total_rows,
    COUNT(*) FILTER (WHERE user_id::text LIKE 'user_%') AS app_format_ids,
    COUNT(*) FILTER (WHERE user_id::text NOT LIKE 'user_%') AS other_format_ids
FROM word_progress
UNION ALL
SELECT
    'user_stats' AS table_name,
    COUNT(*) AS total_rows,
    COUNT(*) FILTER (WHERE user_id::text LIKE 'user_%') AS app_format_ids,
    COUNT(*) FILTER (WHERE user_id::text NOT LIKE 'user_%') AS other_format_ids
FROM user_stats
UNION ALL
SELECT
    'app_settings' AS table_name,
    COUNT(*) AS total_rows,
    COUNT(*) FILTER (WHERE user_id::text LIKE 'user_%') AS app_format_ids,
    COUNT(*) FILTER (WHERE user_id::text NOT LIKE 'user_%') AS other_format_ids
FROM app_settings
UNION ALL
SELECT
    'licenses' AS table_name,
    COUNT(*) AS total_rows,
    COUNT(*) FILTER (WHERE user_id::text LIKE 'user_%') AS app_format_ids,
    COUNT(*) FILTER (WHERE user_id::text NOT LIKE 'user_%') AS other_format_ids
FROM licenses;

-- 3. Sample data from each table (actual values)
SELECT 'users' AS table_name, id::text AS user_id_value, created_at
FROM users
ORDER BY created_at DESC
LIMIT 3;

SELECT 'word_progress' AS table_name, user_id::text AS user_id_value, word_id, created_at
FROM word_progress
ORDER BY created_at DESC
LIMIT 3;

SELECT 'user_stats' AS table_name, user_id::text AS user_id_value, created_at
FROM user_stats
ORDER BY created_at DESC
LIMIT 3;

SELECT 'app_settings' AS table_name, user_id::text AS user_id_value, created_at
FROM app_settings
ORDER BY created_at DESC
LIMIT 3;

SELECT 'licenses' AS table_name, user_id::text AS user_id_value, created_at
FROM licenses
ORDER BY created_at DESC
LIMIT 3;

-- 4. Foreign key constraints check
SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid::regclass IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
    AND contype = 'f'
ORDER BY conrelid::regclass;

-- 5. RLS status
SELECT
    tablename,
    rowsecurity AS rls_enabled
FROM pg_tables
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename;
