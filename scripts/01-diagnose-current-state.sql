-- ====================================================================
-- Diagnostic Script - Check Current Database State
-- ====================================================================
-- Purpose: Before making changes, check current RLS policies, column types, and constraints
-- Execute this first to understand the current state

-- 1. Check current column types
SELECT
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;

-- 2. Check current RLS status
SELECT
    schemaname,
    tablename,
    rowsecurity AS rls_enabled
FROM pg_tables
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename;

-- 3. Check current RLS policies
SELECT
    schemaname,
    tablename,
    policyname,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;

-- 4. Check current foreign key constraints
SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid::regclass IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
    AND contype = 'f'
ORDER BY conrelid::regclass;

-- 5. Sample data check
SELECT 'users' AS table_name, COUNT(*) AS row_count, id::text AS sample_id FROM users LIMIT 1;
SELECT 'word_progress' AS table_name, COUNT(*) AS row_count, user_id::text AS sample_user_id FROM word_progress LIMIT 1;
SELECT 'user_stats' AS table_name, COUNT(*) AS row_count, user_id::text AS sample_user_id FROM user_stats LIMIT 1;
SELECT 'app_settings' AS table_name, COUNT(*) AS row_count, user_id::text AS sample_user_id FROM app_settings LIMIT 1;
SELECT 'licenses' AS table_name, COUNT(*) AS row_count, user_id::text AS sample_user_id FROM licenses LIMIT 1;
