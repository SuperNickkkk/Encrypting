-- ====================================================================
-- 生成测试卡密（激活码）
-- ====================================================================
-- 格式: DADLEARN-XXXXXXXX
-- 说明: 执行此脚本会在数据库中生成指定数量的激活码

-- ====================================================================
-- 方法 1: 使用 Postgres 生成随机激活码（推荐）
-- ====================================================================

-- 生成 10 个测试激活码
INSERT INTO licenses (code, is_active, created_at, metadata)
SELECT
  'DADLEARN-' || upper(substring(encode(gen_random_bytes(4), 'hex'), 1, 8)) AS code,
  true AS is_active,
  NOW() AS created_at,
  '{"batch": "test-batch-1", "type": "test"}'::jsonb AS metadata
FROM generate_series(1, 10);

-- 查看生成的激活码
SELECT
  id,
  code,
  is_active,
  user_id,
  created_at
FROM licenses
WHERE is_active = true
  AND code LIKE 'DADLEARN-%'
ORDER BY created_at DESC
LIMIT 20;

-- ====================================================================
-- 方法 2: 手动指定激活码（用于测试）
-- ====================================================================

-- 手动插入一些容易记忆的测试激活码
INSERT INTO licenses (code, is_active, created_at, metadata)
VALUES
  ('DADLEARN-TEST001', true, NOW(), '{"type": "test", "note": "测试码1"}'::jsonb),
  ('DADLEARN-TEST002', true, NOW(), '{"type": "test", "note": "测试码2"}'::jsonb),
  ('DADLEARN-TEST003', true, NOW(), '{"type": "test", "note": "测试码3"}'::jsonb),
  ('DADLEARN-00000001', true, NOW(), '{"type": "test", "note": "测试码4"}'::jsonb),
  ('DADLEARN-00000002', true, NOW(), '{"type": "test", "note": "测试码5"}'::jsonb)
ON CONFLICT (code) DO NOTHING;

-- ====================================================================
-- 查看所有激活码状态
-- ====================================================================

-- 查看所有激活码及其使用状态
SELECT
  id,
  code,
  is_active,
  CASE
    WHEN user_id IS NULL THEN '未使用'
    ELSE '已使用'
  END AS status,
  user_id,
  used_at,
  created_at
FROM licenses
ORDER BY created_at DESC;

-- ====================================================================
-- 清理测试数据（可选）
-- ====================================================================

-- 删除所有未使用的测试激活码
-- DELETE FROM licenses
-- WHERE code LIKE 'DADLEARN-%'
--   AND user_id IS NULL;

-- ====================================================================
-- 重置特定激活码（使其可重新使用）
-- ====================================================================

-- 重置某个激活码（清除用户关联）
-- UPDATE licenses
-- SET
--   user_id = NULL,
--   used_at = NULL
-- WHERE code = 'DADLEARN-TEST001';

-- ====================================================================
-- 统计信息
-- ====================================================================

SELECT
  COUNT(*) AS total_licenses,
  COUNT(*) FILTER (WHERE is_active = true) AS active_licenses,
  COUNT(*) FILTER (WHERE user_id IS NULL) AS unused_licenses,
  COUNT(*) FILTER (WHERE user_id IS NOT NULL) AS used_licenses
FROM licenses;
