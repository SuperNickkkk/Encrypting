-- 添加 avatar_urls 字段到 users 表
-- 用于存储用户的所有头像 URL（最多 3 个）

-- 添加 avatar_urls 列（存储 JSON 数组）
ALTER TABLE users
ADD COLUMN IF NOT EXISTS avatar_urls TEXT[];

-- 添加注释
COMMENT ON COLUMN users.avatar_urls IS '所有头像 URL 数组（最多3个），用于跨设备同步头像选项';

-- 验证列是否添加成功
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'users'
  AND column_name IN ('avatar_url', 'avatar_urls')
ORDER BY ordinal_position;
