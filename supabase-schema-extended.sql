-- ============================================================================
-- 数据存储优化 - 数据库架构扩展
-- ============================================================================
-- 创建时间: 2026-02-18
-- 说明: 扩展数据存储以支持长期分析、会话记录和错误模式分析
-- ============================================================================

-- ============================================================================
-- 1. 练习会话表 (practice_sessions)
-- ============================================================================
-- 用途：记录每次完整的练习会话，支持会话级别的分析

CREATE TABLE IF NOT EXISTS public.practice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  -- 会话基本信息
  start_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_time TIMESTAMPTZ,
  duration_seconds INTEGER, -- 会话总时长（秒）

  -- 会话统计
  words_practiced INTEGER DEFAULT 0, -- 练习的单词数
  words_correct INTEGER DEFAULT 0, -- 正确的单词数
  words_incorrect INTEGER DEFAULT 0, -- 错误的单词数
  total_attempts INTEGER DEFAULT 0, -- 总尝试次数

  -- 会话表现指标
  average_time FLOAT, -- 平均每个单词的时间（秒）
  accuracy_rate FLOAT, -- 准确率（0-1）
  consistency_score FLOAT, -- 一致性分数（0-1）

  -- 会话类型和上下文
  practice_mode TEXT, -- 'review' | 'category' | 'challenge'
  category_id TEXT, -- 如果是分类练习，记录分类ID

  -- 会话详细数据（JSON格式）
  session_summary JSONB, -- 会话摘要（包含每个单词的详细信息）

  -- 元数据
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- 索引
  CONSTRAINT valid_accuracy CHECK (accuracy_rate >= 0 AND accuracy_rate <= 1),
  CONSTRAINT valid_consistency CHECK (consistency_score >= 0 AND consistency_score <= 1)
);

-- 创建索引（提升查询性能）
CREATE INDEX IF NOT EXISTS idx_practice_sessions_user_id ON public.practice_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_practice_sessions_start_time ON public.practice_sessions(start_time);
CREATE INDEX IF NOT EXISTS idx_practice_sessions_practice_mode ON public.practice_sessions(practice_mode);
CREATE INDEX IF NOT EXISTS idx_practice_sessions_category_id ON public.practice_sessions(category_id);

-- 添加注释
COMMENT ON TABLE public.practice_sessions IS '练习会话记录表，存储每次完整的练习会话数据';
COMMENT ON COLUMN public.practice_sessions.session_summary IS '会话摘要，包含每个单词的详细表现数据';

-- ============================================================================
-- 2. 错误详情表 (typing_errors)
-- ============================================================================
-- 用途：记录每次打字错误的详细信息，支持错误模式分析

CREATE TABLE IF NOT EXISTS public.typing_errors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  word_id TEXT NOT NULL, -- 单词ID
  session_id UUID REFERENCES public.practice_sessions(id) ON DELETE CASCADE,

  -- 错误基本信息
  error_position INTEGER NOT NULL, -- 错误位置（字符索引）
  expected_char TEXT NOT NULL, -- 期望的字符
  actual_char TEXT NOT NULL, -- 实际输入的字符

  -- 错误上下文
  word_text TEXT NOT NULL, -- 完整单词
  user_input TEXT NOT NULL, -- 用户当时的输入

  -- 错误类型分类
  error_type TEXT, -- 'substitution' | 'omission' | 'insertion' | 'transposition'

  -- 时间信息
  error_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  time_since_start FLOAT, -- 从开始输入到发生错误的时间（秒）

  -- 元数据
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_typing_errors_user_id ON public.typing_errors(user_id);
CREATE INDEX IF NOT EXISTS idx_typing_errors_word_id ON public.typing_errors(word_id);
CREATE INDEX IF NOT EXISTS idx_typing_errors_session_id ON public.typing_errors(session_id);
CREATE INDEX IF NOT EXISTS idx_typing_errors_error_type ON public.typing_errors(error_type);
CREATE INDEX IF NOT EXISTS idx_typing_errors_timestamp ON public.typing_errors(error_timestamp);

-- 添加注释
COMMENT ON TABLE public.typing_errors IS '打字错误详情表，记录每次错误的具体信息用于错误模式分析';
COMMENT ON COLUMN public.typing_errors.error_type IS '错误类型：substitution(替换)、omission(遗漏)、insertion(插入)、transposition(换位)';

-- ============================================================================
-- 3. 扩展 word_progress 表 - 添加完整历史记录
-- ============================================================================
-- 用途：保留所有历史记录，而不仅仅是最近10次

-- 添加新字段（如果不存在）
ALTER TABLE public.word_progress
ADD COLUMN IF NOT EXISTS full_history JSONB;

-- 添加注释
COMMENT ON COLUMN public.word_progress.full_history IS '完整的练习历史记录，包含所有练习的详细数据';

-- ============================================================================
-- 4. 学习统计聚合表 (learning_stats_daily)
-- ============================================================================
-- 用途：按天聚合学习数据，支持长期趋势分析

