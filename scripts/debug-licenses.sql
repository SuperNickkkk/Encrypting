-- ====================================================================
-- 调试激活码问题
-- ====================================================================

-- 1. 检查所有激活码
SELECT
  id,
  code,
  LENGTH(code) AS code_length,
  is_active,
  user_id,
  created_at
FROM licenses
ORDER BY created_at DESC
LIMIT 10;

-- 2. 测试特定激活码
SELECT
  '* 激活码详情:' AS info,
  id,
  code,
  is_active,
  user_id IS NULL AS is_available,
  created_at
FROM licenses
WHERE code = 'DADLEARN-TEST001';

-- 3. 检查是否有格式问题
SELECT
  code,
  CASE
    WHEN code ~ '^DADLEARN-[A-Z0-9]{8}$' THEN '✅ 格式正确'
    ELSE '❌ 格式错误'
  END AS format_check,
  LENGTH(code) AS length
FROM licenses
LIMIT 10;

-- 4. 尝试使用 API 的查询逻辑
SELECT
  id,
  code,
  user_id,
  is_active
FROM licenses
WHERE code = 'DADLEARN-TEST001'
  AND is_active = true;

-- 5. 检查表结构和 RLS
SELECT
  tablename,
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'licenses';
