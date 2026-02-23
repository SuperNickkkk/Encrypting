-- ====================================================================
-- 检查激活码的实际格式
-- ====================================================================

-- 查看所有激活码及其详细信息
SELECT
  code,
  LENGTH(code) AS length,
  code ~ '^DADLEARN-[A-Z0-9]{8}$' AS matches_pattern,
  SUBSTRING(code FROM 10 FOR 8) AS suffix,
  created_at
FROM licenses
ORDER BY created_at DESC
LIMIT 10;

-- 检查 DADLEARN-TEST001 的具体情况
SELECT
  code,
  LENGTH(code) AS length,
  code ~ '^DADLEARN-[A-Z0-9]{8}$' AS matches_old_pattern,
  created_at
FROM licenses
WHERE code = 'DADLEARN-TEST001';

-- 生成符合正则表达式的激活码（纯数字字母混合）
INSERT INTO licenses (code, is_active, created_at, metadata)
VALUES
  ('DADLEARN-A1B2C3D4', true, NOW(), '{"type": "test", "note": "标准格式"}'::jsonb),
  ('DADLEARN-E5F6G7H8', true, NOW(), '{"type": "test", "note": "标准格式"}'::jsonb),
  ('DADLEARN-12345678', true, NOW(), '{"type": "test", "note": "纯数字"}'::jsonb),
  ('DADLEARN-ABCDEF12', true, NOW(), '{"type": "test", "note": "字母数字"}'::jsonb),
  ('DADLEARN-9Z8Y7X6W', true, NOW(), '{"type": "test", "note": "字母数字"}'::jsonb)
ON CONFLICT (code) DO NOTHING;

-- 查看所有符合格式的激活码
SELECT
  code,
  CASE
    WHEN user_id IS NULL THEN '✅ 未使用'
    ELSE '❌ 已使用'
  END AS 状态
FROM licenses
WHERE code ~ '^DADLEARN-[A-Z0-9]{8}$'
ORDER BY created_at DESC;