CREATE TABLE IF NOT EXISTS public.learning_stats_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,

  -- 每日统计
  sessions_count INTEGER DEFAULT 0, -- 练习会话数
  words_practiced INTEGER DEFAULT 0, -- 练习单词数
  words_correct INTEGER DEFAULT 0, -- 正确单词数
  total_practice_time INTEGER DEFAULT 0, -- 总练习时间（秒）

  -- 每日平均指标
  avg_accuracy FLOAT, -- 平均准确率
  avg_consistency FLOAT, -- 平均一致性
  avg_response_time FLOAT, -- 平均响应时间

  -- 每日进步指标
  new_words_learned INTEGER DEFAULT 0, -- 新学会的单词数
  words_mastered INTEGER DEFAULT 0, -- 达到掌握标准的单词数

  -- 元数据
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- 唯一约束：每个用户每天只有一条记录
  UNIQUE(user_id, date)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_learning_stats_daily_user_id ON public.learning_stats_daily(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_stats_daily_date ON public.learning_stats_daily(date);

-- 添加注释
COMMENT ON TABLE public.learning_stats_daily IS '每日学习统计聚合表，用于长期趋势分析和数据可视化';

-- 创建更新时间触发器
CREATE TRIGGER update_learning_stats_daily_updated_at
  BEFORE UPDATE ON public.learning_stats_daily
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 5. Row Level Security (RLS) 策略
-- ============================================================================

-- 启用 RLS
ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.typing_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_stats_daily ENABLE ROW LEVEL SECURITY;

-- practice_sessions 表策略
CREATE POLICY "用户可以查看自己的练习会话"
  ON public.practice_sessions
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以插入自己的练习会话"
  ON public.practice_sessions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "用户可以更新自己的练习会话"
  ON public.practice_sessions
  FOR UPDATE
  USING (auth.uid() = user_id);

-- typing_errors 表策略
CREATE POLICY "用户可以查看自己的错误记录"
  ON public.typing_errors
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以插入自己的错误记录"
  ON public.typing_errors
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- learning_stats_daily 表策略
CREATE POLICY "用户可以查看自己的每日统计"
  ON public.learning_stats_daily
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以插入自己的每日统计"
  ON public.learning_stats_daily
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "用户可以更新自己的每日统计"
  ON public.learning_stats_daily
  FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 6. 辅助函数
-- ============================================================================

-- 计算错误类型
CREATE OR REPLACE FUNCTION classify_error_type(
  expected TEXT,
  actual TEXT,
  position INTEGER
) RETURNS TEXT AS $$
BEGIN
  IF actual = '' THEN
    RETURN 'omission'; -- 遗漏
  ELSIF expected = '' THEN
    RETURN 'insertion'; -- 插入
  ELSIF expected != actual THEN
    -- 检查是否是换位错误
    IF position > 0 AND
       LENGTH(expected) > position AND
       LENGTH(actual) > position AND
       SUBSTRING(expected, position, 1) = SUBSTRING(actual, position + 1, 1) AND
       SUBSTRING(expected, position + 1, 1) = SUBSTRING(actual, position, 1) THEN
      RETURN 'transposition'; -- 换位
    ELSE
      RETURN 'substitution'; -- 替换
    END IF;
  END IF;

  RETURN 'unknown';
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 更新每日统计
CREATE OR REPLACE FUNCTION update_daily_stats(
  p_user_id UUID,
  p_date DATE,
  p_words_practiced INTEGER,
  p_words_correct INTEGER,
  p_practice_time INTEGER,
  p_avg_accuracy FLOAT,
  p_avg_consistency FLOAT
) RETURNS VOID AS $$
BEGIN
  INSERT INTO public.learning_stats_daily (
    user_id,
    date,
    sessions_count,
    words_practiced,
    words_correct,
    total_practice_time,
    avg_accuracy,
    avg_consistency
  ) VALUES (
    p_user_id,
    p_date,
    1,
    p_words_practiced,
    p_words_correct,
    p_practice_time,
    p_avg_accuracy,
    p_avg_consistency
  )
  ON CONFLICT (user_id, date) DO UPDATE SET
    sessions_count = learning_stats_daily.sessions_count + 1,
    words_practiced = learning_stats_daily.words_practiced + p_words_practiced,
    words_correct = learning_stats_daily.words_correct + p_words_correct,
    total_practice_time = learning_stats_daily.total_practice_time + p_practice_time,
    avg_accuracy = (learning_stats_daily.avg_accuracy * learning_stats_daily.sessions_count + p_avg_accuracy) / (learning_stats_daily.sessions_count + 1),
    avg_consistency = (learning_stats_daily.avg_consistency * learning_stats_daily.sessions_count + p_avg_consistency) / (learning_stats_daily.sessions_count + 1),
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 7. 数据迁移说明
-- ============================================================================

-- 注意：此脚本是增量更新，不会影响现有数据
-- 现有的 users, word_progress, user_stats, app_settings 表保持不变
-- 新增的表和字段可以与现有系统并存

-- 执行顺序：
-- 1. 在 Supabase Dashboard 的 SQL Editor 中执行此脚本
-- 2. 验证表创建成功
-- 3. 更新前端代码以使用新的数据结构
-- 4. 测试数据同步功能

-- ============================================================================
-- 完成！
-- ============================================================================
