-- ============================================================================
-- 英语打字记忆应用 - Supabase 数据库架构
-- ============================================================================
-- 创建时间: 2026-02-17
-- 说明: 用于存储用户数据、学习进度、单词掌握度等信息
-- ============================================================================

-- 1. 用户表 (users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL,
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  age INTEGER CHECK (age >= 3 AND age <= 18),
  preferences TEXT[], -- 用户喜好（数组）
  avatar_url TEXT, -- 头像 URL（存储在 Supabase Storage）
  avatar_style TEXT, -- 头像风格
  avatar_features JSONB, -- 头像特征（JSON 格式）
  parent_pin TEXT, -- 家长 PIN 码（加密存储）
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 为用户名创建索引（提升查询速度）
CREATE INDEX IF NOT EXISTS idx_users_username ON public.users(username);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 2. 单词进度表 (word_progress)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.word_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  word_id TEXT NOT NULL, -- 单词 ID（如 "animals_1"）

  -- 基础统计
  attempts INTEGER DEFAULT 0,
  correct_count INTEGER DEFAULT 0,
  average_time FLOAT, -- 平均完成时间（秒）
  last_attempt TIMESTAMPTZ,

  -- SM-2 间隔重复算法数据
  difficulty_level INTEGER DEFAULT 1 CHECK (difficulty_level IN (1, 2, 3)),
  next_review TIMESTAMPTZ,
  ease_factor FLOAT DEFAULT 2.5,
  interval INTEGER DEFAULT 0, -- 间隔天数

  -- 详细指标（JSON 格式）
  last_detailed_metrics JSONB,
  consistency_history FLOAT[], -- 一致性分数历史
  first_key_latency_history FLOAT[], -- 首次按键延迟历史

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- 确保每个用户的每个单词只有一条记录
  UNIQUE(user_id, word_id)
);

-- 创建索引（提升查询性能）
CREATE INDEX IF NOT EXISTS idx_word_progress_user_id ON public.word_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_word_progress_word_id ON public.word_progress(word_id);
CREATE INDEX IF NOT EXISTS idx_word_progress_next_review ON public.word_progress(next_review);

-- 创建更新时间触发器
CREATE TRIGGER update_word_progress_updated_at
  BEFORE UPDATE ON public.word_progress
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 3. 用户统计表 (user_stats)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,

  total_words INTEGER DEFAULT 0,
  mastered_words INTEGER DEFAULT 0,
  practiced_today INTEGER DEFAULT 0,
  streak_days INTEGER DEFAULT 0,
  total_stars INTEGER DEFAULT 0,
  last_study_date DATE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_user_stats_user_id ON public.user_stats(user_id);

-- 创建更新时间触发器
CREATE TRIGGER update_user_stats_updated_at
  BEFORE UPDATE ON public.user_stats
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 4. 应用设置表 (app_settings)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.app_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,

  sound_enabled BOOLEAN DEFAULT TRUE,
  auto_play_audio BOOLEAN DEFAULT TRUE,
  daily_goal INTEGER DEFAULT 10,
  language TEXT DEFAULT 'zh' CHECK (language IN ('zh', 'en')),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_app_settings_user_id ON public.app_settings(user_id);

-- 创建更新时间触发器
CREATE TRIGGER update_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 5. Row Level Security (RLS) - 数据安全策略
-- ============================================================================

-- 启用 RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.word_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- 用户表策略：用户只能访问自己的数据
CREATE POLICY "用户可以查看自己的信息"
  ON public.users
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "用户可以更新自己的信息"
  ON public.users
  FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "用户可以插入自己的信息"
  ON public.users
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 单词进度表策略
CREATE POLICY "用户可以查看自己的单词进度"
  ON public.word_progress
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以更新自己的单词进度"
  ON public.word_progress
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以插入自己的单词进度"
  ON public.word_progress
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 用户统计表策略
CREATE POLICY "用户可以查看自己的统计"
  ON public.user_stats
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以更新自己的统计"
  ON public.user_stats
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以插入自己的统计"
  ON public.user_stats
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 应用设置表策略
CREATE POLICY "用户可以查看自己的设置"
  ON public.app_settings
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以更新自己的设置"
  ON public.app_settings
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "用户可以插入自己的设置"
  ON public.app_settings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 6. 辅助函数
-- ============================================================================

-- 获取用户掌握的单词数量
CREATE OR REPLACE FUNCTION get_mastered_words_count(p_user_id UUID)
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 更新用户统计（在单词进度更新后自动调用）
CREATE OR REPLACE FUNCTION update_user_stats_on_progress()
RETURNS TRIGGER AS $$
BEGIN
  -- 更新掌握单词数
  UPDATE public.user_stats
  SET
    mastered_words = get_mastered_words_count(NEW.user_id),
    last_study_date = CURRENT_DATE,
    updated_at = NOW()
  WHERE user_id = NEW.user_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 创建触发器：单词进度更新时自动更新统计
CREATE TRIGGER trigger_update_user_stats
  AFTER INSERT OR UPDATE ON public.word_progress
  FOR EACH ROW
  EXECUTE FUNCTION update_user_stats_on_progress();

-- ============================================================================
-- 7. 初始化数据（可选）
-- ============================================================================

-- 创建测试用户（开发环境使用）
-- INSERT INTO public.users (id, username, gender, age)
-- VALUES
--   ('00000000-0000-0000-0000-000000000001', '测试用户1', 'male', 6),
--   ('00000000-0000-0000-0000-000000000002', '测试用户2', 'female', 7);

-- ============================================================================
-- 完成！
-- ============================================================================
-- 使用说明：
-- 1. 复制此 SQL 脚本
-- 2. 在 Supabase Dashboard 中打开 SQL Editor
-- 3. 粘贴并执行此脚本
-- 4. 验证表是否创建成功
-- ============================================================================
