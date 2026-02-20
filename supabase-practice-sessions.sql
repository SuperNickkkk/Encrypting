-- 创建练习会话表
-- 用于存储每次练习会话的详细数据，支持AI分析和进度追踪

CREATE TABLE IF NOT EXISTS public.practice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_seconds INTEGER NOT NULL,

  -- 会话统计
  words_practiced INTEGER NOT NULL DEFAULT 0,
  words_correct INTEGER NOT NULL DEFAULT 0,
  words_incorrect INTEGER NOT NULL DEFAULT 0,
  total_attempts INTEGER NOT NULL DEFAULT 0,

  -- 性能指标
  average_time DECIMAL(10, 2),
  accuracy_rate DECIMAL(5, 2),
  consistency_score DECIMAL(5, 2),

  -- 练习模式
  practice_mode TEXT NOT NULL CHECK (practice_mode IN ('review', 'category', 'challenge')),
  category_id TEXT,

  -- 会话摘要（JSON）
  session_summary JSONB,

  -- 时间戳
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_practice_sessions_user_id ON public.practice_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_practice_sessions_start_time ON public.practice_sessions(start_time DESC);
CREATE INDEX IF NOT EXISTS idx_practice_sessions_practice_mode ON public.practice_sessions(practice_mode);

-- 添加注释
COMMENT ON TABLE public.practice_sessions IS '练习会话记录表，存储每次练习的详细数据';
COMMENT ON COLUMN public.practice_sessions.session_summary IS '会话详细数据，包括每个单词的练习记录';

-- 启用RLS
ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;

-- 创建RLS策略
CREATE POLICY "用户可以查看自己的练习会话"
  ON public.practice_sessions
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以创建自己的练习会话"
  ON public.practice_sessions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "用户可以更新自己的练习会话"
  ON public.practice_sessions
  FOR UPDATE
  USING (auth.uid() = user_id);
