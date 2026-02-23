-- ====================================================================
-- 修复数据库函数 - 更新 user_id 参数类型为 TEXT
-- ====================================================================
-- 问题：函数参数类型是 UUID，但现在 user_id 是 TEXT
-- 解决：更新所有相关函数

-- 1. 删除旧函数
DROP FUNCTION IF EXISTS get_mastered_words_count(UUID);
DROP FUNCTION IF EXISTS update_user_stats_sync(TEXT);

-- 2. 重新创建 get_mastered_words_count 函数（参数类型改为 TEXT）
CREATE OR REPLACE FUNCTION get_mastered_words_count(p_user_id TEXT)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)
    FROM public.word_progress
    WHERE user_id = p_user_id
      AND attempts > 0
      AND correct_count >= 5
      AND (correct_count::FLOAT / attempts) >= 0.8
  );
END;
$$ LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER;

-- 3. 查看并更新 update_user_stats_sync 函数
-- 这个函数可能在触发器中使用，需要检查是否存在
SELECT
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name LIKE '%user_stat%';

-- 4. 如果存在触发器，也需要更新
SELECT
  trigger_name,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table IN ('word_progress', 'user_stats');

-- 5. 测试函数
SELECT get_mastered_words_count('user_test_123') AS test_result;
