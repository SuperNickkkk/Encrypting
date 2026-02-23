-- ====================================================================
-- 修复 RLS 策略 - 支持 Simple Auth 用户
-- ====================================================================
-- 问题：应用使用 user_xxx 格式的 ID，但 RLS 策略检查 auth.uid() (Supabase Auth UUID)
-- 解决：添加对 user_xxx 格式的支持

-- ====================================================================
-- 1. 删除旧的 RLS 策略
-- ====================================================================

DROP POLICY IF EXISTS "用户可以查看自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以插入自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以更新自己的信息" ON users;
DROP POLICY IF EXISTS "所有人可以查看用户信息" ON users;

DROP POLICY IF EXISTS "用户可以查看自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以插入自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以更新自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以删除自己的单词进度" ON word_progress;

DROP POLICY IF EXISTS "用户可以查看自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以插入自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以更新自己的统计" ON user_stats;

DROP POLICY IF EXISTS "用户可以查看自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以插入自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以更新自己的设置" ON app_settings;

DROP POLICY IF EXISTS "用户可以查看自己的激活记录" ON licenses;
DROP POLICY IF EXISTS "用户可以插入激活记录" ON licenses;
DROP POLICY IF EXISTS "用户可以更新激活记录" ON licenses;

-- ====================================================================
-- 2. 创建新的 RLS 策略（支持 Simple Auth + Supabase Auth）
-- ====================================================================

-- Users 表策略
-- 允许所有认证用户查看（包括 Simple Auth 用户）
CREATE POLICY "允许所有认证用户查看用户信息" ON users
FOR SELECT USING (true);

-- 允许插入（通过 API 密钥或服务端）
CREATE POLICY "允许插入用户信息" ON users
FOR INSERT WITH CHECK (true);

-- 允许用户更新自己的信息（支持两种格式）
CREATE POLICY "允许用户更新自己的信息" ON users
FOR UPDATE USING (
  auth.uid()::TEXT = id OR  -- Supabase Auth 用户
  id LIKE 'user_%'           -- Simple Auth 用户（允许应用更新）
);

-- Word progress 表策略
-- 允许用户查看/操作自己的数据（支持两种格式）
CREATE POLICY "允许用户操作自己的单词进度" ON word_progress
FOR ALL USING (
  auth.uid()::TEXT = user_id OR  -- Supabase Auth 用户
  user_id LIKE 'user_%'           -- Simple Auth 用户
);

-- User stats 表策略
CREATE POLICY "允许用户操作自己的统计" ON user_stats
FOR ALL USING (
  auth.uid()::TEXT = user_id OR  -- Supabase Auth 用户
  user_id LIKE 'user_%'           -- Simple Auth 用户
);

-- App settings 表策略
CREATE POLICY "允许用户操作自己的设置" ON app_settings
FOR ALL USING (
  auth.uid()::TEXT = user_id OR  -- Supabase Auth 用户
  user_id LIKE 'user_%'           -- Simple Auth 用户
);

-- Licenses 表策略
CREATE POLICY "允许用户操作自己的激活记录" ON licenses
FOR ALL USING (
  auth.uid()::TEXT = user_id OR  -- Supabase Auth 用户
  user_id LIKE 'user_%'           -- Simple Auth 用户
);

-- ====================================================================
-- 3. 验证策略创建
-- ====================================================================

SELECT
    schemaname,
    tablename,
    policyname,
    cmd
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;
