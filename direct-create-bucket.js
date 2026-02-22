/**
 * 直接创建 Supabase Bucket
 * 使用 supabase-js 客户端库
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://rirsxliydmstjqzgpkpk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpcnN4bGl5ZG1zdGpxemdwa3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMjA4NTcsImV4cCI6MjA4Njg5Njg1N30.nmVzIY3G-kHh_jeWGpeTDXM32RTW2RTUsHkBPCBzbCg';

const supabase = createClient(supabaseUrl, supabaseKey);

async function createBucket() {
  console.log('🚀 创建 Supabase Storage bucket...\n');

  try {
    // 方法1: 直接调用 storage API
    console.log('📋 尝试方法 1: 直接 API 调用...');

    const { data, error } = await supabase.storage.createBucket('avatars', {
      public: true,
      fileSizeLimit: 10485760, // 10MB
    });

    if (error) {
      console.log('⚠️  方法 1 失败:', error.message);
      console.log('\n📋 尝试方法 2: 通过 RPC 函数...');

      // 方法2: 通过 SQL RPC
      const { data: sqlResult, error: sqlError } = await supabase.rpc('exec', {
        sql: `INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;`
      });

      if (sqlError) {
        console.log('⚠️  方法 2 也失败:', sqlError.message);
        console.log('\n❌ 无法自动创建 bucket');
        console.log('\n📝 请手动在 Supabase SQL Editor 执行:\n');
        console.log(`INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true);`);
        return false;
      }

      console.log('✅ 方法 2 成功！\n');
      return true;
    }

    console.log('✅ 方法 1 成功！');
    console.log('Bucket 已创建:', data);
    console.log('\n📋 现在创建 RLS policies...\n');

    // 创建 policies
    const policies = [
      `CREATE POLICY IF NOT EXISTS "Allow public avatar uploads"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'avatars')`,
      `CREATE POLICY IF NOT EXISTS "Allow public avatar viewing"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'avatars')`
    ];

    for (const policy of policies) {
      const { error: policyError } = await supabase.rpc('exec', { sql: policy });
      if (policyError) {
        console.log('⚠️  Policy 创建失败:', policyError.message);
      } else {
        console.log('✅ Policy 创建成功');
      }
    }

    console.log('\n🎉 Supabase 设置完成！\n');
    return true;

  } catch (error) {
    console.error('❌ 错误:', error.message);
    return false;
  }
}

// 运行
createBucket().then(success => {
  if (success) {
    console.log('✅ 所有设置完成！');
    console.log('\n💡 现在可以开始使用头像上传功能了');
  } else {
    console.log('\n⚠️  自动设置失败，需要手动完成');
    console.log('请访问: https://rirsxliydmstjqzgpkpk.supabase.co');
    console.log('在 SQL Editor 中执行创建 bucket 的 SQL');
  }
});
