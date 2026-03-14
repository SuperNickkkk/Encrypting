-- Supabase Storage 策略配置
-- 用于 avatars bucket 的 RLS (Row Level Security) 策略
--
-- 使用方法：
-- 1. 登录 Supabase Dashboard: https://supabase.com/dashboard
-- 2. 选择你的项目
-- 3. 进入 SQL Editor
-- 4. 点击 New Query
-- 5. 复制本文件内容并粘贴
-- 6. 点击 Run 执行

-- =====================================================
-- 1. 允许已认证用户上传头像
-- =====================================================
CREATE POLICY "Allow authenticated users to upload avatars"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'avatars');

-- =====================================================
-- 2. 允许已认证用户查看头像
-- =====================================================
CREATE POLICY "Allow authenticated users to view avatars"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'avatars');

-- =====================================================
-- 3. 允许公开访问头像（可选，如果不需要登录即可查看图片）
-- =====================================================
CREATE POLICY "Allow public access to avatars"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'avatars');

-- =====================================================
-- 4. 允许已认证用户更新头像（覆盖已有文件）
-- =====================================================
CREATE POLICY "Allow authenticated users to update avatars"
ON storage.objects FOR UPDATE
TO authenticated
WITH CHECK (bucket_id = 'avatars');

-- =====================================================
-- 5. 允许已认证用户删除自己的头像
-- =====================================================
CREATE POLICY "Allow authenticated users to delete own avatars"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- =====================================================
-- 验证策略是否创建成功
-- =====================================================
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
WHERE tablename = 'storage_objects'
  AND policyname LIKE '%avatar%'
ORDER BY policyname;
