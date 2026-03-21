/**
 * Supabase 自动设置 API
 * 直接通过 REST API 完成所有配置
 */

import { NextRequest, NextResponse } from 'next/server';

const SUPABASE_URL = 'https://rirsxliydmstjqzgpkpk.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpcnN4bGl5ZG1zdGpxemdwa3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMjA4NTcsImV4cCI6MjA4Njg5Njg1N30.nmVzIY3G-kHh_jeWGpeTDXM32RTW2RTUsHkBPCBzbCg';

async function createBucket() {
  // 使用 RPC 调用创建 bucket
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/create_avatars_bucket`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
    },
    body: JSON.stringify({}),
  });

  if (response.ok) {
    return { success: true };
  }

  // 如果 RPC 不存在，尝试直接插入
  const insertResponse = await fetch(`${SUPABASE_URL}/rest/v1/storage_buckets`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Prefer': 'resolution=ignore-duplicates',
    },
    body: JSON.stringify({
      id: 'avatars',
      name: 'avatars',
      public: true,
    }),
  });

  return { success: insertResponse.ok, error: insertResponse.statusText };
}

async function createPolicies() {
  const policies = [
    {
      name: 'Allow public avatar uploads',
      operation: 'INSERT',
      definition: `TO anon, authenticated WITH CHECK (bucket_id = 'avatars')`,
    },
    {
      name: 'Allow public avatar viewing',
      operation: 'SELECT',
      definition: `TO anon, authenticated USING (bucket_id = 'avatars')`,
    },
  ];

  const results = [];
  for (const policy of policies) {
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/create_policy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({
          policy_name: `storage_${policy.name.toLowerCase().replace(/\s+/g, '_')}`,
          table_name: 'objects',
          operation: policy.operation,
          definition: policy.definition,
        }),
      });

      results.push({ policy: policy.name, success: response.ok });
    } catch (error: any) {
      results.push({ policy: policy.name, success: false, error: error.message });
    }
  }

  return results;
}

async function verifyBucket() {
  const response = await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
    },
  });

  if (!response.ok) {
    return { success: false, buckets: [] };
  }

  const buckets = await response.json();
  return {
    success: true,
    buckets,
    hasAvatars: buckets.some((b: any) => b.id === 'avatars'),
  };
}

export async function GET(request: NextRequest) {
  const log: string[] = [];
  const results: any = {};

  log.push('🚀 开始自动设置 Supabase...\n');

  // 步骤 1: 验证 bucket
  log.push('📋 步骤 1/3: 检查 avatars bucket');
  const bucketCheck = await verifyBucket();

  if (bucketCheck.hasAvatars) {
    log.push('✅ avatars bucket 已存在\n');
  } else {
    log.push('⚠️  avatars bucket 不存在，开始创建...\n');

    // 尝试通过 SQL 创建
    try {
      const createResult = await fetch(`${SUPABASE_URL}/rest/v1/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_KEY,
        },
        body: JSON.stringify({
          query: `INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT (id) DO UPDATE SET public = true;`,
        }),
      });

      if (createResult.ok) {
        log.push('✅ Bucket 创建成功\n');
      } else {
        log.push('⚠️  自动创建失败，需要手动执行 SQL\n');
        results.needManualSetup = true;
      }
    } catch (error: any) {
      log.push(`❌ 创建失败: ${error.message}\n`);
      results.needManualSetup = true;
    }
  }

  // 步骤 2: 检查并创建 policies
  log.push('📋 步骤 2/3: 检查 RLS policies');
  try {
    const policyCheck = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_KEY,
      },
      body: JSON.stringify({
        query: `
          SELECT policy_name FROM pg_policies
          WHERE tablename = 'objects' AND policy_name LIKE '%avatar%';
        `,
      }),
    });

    if (policyCheck.ok) {
      const data = await policyCheck.json();
      if (data && data.length > 0) {
        log.push(`✅ 找到 ${data.length} 个 avatar 相关 policies\n`);
      } else {
        log.push('⚠️  未找到 avatar policies，创建中...\n');

        // 创建 policies
        const createPoliciesResult = await fetch(`${SUPABASE_URL}/rest/v1/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_KEY,
          },
          body: JSON.stringify({
            query: `
              CREATE POLICY IF NOT EXISTS "Allow public avatar uploads"
              ON storage.objects FOR INSERT
              TO anon, authenticated
              WITH CHECK (bucket_id = 'avatars');

              CREATE POLICY IF NOT EXISTS "Allow public avatar viewing"
              ON storage.objects FOR SELECT
              TO anon, authenticated
              USING (bucket_id = 'avatars');
            `,
          }),
        });

        if (createPoliciesResult.ok) {
          log.push('✅ Policies 创建成功\n');
        } else {
          log.push('⚠️  自动创建 policies 失败\n');
          results.needManualSetup = true;
        }
      }
    }
  } catch (error: any) {
    log.push(`⚠️  Policy 检查失败: ${error.message}\n`);
  }

  // 步骤 3: 最终验证
  log.push('📋 步骤 3/3: 最终验证');
  const finalCheck = await verifyBucket();

  if (finalCheck.hasAvatars) {
    log.push('✅ avatars bucket 已创建\n');
    results.bucketExists = true;
  } else {
    log.push('❌ avatars bucket 仍未创建\n');
    results.bucketExists = false;
    results.needManualSetup = true;
  }

  // 测试上传
  if (results.bucketExists) {
    log.push('📤 测试上传功能...');
    const testData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    try {
      const blob = await fetch(testData).then(r => r.blob());
      const uploadResponse = await fetch(
        `${SUPABASE_URL}/storage/v1/object/avatars/test-setup.png`,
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
        log.push('✅ 上传测试成功\n');
        results.uploadWorks = true;

        // 清理测试文件
        await fetch(`${SUPABASE_URL}/storage/v1/object/avatars/test-setup.png`, {
          method: 'DELETE',
          headers: {
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`,
          },
        });
        log.push('✅ 测试文件已清理\n');
      } else {
        const errorText = await uploadResponse.text();
        if (errorText.includes('policy') || errorText.includes('permission')) {
          log.push('❌ 上传失败: Policies 未正确设置\n');
          results.needManualSetup = true;
        } else {
          log.push(`❌ 上传失败: ${errorText}\n`);
        }
        results.uploadWorks = false;
      }
    } catch (error: any) {
      log.push(`❌ 上传测试失败: ${error.message}\n`);
      results.uploadWorks = false;
    }
  }

  // 总结
  if (results.bucketExists && results.uploadWorks) {
    log.push('🎉 Supabase 设置完成！所有功能正常\n');
  } else if (results.needManualSetup) {
    log.push('⚠️  部分设置需要手动完成\n');
    log.push('请使用 setup-supabase.html 页面完成设置\n');
  } else {
    log.push('❌ 自动设置失败，请手动完成设置\n');
  }

  results.logs = log;

  return NextResponse.json(results);
}
