-- ====================================================================
-- 紧急修复：验证并重新应用 RLS 策略
-- ====================================================================
-- 问题：前端仍然报 409 错误，说明 RLS 修复未生效
-- 原因：可能是策略删除失败，或者新策略未正确创建
--
-- 执行时间：2026-02-23 (紧急)
-- ====================================================================

-- ====================================================================
-- 步骤 1: 查看当前策略状态（诊断）
-- ====================================================================

SELECT
    'CURRENT_POLICIES' AS step,
    tablename,
    policyname,
    cmd,
    CASE
        WHEN with_check IS NOT NULL THEN '✓ HAS WITH CHECK'
        ELSE '✗ MISSING WITH CHECK (会导致 UPSERT 失败)'
    END AS status,
    qual AS using_clause,
    with_check
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
ORDER BY tablename, policyname;

-- ====================================================================
-- 步骤 2: 强制删除所有策略（使用 DO 块）
-- ====================================================================

DO $$
DECLARE
    policy_record RECORD;
BEGIN
    -- 删除 word_progress 的所有策略
    FOR policy_record IN
        SELECT policyname FROM pg_policies WHERE tablename = 'word_progress'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON word_progress', policy_record.policyname);
        RAISE NOTICE '已删除策略: word_progress.%', policy_record.policyname;
    END LOOP;

    -- 删除 user_stats 的所有策略
    FOR policy_record IN
        SELECT policyname FROM pg_policies WHERE tablename = 'user_stats'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON user_stats', policy_record.policyname);
        RAISE NOTICE '已删除策略: user_stats.%', policy_record.policyname;
    END LOOP;

    -- 删除 app_settings 的所有策略
    FOR policy_record IN
        SELECT policyname FROM pg_policies WHERE tablename = 'app_settings'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON app_settings', policy_record.policyname);
        RAISE NOTICE '已删除策略: app_settings.%', policy_record.policyname;
    END LOOP;

    -- 删除 licenses 的所有策略
    FOR policy_record IN
        SELECT policyname FROM pg_policies WHERE tablename = 'licenses'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON licenses', policy_record.policyname);
        RAISE NOTICE '已删除策略: licenses.%', policy_record.policyname;
    END LOOP;
END $$;

-- ====================================================================
-- 步骤 3: 创建新策略（包含 WITH CHECK）
-- ====================================================================

-- word_progress 表
CREATE POLICY "word_progress_upsert_policy"
ON word_progress FOR ALL
USING (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
)
WITH CHECK (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
);

-- user_stats 表
CREATE POLICY "user_stats_upsert_policy"
ON user_stats FOR ALL
USING (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
)
WITH CHECK (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
);

-- app_settings 表
CREATE POLICY "app_settings_upsert_policy"
ON app_settings FOR ALL
USING (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
)
WITH CHECK (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
);

-- licenses 表（特殊处理）
CREATE POLICY "licenses_public_select"
ON licenses FOR SELECT
USING (true);

CREATE POLICY "licenses_upsert_policy"
ON licenses FOR ALL
USING (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
)
WITH CHECK (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
);

-- ====================================================================
-- 步骤 4: 验证修复结果
-- ====================================================================

SELECT
    'VERIFICATION' AS step,
    tablename,
    policyname,
    CASE
        WHEN with_check IS NOT NULL THEN '✓ FIX SUCCESS'
        ELSE '✗ FIX FAILED'
    END AS status
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
ORDER BY tablename;

-- ====================================================================
-- 步骤 5: 测试 UPSERT（可选，用于验证）
-- ====================================================================

-- 注意：这个测试需要有效的用户 ID，取消注释后手动替换 user_id
-- INSERT INTO word_progress (user_id, word_id, attempts)
-- VALUES ('user_test_123', 'test_word', 1)
-- ON CONFLICT (user_id, word_id) DO UPDATE
-- SET attempts = word_progress.attempts + 1;

-- ====================================================================
-- 完成提示
-- ====================================================================

SELECT
    '================================================================' AS message
UNION ALL
SELECT '✅ RLS 策略紧急修复完成！'
UNION ALL
SELECT '================================================================'
UNION ALL
SELECT ''
UNION ALL
SELECT '关键修复：'
UNION ALL
SELECT '1. 使用 DO 块强制删除所有旧策略'
UNION ALL
SELECT '2. 创建新策略（同时包含 USING 和 WITH CHECK）'
UNION ALL
SELECT '3. 使用简化的策略名称便于管理'
UNION ALL
SELECT ''
UNION ALL
SELECT '验证结果：'
UNION ALL
SELECT '- 如果显示 "✓ FIX SUCCESS"，修复成功'
UNION ALL
SELECT '- 如果显示 "✗ FIX FAILED"，请联系技术支持'
UNION ALL
SELECT ''
UNION ALL
SELECT '下一步：'
UNION ALL
SELECT '1. 刷新前端应用（Cmd+Shift+R）'
UNION ALL
SELECT '2. 练习一个单词，检查控制台'
UNION ALL
SELECT '3. 应该看到 "✅ 同步单词进度成功"'
UNION ALL
SELECT '================================================================';
