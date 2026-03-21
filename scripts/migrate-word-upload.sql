-- ============================================
-- 单词上传功能数据库迁移脚本
-- ============================================
-- 说明：此脚本为单词上传功能添加必要的数据库表和字段
-- 执行：在 Supabase SQL Editor 中执行此脚本
-- ============================================

-- 1. 创建 word_units 表（单词单元表）
CREATE TABLE IF NOT EXISTS word_units (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  upload_method TEXT NOT NULL CHECK (upload_method IN ('template', 'json')),
  uploaded_by TEXT NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  category_id TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- 外键约束（如果 categories 表存在）
  CONSTRAINT fk_category
    FOREIGN KEY (category_id)
    REFERENCES categories(id)
    ON DELETE SET NULL
);

-- 2. 创建 upload_history 表（上传历史表）
CREATE TABLE IF NOT EXISTS upload_history (
  id BIGSERIAL PRIMARY KEY,
  unit_id TEXT NOT NULL,
  unit_name TEXT NOT NULL,
  upload_method TEXT NOT NULL CHECK (upload_method IN ('template', 'json')),
  word_count INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT NOW(),

  -- 外键约束
  CONSTRAINT fk_unit
    FOREIGN KEY (unit_id)
    REFERENCES word_units(id)
    ON DELETE CASCADE
);

-- 3. 为 words 表添加 unit_id 字段（如果不存在）
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'words' AND column_name = 'unit_id'
  ) THEN
    ALTER TABLE words ADD COLUMN unit_id TEXT;
  END IF;
END $$;

-- 4. 添加外键约束（如果 words 表存在）
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_name = 'words'
  ) THEN
    ALTER TABLE words
    ADD CONSTRAINT fk_word_unit
    FOREIGN KEY (unit_id)
    REFERENCES word_units(id)
    ON DELETE CASCADE;
  END IF;
END $$;

-- 5. 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_word_units_user ON word_units(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_word_units_status ON word_units(status);
CREATE INDEX IF NOT EXISTS idx_word_units_created ON word_units(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_words_unit_id ON words(unit_id);
CREATE INDEX IF NOT EXISTS idx_upload_history_user ON upload_history(user_id);
CREATE INDEX IF NOT EXISTS idx_upload_history_timestamp ON upload_history(timestamp DESC);

-- 6. 创建视图：单元统计
CREATE OR REPLACE VIEW unit_stats AS
SELECT
  u.id AS unit_id,
  u.name AS unit_name,
  u.word_count AS total_words,
  COUNT(w.id) AS actual_word_count,
  SUM(CASE WHEN w.mastery->>'attempts' IS NOT NULL THEN 1 ELSE 0 END) AS practiced_words,
  SUM(CASE
    WHEN (w.mastery->>'interval')::int >= 30 THEN 1
    ELSE 0
  END) AS mastered_words,
  AVG((w.mastery->>'attempts')::int) AS avg_attempts,
  MAX(w.mastery->>'lastAttempt') AS last_practiced
FROM word_units u
LEFT JOIN words w ON w.unit_id = u.id
GROUP BY u.id, u.name, u.word_count;

-- 7. 启用 RLS (Row Level Security)
ALTER TABLE word_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE upload_history ENABLE ROW LEVEL SECURITY;

-- 8. 创建 RLS 策略（允许所有读写 - 根据需要调整）
-- word_units 策略
CREATE POLICY "允许所有人查看 word_units"
  ON word_units FOR SELECT
  USING (true);

CREATE POLICY "允许所有人插入 word_units"
  ON word_units FOR INSERT
  WITH CHECK (true);

CREATE POLICY "允许所有人更新 word_units"
  ON word_units FOR UPDATE
  USING (true);

-- upload_history 策略
CREATE POLICY "允许所有人查看 upload_history"
  ON upload_history FOR SELECT
  USING (true);

CREATE POLICY "允许所有人插入 upload_history"
  ON upload_history FOR INSERT
  WITH CHECK (true);

-- 9. 添加注释
COMMENT ON TABLE word_units IS '单词单元表 - 管理单词的学习单元';
COMMENT ON TABLE upload_history IS '上传历史表 - 记录单词上传历史';
COMMENT ON COLUMN word_units.upload_method IS '上传方式：template（模板）或 json（批量导入）';
COMMENT ON COLUMN word_units.status IS '单元状态：active（活跃）或 archived（归档）';
COMMENT ON COLUMN words.unit_id IS '关联的单元ID';

-- ============================================
-- 迁移完成
-- ============================================
-- 验证：执行以下查询检查是否成功
-- SELECT * FROM word_units;
-- SELECT * FROM upload_history;
-- SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'words' AND column_name = 'unit_id';
-- ============================================
