-- ============================================
-- 单词上传功能数据库迁移脚本（JSON文件版）
-- ============================================
-- 说明：仅创建单元管理和历史记录表，单词数据存储在JSON文件中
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
  created_at TIMESTAMPTZ DEFAULT NOW()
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

-- 3. 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_word_units_user ON word_units(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_word_units_status ON word_units(status);
CREATE INDEX IF NOT EXISTS idx_word_units_created ON word_units(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_upload_history_user ON upload_history(user_id);
CREATE INDEX IF NOT EXISTS idx_upload_history_timestamp ON upload_history(timestamp DESC);

-- 4. 启用 RLS (Row Level Security)
ALTER TABLE word_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE upload_history ENABLE ROW LEVEL SECURITY;

-- 5. 创建 RLS 策略（允许所有读写）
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

-- 6. 添加注释
COMMENT ON TABLE word_units IS '单词单元表 - 管理单词的学习单元（单词数据存储在JSON文件中）';
COMMENT ON TABLE upload_history IS '上传历史表 - 记录单词上传历史';
COMMENT ON COLUMN word_units.upload_method IS '上传方式：template（模板）或 json（批量导入）';
COMMENT ON COLUMN word_units.status IS '单元状态：active（活跃）或 archived（归档）';

-- ============================================
-- 迁移完成
-- ============================================
-- 验证：执行以下查询检查是否成功
-- SELECT * FROM word_units;
-- SELECT * FROM upload_history;
-- ============================================
