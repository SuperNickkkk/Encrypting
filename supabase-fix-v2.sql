-- Supabase 数据库修复脚本 v2
-- 处理 RLS 策略依赖问题

-- ====================================================================
-- 1. word_progress 表
-- ====================================================================

-- 删除现有策略
DROP POLICY IF EXISTS "用户可以查看自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以插入自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以更新自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以删除自己的单词进度" ON word_progress;

-- 修改列类型
ALTER TABLE word_progress
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的单词进度"
ON word_progress FOR SELECT
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入自己的单词进度"
ON word_progress FOR INSERT
WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新自己的单词进度"
ON word_progress FOR UPDATE
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以删除自己的单词进度"
ON word_progress FOR DELETE
USING (auth.uid()::TEXT = user_id);

-- ====================================================================
-- 2. user_stats 表
-- ====================================================================

-- 删除现有策略
DROP POLICY IF EXISTS "用户可以查看自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以插入自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以更新自己的统计" ON user_stats;

-- 修改列类型
ALTER TABLE user_stats
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的统计"
ON user_stats FOR SELECT
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入自己的统计"
ON user_stats FOR INSERT
WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新自己的统计"
ON user_stats FOR UPDATE
USING (auth.uid()::TEXT = user_id);

-- ====================================================================
-- 3. app_settings 表
-- ====================================================================

-- 删除现有策略
DROP POLICY IF EXISTS "用户可以查看自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以插入自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以更新自己的设置" ON app_settings;

-- 修改列类型
ALTER TABLE app_settings
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的设置"
ON app_settings FOR SELECT
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入自己的设置"
ON app_settings FOR INSERT
WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新自己的设置"
ON app_settings FOR UPDATE
USING (auth.uid()::TEXT = user_id);

-- ====================================================================
-- 4. licenses 表
-- ====================================================================

-- 删除现有策略（如果存在）
DROP POLICY IF EXISTS "用户可以查看自己的激活码" ON licenses;
DROP POLICY IF EXISTS "用户可以插入激活码" ON licenses;
DROP POLICY IF EXISTS "用户可以更新激活码" ON licenses;

-- 修改列类型
ALTER TABLE licenses
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的激活码"
ON licenses FOR SELECT
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入激活码"
ON licenses FOR INSERT
WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新激活码"
ON licenses FOR UPDATE
USING (auth.uid()::TEXT = user_id);

-- ====================================================================
-- 5. users 表
-- ====================================================================

-- 删除现有策略（如果存在）
DROP POLICY IF EXISTS "用户可以查看自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以插入自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以更新自己的信息" ON users;
DROP POLICY IF EXISTS "所有人可以查看用户信息" ON users;

-- 修改列类型
ALTER TABLE users
ALTER COLUMN id TYPE TEXT USING id::TEXT;

-- 如果有 local_user_id 字段也需要修改
-- ALTER TABLE users
-- ALTER COLUMN local_user_id TYPE TEXT USING local_user_id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的信息"
ON users FOR SELECT
USING (auth.uid()::TEXT = id);

CREATE POLICY "用户可以插入自己的信息"
ON users FOR INSERT
WITH CHECK (auth.uid()::TEXT = id);

CREATE POLICY "用户可以更新自己的信息"
ON users FOR UPDATE
USING (auth.uid()::TEXT = id);

CREATE POLICY "所有人可以查看用户信息"
ON users FOR SELECT
USING (true);

-- ====================================================================
-- 验证修改
-- ====================================================================

SELECT
    table_name,
    column_name,
    data_type,
    character_maximum_length
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id', 'local_user_id')
ORDER BY table_name, column_name;

-- 检查策略是否已重新创建
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;
