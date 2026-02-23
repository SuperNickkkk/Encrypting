/**
 * 卡密生成和管理工具
 *
 * 使用方法:
 *   node scripts/manage-licenses.mjs generate 10    # 生成10个激活码
 *   node scripts/manage-licenses.mjs list            # 列出所有激活码
 *   node scripts/manage-licenses.mjs reset DADLEARN-TEST001  # 重置激活码
 */

import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// 加载环境变量
config({ path: resolve(process.cwd(), '.env.local') })
config({ path: resolve(process.cwd(), '.env') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ 错误: 缺少 Supabase 配置')
  console.error('请确保 .env.local 中包含:')
  console.error('  NEXT_PUBLIC_SUPABASE_URL=...')
  console.error('  SUPABASE_SERVICE_ROLE_KEY=... (或 NEXT_PUBLIC_SUPABASE_ANON_KEY)')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

/**
 * 生成随机激活码
 */
function generateLicenseCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return `DADLEARN-${code}`
}

/**
 * 生成激活码
 */
async function generateLicenses(count = 10) {
  console.log(`\n📝 正在生成 ${count} 个激活码...\n`)

  const licenses = []
  for (let i = 0; i < count; i++) {
    const code = generateLicenseCode()
    licenses.push({
      code,
      is_active: true,
      metadata: { batch: `batch-${Date.now()}`, type: 'generated' },
    })
  }

  const { data, error } = await supabase
    .from('licenses')
    .insert(licenses)
    .select()

  if (error) {
    console.error('❌ 生成失败:', error.message)
    process.exit(1)
  }

  console.log(`✅ 成功生成 ${data.length} 个激活码:\n`)
  data.forEach((license, index) => {
    console.log(`  ${index + 1}. ${license.code}`)
  })
  console.log(`\n💡 提示: 可以使用以下命令查看所有激活码:`)
  console.log(`   node scripts/manage-licenses.mjs list\n`)
}

/**
 * 列出所有激活码
 */
async function listLicenses() {
  console.log('\n📋 激活码列表:\n')

  const { data, error } = await supabase
    .from('licenses')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    console.error('❌ 查询失败:', error.message)
    process.exit(1)
  }

  if (!data || data.length === 0) {
    console.log('  没有找到激活码\n')
    return
  }

  let unusedCount = 0
  let usedCount = 0

  console.log('  激活码                              状态          用户ID                    使用时间')
  console.log('  ' + '─'.repeat(90))

  data.forEach((license) => {
    const status = license.user_id
      ? '❌ 已使用'
      : '✅ 未使用'
    const userId = license.user_id || '-'
    const usedAt = license.used_at ? new Date(license.used_at).toLocaleString('zh-CN') : '-'

    console.log(
      `  ${license.code.padEnd(35)} ${status.padEnd(12)} ${userId.substring(0, 25).padEnd(25)} ${usedAt}`
    )

    if (license.user_id) {
      usedCount++
    } else {
      unusedCount++
    }
  })

  console.log('  ' + '─'.repeat(90))
  console.log(`  总计: ${data.length} | 未使用: ${unusedCount} | 已使用: ${usedCount}\n`)

  // 只显示未使用的激活码（方便复制）
  const unusedLicenses = data.filter((l) => !l.user_id)
  if (unusedLicenses.length > 0) {
    console.log('📋 未使用的激活码（可直接复制）:\n')
    unusedLicenses.forEach((license) => {
      console.log(`  ${license.code}`)
    })
    console.log()
  }
}

/**
 * 重置激活码（清除用户关联）
 */
async function resetLicense(code) {
  console.log(`\n🔄 正在重置激活码: ${code}\n`)

  const { data, error } = await supabase
    .from('licenses')
    .update({
      user_id: null,
      used_at: null,
    })
    .eq('code', code.toUpperCase())
    .select()

  if (error) {
    console.error('❌ 重置失败:', error.message)
    process.exit(1)
  }

  if (!data || data.length === 0) {
    console.log(`  ⚠️  未找到激活码: ${code}\n`)
    return
  }

  console.log(`✅ 激活码已重置:\n`)
  console.log(`  激活码: ${data[0].code}`)
  console.log(`  状态: ✅ 未使用`)
  console.log(`  现在可以重新使用该激活码\n`)
}

/**
 * 删除激活码
 */
async function deleteLicense(code) {
  console.log(`\n🗑️  正在删除激活码: ${code}\n`)

  const { error } = await supabase
    .from('licenses')
    .delete()
    .eq('code', code.toUpperCase())

  if (error) {
    console.error('❌ 删除失败:', error.message)
    process.exit(1)
  }

  console.log(`✅ 激活码已删除: ${code}\n`)
}

/**
 * 显示统计信息
 */
async function showStats() {
  console.log('\n📊 激活码统计:\n')

  const { data, error } = await supabase
    .from('licenses')
    .select('*')

  if (error) {
    console.error('❌ 查询失败:', error.message)
    process.exit(1)
  }

  const total = data?.length || 0
  const active = data?.filter((l) => l.is_active).length || 0
  const unused = data?.filter((l) => !l.user_id && l.is_active).length || 0
  const used = data?.filter((l) => l.user_id).length || 0

  console.log(`  总计:     ${total}`)
  console.log(`  有效:     ${active}`)
  console.log(`  未使用:   ${unused}`)
  console.log(`  已使用:   ${used}\n`)
}

// 主函数
async function main() {
  const command = process.argv[2]
  const arg = process.argv[3]

  switch (command) {
    case 'generate':
      const count = parseInt(arg) || 10
      await generateLicenses(count)
      break

    case 'list':
      await listLicenses()
      break

    case 'reset':
      if (!arg) {
        console.error('❌ 请指定要重置的激活码')
        console.error('   用法: node scripts/manage-licenses.mjs reset DADLEARN-TEST001')
        process.exit(1)
      }
      await resetLicense(arg)
      break

    case 'delete':
      if (!arg) {
        console.error('❌ 请指定要删除的激活码')
        console.error('   用法: node scripts/manage-licenses.mjs delete DADLEARN-TEST001')
        process.exit(1)
      }
      await deleteLicense(arg)
      break

    case 'stats':
      await showStats()
      break

    default:
      console.log(`
📦 卡密管理工具

用法:
  node scripts/manage-licenses.mjs generate [数量]    生成激活码（默认10个）
  node scripts/manage-licenses.mjs list               列出所有激活码
  node scripts/manage-licenses.mjs reset <激活码>      重置激活码（清除用户）
  node scripts/manage-licenses.mjs delete <激活码>     删除激活码
  node scripts/manage-licenses.mjs stats              显示统计信息

示例:
  node scripts/manage-licenses.mjs generate 10
  node scripts/manage-licenses.mjs list
  node scripts/manage-licenses.mjs reset DADLEARN-TEST001
      `)
  }
}

main().catch(console.error)
