/**
 * 测试激活码状态
 * 用于调试激活问题
 */

const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: './frontend/.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ 缺少 Supabase 环境变量')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function testLicense(code) {
  console.log(`\n🔍 测试激活码: ${code}`)
  console.log('='.repeat(50))

  try {
    // 1. 检查激活码是否存在
    const { data, error } = await supabase
      .from('licenses')
      .select('*')
      .eq('code', code)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        console.log('❌ 激活码不存在')
        return
      }
      throw error
    }

    console.log('✅ 激活码存在')
    console.log('📋 激活码信息:')
    console.log(`   - ID: ${data.id}`)
    console.log(`   - Code: ${data.code}`)
    console.log(`   - User ID: ${data.user_id || '(未使用)'}`)
    console.log(`   - Is Active: ${data.is_active}`)
    console.log(`   - Created At: ${data.created_at}`)
    console.log(`   - Used At: ${data.used_at || '(未使用)'}`)

    // 2. 判断状态
    if (data.user_id) {
      console.log('\n⚠️  激活码已被使用')
    } else if (!data.is_active) {
      console.log('\n⚠️  激活码已失效')
    } else {
      console.log('\n✅ 激活码可用')
    }

  } catch (err) {
    console.error('❌ 查询失败:', err.message)
  }
}

// 测试所有激活码
async function testAllLicenses() {
  const testCodes = [
    'DADLEARN-329JFLMG',
    'DADLEARN-AM6Z3GF7',
    'DADLEARN-EK624C6H',
  ]

  for (const code of testCodes) {
    await testLicense(code)
  }

  console.log('\n' + '='.repeat(50))
  console.log('测试完成')
}

testAllLicenses()
