-- ====================================================================
-- 修复 licenses 表的 RLS 策略
-- ====================================================================
-- 问题：前端 API 无法查询激活码（RLS 阻止）
-- 解决：添加允许查询的策略

-- 1. 删除现有策略
DROP POLICY IF EXISTS "允许用户操作自己的激活记录" ON licenses;

-- 2. 创建新策略
-- 允许所有认证用户查询激活码（用于验证）
CREATE POLICY "允许查询激活码" ON licenses
FOR SELECT USING (true);

-- 允许用户更新自己的激活记录
CREATE POLICY "允许用户激活激活码" ON licenses
FOR UPDATE USING (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%' OR
  user_id IS NULL  -- 允许激活未使用的码
)
WITH CHECK (
  auth.uid()::TEXT = user_id OR
  user_id LIKE 'user_%'
);

-- 3. 验证策略
SELECT
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'licenses';
