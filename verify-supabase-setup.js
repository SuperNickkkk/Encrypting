/**
 * Supabase 设置验证脚本
 *
 * 在浏览器控制台运行此脚本来验证配置
 */

async function verifySupabaseSetup() {
  const SUPABASE_URL = 'https://rirsxliydmstjqzgpkpk.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpcnN4bGl5ZG1zdGpxemdwa3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMjA4NTcsImV4cCI6MjA4Njg5Njg1N30.nmVzIY3G-kHh_jeWGpeTDXM32RTW2RTUsHkBPCBzbCg';

  console.log('🔍 开始验证 Supabase 设置...\n');

  // 测试 1: 检查连接
  console.log('测试 1: Supabase 连接');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      headers: { 'apikey': SUPABASE_KEY },
    });
    if (response.ok) {
      console.log('✅ 连接成功\n');
    } else {
      throw new Error('连接失败');
    }
  } catch (error) {
    console.error('❌ 无法连接到 Supabase:', error.message);
    return;
  }

  // 测试 2: 检查 avatars bucket
  console.log('测试 2: Storage Buckets');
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

      let avatarsExists = false;
      buckets.forEach(b => {
        const isAvatars = b.id === 'avatars';
        if (isAvatars) avatarsExists = true;
        console.log(`   ${isAvatars ? '✅' : '  '} ${b.id} (${b.public ? 'public' : 'private'})`);
      });

      if (!avatarsExists) {
        console.log('\n⚠️  avatars bucket 不存在！');
        console.log('请运行设置脚本创建 bucket');
        return;
      }
      console.log('');
    } else {
      console.log('❌ 无法访问 storage buckets\n');
      return;
    }
  } catch (error) {
    console.error('❌ 检查 buckets 失败:', error.message);
    return;
  }

  // 测试 3: 上传测试文件
  console.log('测试 3: 上传测试文件');
  const testData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const blob = await fetch(testData).then(r => r.blob());

  try {
    const formData = new FormData();
    formData.append('file', blob, 'test.png');

    const uploadResponse = await fetch(
      `${SUPABASE_URL}/storage/v1/object/avatars/test-verify.png`,
      {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'image/png',
        },
        body: blob,
      }
    );

    if (uploadResponse.ok) {
      console.log('✅ 上传测试成功\n');

      // 获取公共 URL
      const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/avatars/test-verify.png`;
      console.log(`📸 公共 URL: ${publicUrl}\n`);

      // 清理测试文件
      console.log('清理测试文件...');
      await fetch(`${SUPABASE_URL}/storage/v1/object/avatars/test-verify.png`, {
        method: 'DELETE',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
        },
      });
      console.log('✅ 测试文件已清理\n');
    } else {
      const error = await uploadResponse.text();
      if (error.includes('policy')) {
        console.log('❌ 上传失败: RLS policy 未设置');
        console.log('请运行 SQL 设置 policies\n');
      } else {
        console.log(`❌ 上传失败: ${error}\n`);
      }
    }
  } catch (error) {
    console.error('❌ 上传测试失败:', error.message);
  }

  // 测试 4: 检查 users 表
  console.log('测试 4: Users 表');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/users?limit=1`, {
      headers: {
        'apikey': SUPABASE_KEY,
      },
    });

    if (response.ok) {
      console.log('✅ users 表可访问\n');

      // 检查列
      const users = await response.json();
      if (users.length > 0) {
        const user = users[0];
        console.log('示例用户字段:', Object.keys(user).join(', '));
        if (user.avatar_url) {
          console.log('✅ avatar_url 字段存在\n');
        } else {
          console.log('ℹ️  avatar_url 字段为空（这是正常的）\n');
        }
      }
    } else {
      console.log('⚠️  users 表无法访问（可能需要创建）\n');
    }
  } catch (error) {
    console.error('❌ 检查 users 表失败:', error.message);
  }

  console.log('✅ 验证完成！');
  console.log('\n📋 如果所有测试都通过，你可以开始使用头像上传功能了');
  console.log('\n💡 如有错误，请运行:');
  console.log('   verifySupabaseSetup.setup()  // 自动设置');
}

// 设置功能
verifySupabaseSetup.setup = async function() {
  const SETUP_SQL = `
-- 创建 avatars bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 创建 policies
DROP POLICY IF EXISTS "Allow public avatar uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public avatar viewing" ON storage.objects;

CREATE POLICY "Allow public avatar uploads"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "Allow public avatar viewing"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'avatars');
  `;

  console.log('📋 请复制以下 SQL 到 Supabase SQL Editor 执行:\n');
  console.log(SETUP_SQL);

  // 打开 Supabase Dashboard
  window.open('https://rirsxliydmstjqzgpkpk.supabase.co', '_blank');
};

// 运行验证
verifySupabaseSetup();

// 导出到全局
window.verifySupabaseSetup = verifySupabaseSetup;
window.supabaseVerify = verifySupabaseSetup;

console.log('\n💡 提示:');
console.log('- 运行 verifySupabaseSetup() 重新验证');
console.log('- 运行 verifySupabaseSetup.setup() 查看设置 SQL');
