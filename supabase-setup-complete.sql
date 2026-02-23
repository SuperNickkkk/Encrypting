-- ============================================================================
-- 奶爸学习工具 - 完整数据库设置脚本
-- ============================================================================
-- 说明: 此脚本包含 licenses 表创建 + 测试数据导入
-- 使用方法: 在 Supabase Dashboard > SQL Editor 中执行此脚本
-- ============================================================================

-- 1. 创建 licenses 表
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) UNIQUE NOT NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  used_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'
);

-- 2. 创建索引
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_licenses_code ON public.licenses(code);
CREATE INDEX IF NOT EXISTS idx_licenses_user_id ON public.licenses(user_id);
CREATE INDEX IF NOT EXISTS idx_licenses_is_active ON public.licenses(is_active);

-- 3. 启用 Row Level Security
-- ============================================================================
ALTER TABLE public.licenses ENABLE ROW LEVEL SECURITY;

-- 4. 创建 RLS 策略
-- ============================================================================
-- 删除已存在的策略（如果有）
DROP POLICY IF EXISTS "任何人可以验证激活码" ON public.licenses;
DROP POLICY IF EXISTS "用户可以查看自己的激活记录" ON public.licenses;

-- 策略1: 任何人都可以查看激活码（用于验证）
CREATE POLICY "任何人可以验证激活码"
  ON public.licenses
  FOR SELECT
  USING (TRUE);

-- 策略2: 用户可以查看自己的激活记录
CREATE POLICY "用户可以查看自己的激活记录"
  ON public.licenses
  FOR SELECT
  USING (auth.uid() = user_id);

-- 5. 创建辅助函数
-- ============================================================================
-- 验证激活码格式
CREATE OR REPLACE FUNCTION validate_license_format(code TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN code ~ '^DADLEARN-[A-Z0-9]{8}$';
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 通过激活码获取用户
CREATE OR REPLACE FUNCTION get_user_by_license(license_code TEXT)
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT user_id
    FROM public.licenses
    WHERE code = license_code
      AND is_active = TRUE
      AND user_id IS NOT NULL
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 检查激活码是否已激活
CREATE OR REPLACE FUNCTION is_license_activated(license_code TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.licenses
    WHERE code = license_code
      AND is_active = TRUE
      AND user_id IS NOT NULL
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. 导入测试激活码
-- ============================================================================
INSERT INTO public.licenses (code, is_active, created_at)
VALUES
  ('DADLEARN-329JFLMG', TRUE, NOW()),
  ('DADLEARN-AM6Z3GF7', TRUE, NOW()),
  ('DADLEARN-EK624C6H', TRUE, NOW()),
  ('DADLEARN-KM3VMC2P', TRUE, NOW()),
  ('DADLEARN-O91TTDKS', TRUE, NOW()),
  ('DADLEARN-OOR6QHHG', TRUE, NOW()),
  ('DADLEARN-PO504BEN', TRUE, NOW()),
  ('DADLEARN-RIK64ZQS', TRUE, NOW()),
  ('DADLEARN-ULL5KJKA', TRUE, NOW()),
  ('DADLEARN-ZCJHD8MT', TRUE, NOW())
ON CONFLICT (code) DO NOTHING;

-- 7. 验证安装
-- ============================================================================
-- 查看已导入的激活码
SELECT code, is_active, user_id, created_at
FROM public.licenses
ORDER BY created_at DESC;

-- ============================================================================
-- 完成！
-- ============================================================================
-- 执行此脚本后，你应该看到 10 个测试激活码
-- 现在可以在应用中测试激活功能了
-- ============================================================================
