/**
 * Supabase 设置脚本 - 浏览器版本
 *
 * 使用方法：
 * 1. 打开 https://rirsxliydmstjqzgpkpk.supabase.co
 * 2. 登录后进入 SQL Editor
 * 3. 复制下面的 SQL 语句并执行
 */

// ==========================================
// 方式 1：复制此 SQL 到 Supabase SQL Editor 执行
// ==========================================

const SETUP_SQL = `
-- ============================================
-- Supabase 头像存储自动设置
-- ============================================

-- 步骤 1: 创建 avatars storage bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'avatars'
  ) THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('avatars', 'avatars', true);
    RAISE NOTICE '✅ avatars bucket 已创建';
  ELSE
    RAISE NOTICE 'ℹ️  avatars bucket 已存在';
  END IF;

  -- 确保 bucket 是 public 的
  UPDATE storage.buckets
  SET public = true
  WHERE id = 'avatars';
  RAISE NOTICE '✅ avatars bucket 已设置为 public';
END $$;

-- 步骤 2: 设置 RLS policies

-- 删除旧 policies（如果存在）
DROP POLICY IF EXISTS "Allow public avatar uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public avatar viewing" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to update own avatars" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete own avatars" ON storage.objects;

-- 创建新 policies
CREATE POLICY "Allow public avatar uploads"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "Allow public avatar viewing"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'avatars');

CREATE POLICY "Allow users to update own avatars"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'avatars');

CREATE POLICY "Allow users to delete own avatars"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'avatars');

RAISE NOTICE '✅ RLS policies 已创建';

-- 步骤 3: 验证设置
SELECT
  '✅ 设置完成！' as status,
  id as bucket_id,
  name as bucket_name,
  public as is_public
FROM storage.buckets
WHERE id = 'avatars';

-- 步骤 4: 显示所有 policies
SELECT
  policy_name,
  table_name,
  operation
FROM pg_policies
WHERE tablename = 'objects';
`;

// ==========================================
// 方式 2: 使用 REST API（在浏览器控制台运行）
// ==========================================

async function setupSupabaseWithAPI() {
  const SUPABASE_URL = 'https://rirsxliydmstjqzgpkpk.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpcnN4bGl5ZG1zdGpxemdwa3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMjA4NTcsImV4cCI6MjA4Njg5Njg1N30.nmVzIY3G-kHh_jeWGpeTDXM32RTW2RTUsHkBPCBzbCg';

  console.log('🚀 开始设置 Supabase 头像存储...\n');

  try {
    // 验证连接
    const response = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      headers: {
        'apikey': SUPABASE_KEY,
      },
    });

    if (response.ok) {
      console.log('✅ Supabase 连接成功\n');
    } else {
      throw new Error('连接失败');
    }

    // 检查 users 表
    console.log('📋 检查 users 表...');
    const usersResponse = await fetch(`${SUPABASE_URL}/rest/v1/users?limit=1`, {
      headers: {
        'apikey': SUPABASE_KEY,
      },
    });

    if (usersResponse.ok) {
      console.log('✅ users 表存在\n');
    } else {
      console.log('⚠️  users 表不存在或无法访问\n');
    }

    // 检查 storage buckets
    console.log('📦 检查 storage buckets...');
    const bucketsResponse = await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
      },
    });

    if (bucketsResponse.ok) {
      const buckets = await bucketsResponse.json();
      console.log(`✅ 找到 ${buckets.length} 个 buckets:`);
      buckets.forEach(b => {
        console.log(`   - ${b.id} (${b.public ? 'public' : 'private'})`);
      });

      const avatarsBucket = buckets.find(b => b.id === 'avatars');
      if (avatarsBucket) {
        console.log('\n✅ avatars bucket 已存在\n');
      } else {
        console.log('\n⚠️  avatars bucket 不存在，需要创建\n');
        console.log('请访问 Supabase Dashboard → SQL Editor 执行以下 SQL:');
        console.log(SETUP_SQL);
      }
    } else {
      console.log('❌ 无法访问 storage buckets');
    }

    console.log('\n📝 下一步操作:');
    console.log('1. 访问: https://rirsxliydmstjqzgpkpk.supabase.co');
    console.log('2. 进入 SQL Editor');
    console.log('3. 执行上面显示的 SQL 脚本');
    console.log('4. 验证 avatars bucket 已创建');

  } catch (error) {
    console.error('❌ 错误:', error);
  }
}

// 运行设置
setupSupabaseWithAPI();

// 导出 SQL 供手动执行
window.SUPABASE_SETUP_SQL = SETUP_SQL;

console.log('\n💡 提示: 如果需要手动创建 bucket，请使用 window.SUPABASE_SETUP_SQL');
