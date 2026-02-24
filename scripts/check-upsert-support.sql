-- ====================================================================
-- 检查 UPSERT 支持情况
-- ====================================================================
-- 目的：确认唯一约束和 RLS 策略配置是否支持 UPSERT
-- 执行时间：2026-02-24
-- ====================================================================

-- ====================================================================
-- 检查 1: 唯一约束详情
-- ====================================================================
-- UPSERT 依赖 ON CONFLICT 子句，需要知道唯一约束的列

SELECT
    'UNIQUE_CONSTRAINTS' AS check_type,
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    pg_get_constraintdef(oid) AS constraint_definition,
    -- 提取约束涉及的列
    ARRAY_AGG(a.attname ORDER BY x.n) AS columns
FROM pg_constraint c
JOIN pg_attribute a
  ON a.attrelid = c.conrelid
  AND a.attnum = ANY(c.conkey)
CROSS JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS x(attnum, n)
WHERE c.conrelid::regclass = 'word_progress'::regclass
  AND c.contype = 'u'
GROUP BY c.oid, c.conname, c.conrelid;

-- 预期结果：应该有一个约束 (user_id, word_id)

-- ====================================================================
-- 检查 2: RLS 策略的 WITH CHECK 子句
-- ====================================================================

SELECT
    'RLS_WITH_CHECK' AS check_type,
    policyname,
    cmd,
    -- 显示完整的 WITH CHECK 表达式
    with_check,
    -- 检查是否包含 user_id 条件
    CASE
        WHEN with_check IS NULL THEN '✗ 缺少 WITH CHECK'
        WHEN with_check ~* 'user_id' THEN '✓ 包含 user_id 检查'
        ELSE '⚠ WITH CHECK 不包含 user_id'
    END AS check_status
FROM pg_policies
WHERE tablename = 'word_progress'
  AND cmd IN ('INSERT', 'UPDATE', 'ALL');

-- ====================================================================
-- 检查 3: 测试 UPSERT（手动验证）
-- ====================================================================

-- 注意：这个测试需要有效的用户 ID
-- 取消注释后手动替换 user_id 进行测试

-- 首先检查测试记录是否存在
SELECT
    'TEST_RECORD_EXISTS' AS check_type,
    user_id,
    word_id,
    attempts
FROM word_progress
WHERE user_id = 'user_1771854991596_w420wz'
  AND word_id = 'animals_1';

-- 如果上面的查询返回记录，说明记录存在
-- 然后执行 UPSERT 测试：

-- INSERT INTO word_progress (user_id, word_id, attempts)
-- VALUES ('user_1771854991596_w420wz', 'animals_1', 999)
-- ON CONFLICT (user_id, word_id)
-- DO UPDATE SET attempts = word_progress.attempts + 1;

-- 如果成功，attempts 应该变成 4 (3 + 1)

-- ====================================================================
-- 检查 4: 确认 RLS 是否启用
-- ====================================================================

SELECT
    'RLS_STATUS' AS check_type,
    tablename,
    rowsecurity AS rls_enabled,
    CASE
        WHEN rowsecurity THEN '✓ RLS 已启用'
        ELSE '✗ RLS 未启用'
    END AS status
FROM pg_tables
WHERE tablename = 'word_progress';

-- ====================================================================
-- 诊断总结
-- ====================================================================

SELECT
    '================================================================' AS summary_line
UNION ALL
SELECT 'UPSERT 支持诊断完成'
UNION ALL
SELECT '================================================================'
UNION ALL
SELECT ''
UNION ALL
SELECT '关键检查项：'
UNION ALL
SELECT '1. 唯一约束必须包含 (user_id, word_id)'
UNION ALL
SELECT '2. RLS 策略必须包含 WITH CHECK 子句'
UNION ALL
SELECT '3. WITH CHECK 必须检查 user_id'
UNION ALL
SELECT ''
UNION ALL
SELECT '如果以上检查都通过，问题可能是：'
UNION ALL
SELECT '- Supabase 客户端缓存问题'
UNION ALL
SELECT '- 前端代码使用 INSERT 而不是 upsert'
UNION ALL
SELECT '- 并发请求导致的竞态条件'
UNION ALL
SELECT '================================================================';
