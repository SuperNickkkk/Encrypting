-- ====================================================================
-- 诊断 UPSERT 问题脚本
-- ====================================================================
-- 用途：在执行修复前，诊断当前数据库状态
-- 执行时间：2026-02-23
-- ====================================================================

-- ====================================================================
-- 诊断 1: 检查当前 RLS 策略配置
-- ====================================================================
-- 关键检查：策略是否同时包含 USING 和 WITH CHECK 子句
-- UPSERT 需要两个子句才能正常工作

SELECT
    'DIAGNOSIS_1_RLS_POLICIES' AS diagnosis_type,
    tablename,
    policyname,
    cmd AS operation,
    CASE
        WHEN qual IS NOT NULL AND with_check IS NOT NULL THEN '✓ COMPLETE (有 USING 和 WITH CHECK)'
        WHEN qual IS NOT NULL AND with_check IS NULL THEN '⚠ INCOMPLETE (缺少 WITH CHECK - UPSERT 会失败)'
        WHEN qual IS NULL AND with_check IS NOT NULL THEN '⚠ INCOMPLETE (缺少 USING)'
        ELSE '✗ EMPTY (空策略)'
    END AS policy_status,
    qual AS using_clause,
    with_check AS with_check_clause
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;

-- ====================================================================
-- 诊断 2: 检查唯一约束
-- ====================================================================
-- UPSERT 依赖 ON CONFLICT 子句，需要知道有哪些唯一约束

SELECT
    'DIAGNOSIS_2_UNIQUE_CONSTRAINTS' AS diagnosis_type,
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    ARRAY_AGG(a.attname ORDER BY x.n) AS columns,
    pg_get_constraintdef(c.oid) AS constraint_definition
FROM pg_constraint c
JOIN pg_attribute a
  ON a.attrelid = c.conrelid
  AND a.attnum = ANY(c.conkey)
CROSS JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS x(attnum, n)
WHERE c.conrelid::regclass IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
  AND c.contype = 'u'
GROUP BY c.oid, c.conname, c.conrelid
ORDER BY c.conrelid::regclass;

-- ====================================================================
-- 诊断 3: 检查列类型
-- ====================================================================
-- 确认 user_id 列已转换为 TEXT 类型

SELECT
    'DIAGNOSIS_3_COLUMN_TYPES' AS diagnosis_type,
    table_name,
    column_name,
    data_type,
    CASE
        WHEN data_type = 'text' THEN '✓ CORRECT (TEXT 类型)'
        WHEN data_type = 'uuid' THEN '✗ WRONG (UUID 类型 - 会阻止 Simple Auth)'
        ELSE '⚠ UNEXPECTED'
    END AS type_status
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
  AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;

-- ====================================================================
-- 诊断 4: 检查 RLS 是否启用
-- ====================================================================
-- RLS 必须启用才能保护数据

SELECT
    'DIAGNOSIS_4_RLS_STATUS' AS diagnosis_type,
    tablename,
    rowsecurity AS rls_enabled,
    CASE
        WHEN rowsecurity = true THEN '✓ ENABLED (已启用)'
        ELSE '✗ DISABLED (未启用 - 数据不安全)'
    END AS rls_status
FROM pg_tables
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename;

-- ====================================================================
-- 诊断 5: 检查外键约束
-- ====================================================================
-- 外键约束确保数据完整性

SELECT
    'DIAGNOSIS_5_FOREIGN_KEYS' AS diagnosis_type,
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS references_table,
    CASE
        WHEN confrelid::regclass = 'users'::regclass THEN '✓ CORRECT (引用 users 表)'
        ELSE '⚠ UNEXPECTED'
    END AS fk_status
FROM pg_constraint
WHERE conrelid::regclass IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
  AND contype = 'f'
ORDER BY conrelid::regclass;

-- ====================================================================
-- 诊断 6: 检查现有数据
-- ====================================================================
-- 查看是否有 Simple Auth 用户的数据

SELECT
    'DIAGNOSIS_6_DATA_SAMPLE' AS diagnosis_type,
    'word_progress' AS table_name,
    COUNT(*) AS total_records,
    COUNT(*) FILTER (WHERE user_id LIKE 'user_%') AS simple_auth_users,
    COUNT(*) FILTER (WHERE user_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') AS supabase_auth_users,
    COUNT(*) FILTER (WHERE user_id NOT LIKE 'user_%' AND user_id !~ '^[0-9a-f]{8}-') AS other_format
FROM word_progress

UNION ALL

SELECT
    'DIAGNOSIS_6_DATA_SAMPLE',
    'user_stats',
    COUNT(*),
    COUNT(*) FILTER (WHERE user_id LIKE 'user_%'),
    COUNT(*) FILTER (WHERE user_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
    COUNT(*) FILTER (WHERE user_id NOT LIKE 'user_%' AND user_id !~ '^[0-9a-f]{8}-')
FROM user_stats

UNION ALL

SELECT
    'DIAGNOSIS_6_DATA_SAMPLE',
    'users',
    COUNT(*),
    COUNT(*) FILTER (WHERE id LIKE 'user_%'),
    COUNT(*) FILTER (WHERE id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
    COUNT(*) FILTER (WHERE id NOT LIKE 'user_%' AND id !~ '^[0-9a-f]{8}-')
FROM users;

-- ====================================================================
-- 诊断 7: 检查重复记录
-- ====================================================================
-- 如果唯一约束存在，查看是否有违反约束的数据

SELECT
    'DIAGNOSIS_7_DUPLICATE_CHECK' AS diagnosis_type,
    'word_progress' AS table_name,
    user_id,
    word_id,
    COUNT(*) AS duplicate_count
FROM word_progress
GROUP BY user_id, word_id
HAVING COUNT(*) > 1
LIMIT 10;

-- ====================================================================
-- 诊断总结
-- ====================================================================

SELECT
    '================================================================' AS summary_line
UNION ALL
SELECT '诊断完成 - 请检查以上结果'
UNION ALL
SELECT '================================================================'
UNION ALL
SELECT ''
UNION ALL
SELECT '关键检查项：'
UNION ALL
SELECT '1. DIAGNOSIS_1: 检查策略是否包含 WITH CHECK 子句'
UNION ALL
SELECT '   - 如果显示 "缺少 WITH CHECK"，UPSERT 会失败'
UNION ALL
SELECT ''
UNION ALL
SELECT '2. DIAGNOSIS_2: 查看唯一约束配置'
UNION ALL
SELECT '   - word_progress 应该有 (user_id, word_id) 唯一约束'
UNION ALL
SELECT ''
UNION ALL
SELECT '3. DIAGNOSIS_3: 确认列类型为 TEXT'
UNION ALL
SELECT '   - UUID 类型会导致 Simple Auth 用户失败'
UNION ALL
SELECT ''
UNION ALL
SELECT '4. DIAGNOSIS_4: RLS 必须启用'
UNION ALL
SELECT ''
UNION ALL
SELECT '如果发现问题，请执行：scripts/fix-upsert-rls-policies.sql'
UNION ALL
SELECT '================================================================';
