-- ====================================================================
-- 查看激活码列表（用于复制粘贴测试）
-- ====================================================================

-- 获取所有未使用的激活码（可直接用于测试）
SELECT
  code AS "激活码（可直接复制）",
  CASE
    WHEN user_id IS NULL THEN '✅ 未使用'
    ELSE '❌ 已被 ' || left(user_id, 20) || ' 使用'
  END AS "状态",
  created_at AS "创建时间"
FROM licenses
WHERE is_active = true
  AND code LIKE 'DADLEARN-%'
ORDER BY created_at DESC
LIMIT 50;

-- 只获取未使用的激活码（纯文本格式）
SELECT
  code
FROM licenses
WHERE is_active = true
  AND user_id IS NULL
  AND code LIKE 'DADLEARN-%'
ORDER BY created_at DESC
LIMIT 20;
