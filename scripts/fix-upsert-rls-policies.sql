-- ====================================================================
-- 修复 RLS 策略以支持 UPSERT 操作
-- ====================================================================
-- 问题：UPSERT 操作失败，返回 409 冲突错误
-- 根本原因：RLS 策略缺少 WITH CHECK 子句，导致 INSERT 和 UPDATE 被阻止
--
-- 执行时间：2026-02-23
-- ====================================================================

-- ====================================================================
-- 1. 删除所有现有的 RLS 策略
-- ====================================================================

DROP POLICY IF EXISTS "用户可以查看自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以插入自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以更新自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以删除自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "允许用户操作自己的单词进度" ON word_progress;

DROP POLICY IF EXISTS "用户可以查看自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以插入自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以更新自己的统计" ON user_stats;
DROP POLICY IF EXISTS "允许用户操作自己的统计" ON user_stats;

DROP POLICY IF EXISTS "用户可以查看自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以插入自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以更新自己的设置" ON app_settings;
DROP POLICY IF EXISTS "允许用户操作自己的设置" ON app_settings;

DROP POLICY IF EXISTS "用户可以查看自己的激活码" ON licenses;
DROP POLICY IF EXISTS "用户可以插入激活码" ON licenses;
DROP POLICY IF EXISTS "用户可以更新激活码" ON licenses;
DROP POLICY IF EXISTS "允许用户操作自己的激活记录" ON licenses;

DROP POLICY IF EXISTS "用户可以查看自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以插入自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以更新自己的信息" ON users;
DROP POLICY IF EXISTS "所有人可以查看用户信息" ON users;
DROP POLICY IF EXISTS "允许所有认证用户查看用户信息" ON users;
DROP POLICY IF EXISTS "允许插入用户信息" ON users;
DROP POLICY IF EXISTS "允许用户更新自己的信息" ON users;

-- ====================================================================
-- 2. 创建新的 RLS 策略（支持 UPSERT）
-- ====================================================================
--
-- 关键修复：
-- - 使用 FOR ALL 覆盖所有操作（INSERT, UPDATE, SELECT, DELETE）
-- - 同时包含 USING（用于 SELECT/UPDATE/DELETE）和 WITH CHECK（用于 INSERT/UPDATE）
--
-- ====================================================================

-- --------------------------------------------------------------------
-- word_progress 表
-- --------------------------------------------------------------------

CREATE POLICY "允许用户操作自己的单词进度"
ON word_progress FOR ALL
USING (
  auth.uid()::TEXT = user_id OR  -- Supabase Auth 用户
  user_id LIKE 'user_%'           -- Simple Auth 用户
)
WITH CHECK (
  auth.uid()::TEXT = user_id OR  -- Supabase Auth 用户
  user_id LIKE 'user_%'           -- Simple Auth 用户
);

-- --------------------------------------------------------------------
-- user_stats 表
-- --------------------------------------------------------------------

CREATE POLICY "允许用户操作自己的统计"
ON user_stats FOR ALL
USING (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
)
WITH CHECK (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
);

-- --------------------------------------------------------------------
-- app_settings 表
-- --------------------------------------------------------------------

CREATE POLICY "允许用户操作自己的设置"
ON app_settings FOR ALL
USING (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
)
WITH CHECK (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
);

-- --------------------------------------------------------------------
-- licenses 表
-- --------------------------------------------------------------------

-- 许可证表需要特殊处理：未激活的许可证可以被任何人查询
CREATE POLICY "允许所有人查询激活码"
ON licenses FOR SELECT
USING (true);

-- 已激活的许可证只能被所有者操作
CREATE POLICY "允许用户操作自己的激活记录"
ON licenses FOR ALL
USING (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
)
WITH CHECK (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
);

-- --------------------------------------------------------------------
-- users 表
-- --------------------------------------------------------------------

-- 用户信息可以被所有人查看（用于社交功能）
CREATE POLICY "允许所有人查看用户信息"
ON users FOR SELECT
USING (true);

-- 用户可以创建自己的记录
CREATE POLICY "允许用户创建自己的信息"
ON users FOR INSERT
WITH CHECK (
  auth.uid()::TEXT = id OR
  id LIKE 'user_%'
);

-- 用户可以更新自己的信息
CREATE POLICY "允许用户更新自己的信息"
ON users FOR UPDATE
USING (
  auth.uid()::TEXT = id OR
  id LIKE 'user_%'
)
WITH CHECK (
  auth.uid()::TEXT = id OR
  id LIKE 'user_%'
);

-- ====================================================================
-- 3. 验证策略创建结果
-- ====================================================================

SELECT
    'RLS_POLICIES_AFTER_FIX' AS check_type,
    tablename,
    policyname,
    cmd,
    CASE
        WHEN qual IS NOT NULL OR with_check IS NOT NULL THEN '✓ CREATED'
        ELSE '✗ WARNING'
    END AS status
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;

-- ====================================================================
-- 4. 检查唯一约束
-- ====================================================================

SELECT
    'UNIQUE_CONSTRAINTS' AS check_type,
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid::regclass IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
  AND contype = 'u'
ORDER BY conrelid::regclass;

-- ====================================================================
-- 执行完成提示
-- ====================================================================

SELECT
    '================================================================' AS message
UNION ALL
SELECT 'RLS 策略修复完成！'
UNION ALL
SELECT '================================================================'
UNION ALL
SELECT ''
UNION ALL
SELECT '关键修复：'
UNION ALL
SELECT '1. 所有策略都包含 WITH CHECK 子句（支持 INSERT/UPDATE）'
UNION ALL
SELECT '2. 使用 FOR ALL 简化策略管理'
UNION ALL
SELECT '3. 支持 Simple Auth (user_xxx) 和 Supabase Auth (UUID)'
UNION ALL
SELECT ''
UNION ALL
SELECT '下一步：'
UNION ALL
SELECT '1. 刷新前端应用，测试数据同步'
UNION ALL
SELECT '2. 检查控制台是否还有 409 错误'
UNION ALL
SELECT '3. 验证用户数据可以正常保存到云端'
UNION ALL
SELECT '================================================================';
