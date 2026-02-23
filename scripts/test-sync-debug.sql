-- ====================================================================
-- Supabase 同步调试 - 测试应用格式 ID 的 CRUD 操作
-- ====================================================================

-- 1. 检查 RLS 策略是否正确应用
SELECT
    tablename,
    policyname,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;

-- 2. 测试插入应用格式的数据
INSERT INTO users (id, username, created_at)
VALUES ('user_test_debug_001', 'debug_user', NOW())
ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username
RETURNING id, username, created_at;

-- 3. 测试 word_progress 插入
INSERT INTO word_progress (user_id, word_id, attempts, correct_count)
VALUES ('user_test_debug_001', 'test_word', 1, 1)
ON CONFLICT (user_id, word_id) DO UPDATE SET attempts = word_progress.attempts + 1
RETURNING user_id, word_id, attempts;

-- 4. 查询应用格式的数据
SELECT
    user_id,
    word_id,
    attempts,
    created_at
FROM word_progress
WHERE user_id = 'user_test_debug_001'
ORDER BY created_at DESC
LIMIT 5;

-- 5. 检查是否有任何 RLS 阻止
-- 这个查询会显示当前用户的权限
SELECT
    sess_user,
    current_user,
    session_user,
    current_database(),
    current_schema();

-- 6. 清理测试数据
-- DELETE FROM word_progress WHERE user_id = 'user_test_debug_001';
-- DELETE FROM users WHERE id = 'user_test_debug_001';
