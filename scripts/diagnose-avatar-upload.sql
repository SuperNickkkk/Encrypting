-- ============================================================================
-- 头像上传链路诊断脚本
-- ============================================================================
-- 用途: 诊断新设备登录时 AI 头像无法显示的问题
-- 使用方法: 在 Supabase Dashboard > SQL Editor 中执行此脚本
-- ============================================================================

-- 1. 检查 avatars bucket 是否存在
-- ============================================================================
SELECT '=== 1. 检查 Storage Bucket ===' as step;
SELECT
  name,
  id,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
WHERE name = 'avatars';

-- 如果返回空，说明 bucket 不存在，需要创建：
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);


-- 2. 检查 bucket 的 RLS 策略
-- ============================================================================
SELECT '=== 2. 检查 Storage RLS 策略 ===' as step;
-- 注意：storage.policies 在某些 Supabase 版本中不存在
-- 改为检查 objects 表的策略
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'objects';

-- 或者直接跳过策略检查，在测试时验证


-- 3. 检查 users 表的 local_user_id 列
-- ============================================================================
SELECT '=== 3. 检查 local_user_id 列 ===' as step;
SELECT
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'users'
  AND column_name IN ('id', 'local_user_id', 'avatar_url');

-- 如果 local_user_id 不存在，需要运行 fix-user-id-mapping.sql


-- 4. 检查现有用户的头像数据
-- ============================================================================
SELECT '=== 4. 检查用户头像数据 ===' as step;
SELECT
  id,
  username,
  local_user_id,
  -- 判断 avatar_url 类型
  CASE
    WHEN avatar_url IS NULL THEN 'NULL (无头像)'
    WHEN avatar_url LIKE 'http%' THEN 'URL (云端图片)'
    WHEN avatar_url LIKE '<svg%' THEN 'SVG (默认头像)'
    WHEN avatar_url LIKE 'data:image/svg+xml%' THEN 'Data URI SVG'
    WHEN LENGTH(avatar_url) < 50 THEN 'Emoji/短文本'
    ELSE '其他格式'
  END as avatar_type,
  -- 显示前 100 字符
  LEFT(avatar_url, 100) as avatar_preview,
  created_at
FROM public.users
ORDER BY created_at DESC
LIMIT 20;

-- 关键问题：
-- 1. local_user_id 是否有值？（应该等于 'user_xxx' 格式）
-- 2. avatar_url 是什么类型？
--    - NULL → 上传失败或未上传
--    - http:// → 云端 URL（正确）
--    - <svg> → 默认头像（AI 头像未生成或上传失败）


-- 5. 检查头像文件在 Storage 中是否存在
-- ============================================================================
SELECT '=== 5. 检查 Storage 中的头像文件 ===' as step;
SELECT '⚠️ 请在 Supabase Dashboard > Storage 页面手动检查 avatars bucket' as note;


-- 6. 诊断总结
-- ============================================================================
SELECT '=== 6. 诊断总结 ===' as step;

SELECT
  'local_user_id 列存在' as check_item,
  CASE
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'users' AND column_name = 'local_user_id'
    ) THEN '✅ 通过'
    ELSE '❌ 失败 - 需要运行 fix-user-id-mapping.sql'
  END as status;

SELECT
  'avatars bucket 存在' as check_item,
  CASE
    WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'avatars') THEN '✅ 通过'
    ELSE '❌ 失败 - 需要创建 bucket'
  END as status;

SELECT
  '用户有 local_user_id 值' as check_item,
  CASE
    WHEN EXISTS (
      SELECT 1 FROM public.users
      WHERE local_user_id IS NOT NULL
    ) THEN '✅ 通过'
    ELSE '⚠️ 警告 - 用户记录可能未正确同步'
  END as status;

SELECT
  '用户有云端头像 URL' as check_item,
  CASE
    WHEN EXISTS (
      SELECT 1 FROM public.users
      WHERE avatar_url LIKE 'http%'
    ) THEN '✅ 通过'
    ELSE '⚠️ 警告 - 可能没有用户上传过 AI 头像'
  END as status;


-- 7. 修复建议
-- ============================================================================
SELECT '=== 7. 修复建议 ===' as step;

-- 根据诊断结果，可能需要执行以下修复：

-- 修复 1: 创建 avatars bucket（如果不存在）
/*
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true);
*/

-- 修复 2: 添加公共访问策略（如果需要）
/*
CREATE POLICY "Public Access"
ON storage.objects
FOR SELECT
USING (bucket_id = (SELECT id FROM storage.buckets WHERE name = 'avatars'));
*/

-- 修复 3: 添加 local_user_id 列（如果不存在）
-- 运行 fix-user-id-mapping.sql

-- 修复 4: 更新现有用户的 local_user_id（如果为空）
/*
UPDATE public.users
SET local_user_id = id::TEXT
WHERE local_user_id IS NULL;
*/
