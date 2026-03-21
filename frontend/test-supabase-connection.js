/**
 * Supabase 连接测试脚本
 * 测试从中国网络环境访问 Supabase 的连接速度和稳定性
 */

const { createClient } = require('@supabase/supabase-js');

// 从环境变量读取配置
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ 错误：未找到 Supabase 配置');
  console.error('请确保 .env.local 文件存在并包含正确的配置');
  process.exit(1);
}

console.log('🔍 Supabase 连接测试');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(`📍 项目 URL: ${supabaseUrl}`);
console.log(`🔑 API Key: ${supabaseKey.substring(0, 20)}...`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// 创建 Supabase 客户端
const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
  console.log('⏳ 测试 1: 基础连接测试...');
  const start1 = Date.now();

  try {
    // 测试基础 REST API 连接
    const { data, error } = await supabase
      .from('_test_table_that_does_not_exist')
      .select('*')
      .limit(1);

    const latency1 = Date.now() - start1;

    // 即使表不存在，只要能连接就算成功
    if (error && error.code !== 'PGRST116') {
      // PGRST116 是 "table not found" 错误，这是预期的
      console.log(`❌ 连接失败: ${error.message}`);
      console.log(`   延迟: ${latency1}ms\n`);
    } else {
      console.log(`✅ 连接成功！`);
      console.log(`   延迟: ${latency1}ms`);

      // 评估延迟
      if (latency1 < 200) {
        console.log(`   评价: 🚀 优秀 (< 200ms)`);
      } else if (latency1 < 500) {
        console.log(`   评价: ✅ 良好 (200-500ms)`);
      } else if (latency1 < 1000) {
        console.log(`   评价: ⚠️  一般 (500-1000ms)`);
      } else {
        console.log(`   评价: 🐌 较慢 (> 1000ms)`);
      }
      console.log();
    }
  } catch (err) {
    const latency1 = Date.now() - start1;
    console.log(`❌ 连接异常: ${err.message}`);
    console.log(`   延迟: ${latency1}ms\n`);
  }

  // 测试多次请求的稳定性
  console.log('⏳ 测试 2: 连续请求稳定性测试（5次）...');
  const latencies = [];

  for (let i = 0; i < 5; i++) {
    const start = Date.now();
    try {
      await supabase.from('_test').select('*').limit(1);
      const latency = Date.now() - start;
      latencies.push(latency);
      console.log(`   请求 ${i + 1}: ${latency}ms`);
    } catch (err) {
      console.log(`   请求 ${i + 1}: 失败`);
    }
  }

  if (latencies.length > 0) {
    const avgLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
    const minLatency = Math.min(...latencies);
    const maxLatency = Math.max(...latencies);

    console.log(`\n📊 统计结果:`);
    console.log(`   平均延迟: ${avgLatency}ms`);
    console.log(`   最小延迟: ${minLatency}ms`);
    console.log(`   最大延迟: ${maxLatency}ms`);
    console.log(`   稳定性: ${maxLatency - minLatency < 200 ? '✅ 稳定' : '⚠️  波动较大'}`);
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ 测试完成！');
  console.log('\n💡 建议:');

  const avgLatency = latencies.length > 0
    ? latencies.reduce((a, b) => a + b, 0) / latencies.length
    : 0;

  if (avgLatency < 300) {
    console.log('   ✅ 连接速度良好，可以直接使用');
  } else if (avgLatency < 800) {
    console.log('   ⚠️  连接速度一般，建议开发时使用代理');
    console.log('   💡 生产环境可考虑使用 CDN 或 Cloudflare Workers 优化');
  } else {
    console.log('   ❌ 连接速度较慢，强烈建议：');
    console.log('   1. 开发时使用代理');
    console.log('   2. 生产环境使用 Cloudflare Workers 做中转');
    console.log('   3. 或考虑切换到 PocketBase 自建方案');
  }

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// 运行测试
testConnection().catch(console.error);
