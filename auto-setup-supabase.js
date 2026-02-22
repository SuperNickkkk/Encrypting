/**
 * 直接执行 Supabase 设置脚本
 * 运行: node auto-setup-supabase.js
 */

const SUPABASE_URL = 'https://rirsxliydmstjqzgpkpk.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpcnN4bGl5ZG1zdGpxemdwa3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMjA4NTcsImV4cCI6MjA4Njg5Njg1N30.nmVzIY3G-kHh_jeWGpeTDXM32RTW2RTUsHkBPCBzbCg';

async function autoSetup() {
  console.log('🚀 开始自动设置 Supabase...\n');

  // 步骤 1: 检查现有 buckets
  console.log('📋 步骤 1/3: 检查 Storage Buckets');
  try {
    const response = await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
      },
    });

    if (response.ok) {
      const buckets = await response.json();
      console.log(`✅ 找到 ${buckets.length} 个 buckets:`);
      buckets.forEach(b => console.log(`   - ${b.id} (${b.public ? 'public' : 'private'})`));

      const avatarsBucket = buckets.find(b => b.id === 'avatars');
      if (avatarsBucket) {
        console.log('\n✅ avatars bucket 已存在\n');
      } else {
        console.log('\n⚠️  avatars bucket 不存在，需要手动创建');
        console.log('请访问: https://rirsxliydmstjqzgpkpk.supabase.co\n');
        console.log('在 SQL Editor 中执行:\n');
        console.log(`INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true);`);
        return;
      }
    } else {
      console.log('❌ 无法访问 buckets');
      return;
    }
  } catch (error) {
    console.log('❌ 检查失败:', error.message);
    return;
  }

  // 步骤 2: 检查 users 表
  console.log('📋 步骤 2/3: 检查 Users 表');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/users?limit=1`, {
      headers: { 'apikey': SUPABASE_KEY },
    });

    if (response.ok) {
      console.log('✅ users 表可访问\n');
    } else {
      console.log('⚠️  users 表不存在（这是正常的，会在创建用户时自动创建）\n');
    }
  } catch (error) {
    console.log('❌ 检查失败:', error.message);
  }

  // 步骤 3: 测试上传
  console.log('📋 步骤 3/3: 测试上传功能');
  const testData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  try {
    const blob = await fetch(testData).then(r => r.blob());

    const uploadResponse = await fetch(
      `${SUPABASE_URL}/storage/v1/object/avatars/auto-setup-test.png`,
      {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
        },
        body: blob,
      }
    );

    if (uploadResponse.ok) {
      console.log('✅ 上传测试成功\n');

      // 清理测试文件
      await fetch(`${SUPABASE_URL}/storage/v1/object/avatars/auto-setup-test.png`, {
        method: 'DELETE',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
        },
      });
      console.log('✅ 测试文件已清理\n');

      console.log('🎉 Supabase 设置验证完成！\n');
      console.log('✅ Bucket 已存在');
      console.log('✅ 上传功能正常');
      console.log('\n💡 现在可以开始使用头像上传功能了！\n');

      console.log('📝 下一步:');
      console.log('1. 访问 /english/onboarding');
      console.log('2. 生成头像并完成引导');
      console.log('3. 检查 Supabase Dashboard → Storage → avatars');
      console.log('4. 应该看到上传的头像文件\n');

    } else {
      const errorText = await uploadResponse.text();
      if (errorText.includes('policy') || errorText.includes('permission')) {
        console.log('❌ 上传失败: RLS policies 未设置\n');
        console.log('请在 Supabase SQL Editor 执行:\n');
        console.log(`CREATE POLICY "Allow public avatar uploads"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "Allow public avatar viewing"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'avatars');`);
      } else {
        console.log(`❌ 上传失败: ${errorText}\n`);
      }
    }
  } catch (error) {
    console.log('❌ 上传测试失败:', error.message);
  }
}

// 运行
autoSetup().catch(console.error);
