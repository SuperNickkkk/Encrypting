#!/usr/bin/env node

/**
 * 临时账号诊断工具
 * 在浏览器控制台运行此脚本
 */

console.log('=== 🔍 临时账号诊断 ===\n');

// 1. 检查当前用户
console.log('1️⃣ 检查当前用户状态...\n');
const userJson = localStorage.getItem('eng-typing-current-user');

if (!userJson) {
  console.log('❌ 未登录');
  console.log('\n这意味着：');
  console.log('  - 你还没有创建账号');
  console.log('  - 系统会在首次使用时自动创建账号\n');
  console.log('💡 建议：访问 http://localhost:3000/onboarding 创建账号\n');
} else {
  const user = JSON.parse(userJson);
  console.log('✅ 已找到用户信息');
  console.log('  用户名:', user.username);
  console.log('  用户ID:', user.id);
  console.log('  创建时间:', user.createdAt);

  const isTempUser = user.id.startsWith('temp-');
  console.log('  账号类型:', isTempUser ? '🔴 临时账号' : '✅ 正式账号');

  if (isTempUser) {
    console.log('\n⚠️  你当前是临时账号！\n');
    console.log('🔍 为什么会有临时账号？\n');
    console.log('临时账号是系统的"保护机制"，在以下情况自动创建：\n');
    console.log('1. ❌ Supabase连接失败');
    console.log('   - 网络问题');
    console.log('   - Supabase配置缺失');
    console.log('   - 服务器不可用');
    console.log('   - 环境变量未设置');
    console.log('   - API密钥无效\n');

    console.log('2. 🛡️ 作为降级方案');
    console.log('   - 确保应用仍可使用');
    console.log('   - 数据保存在本地浏览器');
    console.log('   - 不影响核心功能\n');

    console.log('3. 🔄 首次使用时的自动创建');
    console.log('   - 正式账号创建失败时');
    console.log('   - 作为fallback机制\n');

    console.log('📋 临时账号的限制：\n');
    console.log('  ❌ 数据不会同步到云端');
    console.log('  ❌ 无法跨设备访问');
    console.log('  ❌ 清除浏览器数据会丢失所有进度');
    console.log('  ✅ 本地功能完全正常\n');

    console.log('💡 如何切换到正式账号？\n');
    console.log('方案1: 创建新账号（推荐）');
    console.log('  1. 访问: http://localhost:3000/settings/profile');
    console.log('  2. 点击"🚪 退出登录"');
    console.log('  3. 在引导页面创建新账号');
    console.log('  4. 系统会自动创建Supabase账号\n');

    console.log('方案2: 迁移现有数据');
    console.log('  （需要手动实现）\n');

    console.log('🔍 如何检查问题原因？\n');
    console.log('检查Supabase配置：');
    console.log('  1. 打开 .env.local 文件');
    console.log('  2. 检查是否有以下变量：');
    console.log('     NEXT_PUBLIC_SUPABASE_URL');
    console.log('     NEXT_PUBLIC_SUPABASE_ANON_KEY');
    console.log('     NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY\n');
    console.log('  3. 如果缺失，从 Supabase Dashboard 获取\n');
    console.log('检查网络连接：');
    console.log('  - 尝试访问 https://supabase.com');
    console.log('  - 检查能否登录 Supabase Dashboard\n');
  } else {
    console.log('\n✅ 你已经是正式账号！');
    console.log('\n📊 正式账号功能：');
    console.log('  ✅ 数据自动同步到云端');
    console.log('  ✅ 跨设备访问');
    console.log('  ✅ 数据永久保存\n');
    console.log('📝 下一步：');
    console.log('  1. 刷新页面（Cmd+R）');
    console.log('  2. 查看控制台是否有"开始从云端加载数据..."日志');
    console.log('  3. 访问 /progress 查看同步指示器');
  }
}

console.log('\n=== 🎯 快速解决方案 ===\n');
console.log('如果你想立即测试云端同步功能：\n');

console.log('选项A: 创建新账号（推荐）');
console.log('  1. 访问: http://localhost:3000/settings/profile');
console.log('  2. 点击"🚪 退出登录"');
console.log('  3. 按引导创建账号');
console.log('  4. 完成后刷新页面\n');

console.log('选项B: 检查Supabase配置');
console.log('  1. 打开项目根目录的 .env.local 文件');
console.log('  2. 确保有Supabase配置');
console.log('  3. 重启开发服务器\n');

console.log('选项C: 手动创建Supabase用户');
console.log('  如果Supabase配置正确，可以手动在控制台运行：\n');
console.log('  fetch("/api/create-user", {');
console.log('    method: "POST",');
console.log('    headers: {"Content-Type": "application/json"},');
console.log('    body: JSON.stringify({');
console.log('      username: "正式用户",');
console.log('      age: 6,');
console.log('      gender: "male"');
console.log('    })');
console.log('  }).then(r => r.json())');
console.log('    .then(data => {');
console.log('      localStorage.setItem("eng-typing-current-user",');
console.log('        JSON.stringify(data.user)');
console.log('      location.reload();');
console.log('    });\n');

console.log('====================================\n');
