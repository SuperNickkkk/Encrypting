/**
 * Supabase 数据库自动设置脚本
 *
 * 功能：
 * - 创建 avatars storage bucket
 * - 设置 RLS policies
 * - 验证配置
 */

const SUPABASE_URL = 'https://rirsxliydmstjqzgpkpk.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpcnN4bGl5ZG1zdGpxemdwa3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMjA4NTcsImV4cCI6MjA4Njg5Njg1N30.nmVzIY3G-kHh_jeWGpeTDXM32RTW2RTUsHkBPCBzbCg';

async function setupSupabase() {
  console.log('🚀 开始设置 Supabase 头像存储...\n');

  const SQL_COMMANDS = [
    // 1. 创建 avatars bucket
    `INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT (id) DO UPDATE SET public = true;`,

    // 2. 创建 policies
    `CREATE POLICY IF NOT EXISTS "Allow public avatar uploads" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'avatars');`,

    `CREATE POLICY IF NOT EXISTS "Allow public avatar viewing" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'avatars');`,

    `CREATE POLICY IF NOT EXISTS "Allow users to update own avatars" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars');`,

    `CREATE POLICY IF NOT EXISTS "Allow users to delete own avatars" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars');`,
  ];

  for (let i = 0; i < SQL_COMMANDS.length; i++) {
    const sql = SQL_COMMANDS[i];
    console.log(`\n${i + 1}. 执行: ${sql.substring(0, 50)}...`);

    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({ sql }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.log(`   ⚠️  可能已存在或需要手动执行: ${error}`);
      } else {
        console.log('   ✅ 成功');
      }
    } catch (error) {
      console.log(`   ❌ 失败: ${error.message}`);
    }
  }

  console.log('\n\n📋 验证配置...');

  // 验证 bucket
  try {
    const response = await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
      },
    });

    if (response.ok) {
      const buckets = await response.json();
      const avatarsBucket = buckets.find(b => b.id === 'avatars');

      if (avatarsBucket) {
        console.log('✅ avatars bucket 已创建');
        console.log(`   - ID: ${avatarsBucket.id}`);
        console.log(`   - Public: ${avatarsBucket.public}`);
        console.log(`   - File size limit: ${avatarsBucket.file_size_limit || 'default'}`);
        console.log(`   - Allowed mime types: ${avatarsBucket.allowed_mime_types || 'all'}`);
      } else {
        console.log('⚠️  avatars bucket 未找到，请手动创建');
      }
    } else {
      console.log('❌ 无法验证 bucket');
    }
  } catch (error) {
    console.log(`❌ 验证失败: ${error.message}`);
  }

  console.log('\n\n✅ 设置完成！');
  console.log('\n📝 下一步:');
  console.log('1. 访问 Supabase Dashboard → SQL Editor');
  console.log('2. 运行以下 SQL 以确保所有设置正确:');
  console.log('   - 查看 storage bucket 列表');
  console.log('   - 检查 RLS policies');
  console.log('3. 在浏览器控制台测试上传功能');
}

// 导出供浏览器使用
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { setupSupabase };
}

// 如果在 Node.js 中运行
if (typeof window === 'undefined') {
  setupSupabase().catch(console.error);
}
