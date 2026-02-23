-- ====================================================================
-- 直接生成激活码（在 Supabase SQL Editor 中执行）
-- ====================================================================
-- 这个脚本可以直接在 Supabase SQL Editor 中执行
-- 不受 RLS 策略限制

-- ====================================================================
-- 方法 1: 使用 Postgres 函数生成（推荐）
-- ====================================================================

-- 创建生成激活码的函数
CREATE OR REPLACE FUNCTION generate_license_codes(count INTEGER DEFAULT 10)
RETURNS TABLE(code TEXT) AS $$
BEGIN
  RETURN QUERY
  SELECT 'DADLEARN-' || upper(substring(encode(gen_random_bytes(4), 'hex'), 1, 8))
  FROM generate_series(1, count);
END;
$$ LANGUAGE plpgsql;

-- 生成 10 个激活码并插入数据库
INSERT INTO licenses (code, is_active, created_at, metadata)
SELECT
  code,
  true,
  NOW(),
  jsonb_build_object(
    'batch', 'batch-' || extract(epoch from now()),
    'type', 'generated',
    'generated_at', NOW()
  )
FROM generate_license_codes(10);

-- ====================================================================
-- 方法 2: 手动插入测试激活码
-- ====================================================================

INSERT INTO licenses (code, is_active, created_at, metadata)
VALUES
  ('DADLEARN-TEST001', true, NOW(), '{"type": "test", "note": "测试码1"}'::jsonb),
  ('DADLEARN-TEST002', true, NOW(), '{"type": "test", "note": "测试码2"}'::jsonb),
  ('DADLEARN-TEST003', true, NOW(), '{"type": "test", "note": "测试码3"}'::jsonb),
  ('DADLEARN-TEST004', true, NOW(), '{"type": "test", "note": "测试码4"}'::jsonb),
  ('DADLEARN-TEST005', true, NOW(), '{"type": "test", "note": "测试码5"}'::jsonb),
  ('DADLEARN-TEST006', true, NOW(), '{"type": "test", "note": "测试码6"}'::jsonb),
  ('DADLEARN-TEST007', true, NOW(), '{"type": "test", "note": "测试码7"}'::jsonb),
  ('DADLEARN-TEST008', true, NOW(), '{"type": "test", "note": "测试码8"}'::jsonb),
  ('DADLEARN-TEST009', true, NOW(), '{"type": "test", "note": "测试码9"}'::jsonb),
  ('DADLEARN-TEST010', true, NOW(), '{"type": "test", "note": "测试码10"}'::jsonb)
ON CONFLICT (code) DO NOTHING;

-- ====================================================================
-- 查看生成的激活码（未使用的）
-- ====================================================================

SELECT
  code AS "激活码（可直接复制）",
  CASE
    WHEN user_id IS NULL THEN '✅ 未使用'
    ELSE '❌ 已被 ' || LEFT(user_id, 15) || ' 使用'
  END AS "状态",
  created_at AS "创建时间"
FROM licenses
WHERE is_active = true
ORDER BY created_at DESC
LIMIT 20;

-- ====================================================================
-- 统计信息
-- ====================================================================

SELECT
  '激活码统计' AS "信息",
  COUNT(*) AS "总数",
  COUNT(*) FILTER (WHERE user_id IS NULL) AS "未使用",
  COUNT(*) FILTER (WHERE user_id IS NOT NULL) AS "已使用"
FROM licenses
WHERE is_active = true;
