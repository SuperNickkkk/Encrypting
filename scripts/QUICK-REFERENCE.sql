-- ====================================================================
-- QUICK REFERENCE - Common Queries for This Fix
-- ====================================================================

-- Quick check: Are columns TEXT or UUID?
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name;

-- Quick check: Do foreign keys exist?
SELECT conname, conrelid::regclass, confrelid::regclass
FROM pg_constraint
WHERE conrelid::regclass IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
    AND contype = 'f';

-- Quick check: Sample user IDs
SELECT id, created_at FROM users ORDER BY created_at DESC LIMIT 5;

-- Quick check: Sample progress data
SELECT user_id, word_id, attempts, created_at
FROM word_progress
ORDER BY created_at DESC
LIMIT 5;

-- Quick check: Any sync errors? (look for user_% format IDs)
SELECT COUNT(*) as app_user_count
FROM word_progress
WHERE user_id LIKE 'user_%';

-- Quick check: RLS enabled?
SELECT tablename, rowsecurity
FROM pg_tables
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users');
