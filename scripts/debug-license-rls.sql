-- ====================================================================
-- 诊断 licenses 表的 RLS 策略问题
-- ====================================================================

-- 1. 查看当前 RLS 策略
SELECT
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'licenses';

-- 2. 测试查询（使用 anon 角色）
SET ROLE anon;
SELECT id, code, user_id, is_active
FROM licenses
WHERE code = 'DADLEARN-A1B2C3D4'
LIMIT 1;
RESET ROLE;

-- 3. 测试查询（使用 authenticated 角色）
SET ROLE authenticated;
SELECT id, code, user_id, is_active
FROM licenses
WHERE code = 'DADLEARN-A1B2C3D4'
LIMIT 1;
RESET ROLE;

-- 4. 查看所有可用的激活码
SELECT code, user_id, is_active
FROM licenses
WHERE is_active = true
ORDER BY created_at DESC
LIMIT 10;
