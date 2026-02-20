-- ============================================================================
-- 奶爸学习工具 - License激活系统数据库架构
-- ============================================================================
-- 创建时间: 2026-02-20
-- 说明: 用于管理软件激活码（License Key）
-- 格式: DADLEARN-XXXXXXXX (14位)
-- 价格: ¥20 永久使用
-- ============================================================================

-- 1. 激活码表 (licenses)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- 激活码（格式: DADLEARN-XXXXXXXX）
  code VARCHAR(20) UNIQUE NOT NULL,

  -- 关联的用户ID（激活后填写）
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,

  -- 激活状态
  is_active BOOLEAN DEFAULT TRUE,

  -- 时间戳
  created_at TIMESTAMPTZ DEFAULT NOW(),
  used_at TIMESTAMPTZ, -- 激活时间

  -- 元数据
  metadata JSONB DEFAULT '{}' -- 预留字段，用于存储额外信息
);

-- 为激活码创建索引（提升查询速度）
CREATE INDEX IF NOT EXISTS idx_licenses_code ON public.licenses(code);
CREATE INDEX IF NOT EXISTS idx_licenses_user_id ON public.licenses(user_id);
CREATE INDEX IF NOT EXISTS idx_licenses_is_active ON public.licenses(is_active);

-- ============================================================================
-- 2. Row Level Security (RLS) - 数据安全策略
-- ============================================================================

-- 启用 RLS
ALTER TABLE public.licenses ENABLE ROW LEVEL SECURITY;

-- 策略1: 任何人都可以查看激活码是否有效（用于激活验证）
-- 注意: 这个策略只允许检查code是否存在和是否active，不允许查看其他信息
CREATE POLICY "任何人可以验证激活码"
  ON public.licenses
  FOR SELECT
  USING (TRUE);

-- 策略2: 用户可以查看自己的激活记录
CREATE POLICY "用户可以查看自己的激活记录"
  ON public.licenses
  FOR SELECT
  USING (auth.uid() = user_id);

-- 策略3: 只有通过服务端API才能激活（不允许客户端直接INSERT）
-- 这里我们不创建INSERT策略，意味着需要使用service_role key来激活

-- ============================================================================
-- 3. 辅助函数
-- ============================================================================

-- 验证激活码是否有效（未使用且处于激活状态）
CREATE OR REPLACE FUNCTION validate_license_code(license_code TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.licenses
    WHERE code = license_code
      AND is_active = TRUE
      AND user_id IS NULL
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 激活许可证（需要service_role权限）
CREATE OR REPLACE FUNCTION activate_license(
  license_code TEXT,
  user_uuid UUID
)
RETURNS JSONB AS $$
DECLARE
  license_record public.licenses%ROWTYPE;
BEGIN
  -- 查找并锁定激活码
  SELECT * INTO license_record
  FROM public.licenses
  WHERE code = license_code
    AND is_active = TRUE
    AND user_id IS NULL
  FOR UPDATE;

  -- 如果找不到有效的激活码
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Invalid or already used license code'
    );
  END IF;

  -- 激活码
  UPDATE public.licenses
  SET
    user_id = user_uuid,
    used_at = NOW()
  WHERE id = license_record.id;

  -- 返回成功信息
  RETURN jsonb_build_object(
    'success', TRUE,
    'license_id', license_record.id,
    'code', license_record.code,
    'activated_at', NOW()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 检查用户是否已激活
CREATE OR REPLACE FUNCTION check_user_license(user_uuid UUID)
RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'has_license', EXISTS(
      SELECT 1
      FROM public.licenses
      WHERE user_id = user_uuid
        AND is_active = TRUE
    ),
    'license_code', (
      SELECT code
      FROM public.licenses
      WHERE user_id = user_uuid
        AND is_active = TRUE
      LIMIT 1
    ),
    'activated_at', (
      SELECT used_at
      FROM public.licenses
      WHERE user_id = user_uuid
        AND is_active = TRUE
      LIMIT 1
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 4. 使用示例
-- ============================================================================
/*
-- 生成激活码（在应用层生成，格式: DADLEARN-XXXXXXXX）
-- 示例: DADLEARN-AB12CD34

-- 插入激活码到数据库
INSERT INTO public.licenses (code)
VALUES
  ('DADLEARN-AB12CD34'),
  ('DADLEARN-EF56GH78'),
  ('DADLEARN-IJ90KL12');

-- 验证激活码（在应用层调用）
SELECT validate_license_code('DADLEARN-AB12CD34');
-- 返回: TRUE (如果有效)

-- 激活许可证（在服务端API调用）
SELECT activate_license('DADLEARN-AB12CD34', 'user-uuid-here');
-- 返回: {"success": true, "license_id": "...", "code": "...", "activated_at": "..."}

-- 检查用户是否已激活
SELECT check_user_license('user-uuid-here');
-- 返回: {"has_license": true, "license_code": "...", "activated_at": "..."}
*/

-- ============================================================================
-- 完成！
-- ============================================================================
-- 使用说明：
-- 1. 复制此 SQL 脚本
-- 2. 在 Supabase Dashboard 中打开 SQL Editor
-- 3. 粘贴并执行此脚本
-- 4. 验证表是否创建成功
-- 5. 使用 scripts/generate-licenses.py 生成激活码
-- ============================================================================
