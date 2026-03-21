#!/usr/bin/env node

/**
 * 快速测试脚本 - 在浏览器控制台运行
 *
 * 用途：快速创建正式用户并测试云端同步功能
 */

console.log('=== 🧪 云端同步功能测试 ===\n');

// 1. 检查当前用户
console.log('1️⃣ 检查当前用户...');
const userJson = localStorage.getItem('eng-typing-current-user');
if (!userJson) {
  console.log('❌ 未登录');
  console.log('\n请先访问 http://localhost:3000/ 并登录/创建账号');
} else {
  const user = JSON.parse(userJson);
  console.log('当前用户:', user.username);
  console.log('用户ID:', user.id);
  console.log('是否为临时用户:', user.id.startsWith('temp-') ? '是' : '否');

  if (user.id.startsWith('temp-')) {
    console.log('\n⚠️  当前是临时用户，无法测试云端同步');
    console.log('\n请按以下步骤操作：\n');
    console.log('1. 访问 http://localhost:3000/settings/profile');
    console.log('2. 如果是临时用户，退出登录');
    console.log('3. 在引导页面创建正式账号');
    console.log('4. 创建后会自动创建 Supabase 账户');
    console.log('5. 刷新页面，就能看到"开始从云端加载数据..."日志\n');
  } else {
    console.log('\n✅ 是正式用户！');
    console.log('可以测试云端同步功能\n');

    // 2. 检查同步状态
    console.log('2️⃣ 检查同步状态...');
    const storage = localStorage.getItem('eng-typing-progress');
    if (storage) {
      const data = JSON.parse(storage);
      console.log('同步状态:', data.state.syncStatus);
      console.log('最后同步:', data.state.lastSyncTime
        ? new Date(data.state.lastSyncTime).toLocaleString()
        : '从未同步'
      );
    }

    // 3. 提供测试步骤
    console.log('\n3️⃣ 测试步骤：\n');
    console.log('A. 测试同步指示器：');
    console.log('   访问: http://localhost:3000/progress');
    console.log('   看右上角是否有 ☁️ 图标\n');

    console.log('B. 测试手动同步：');
    console.log('   1. 练习一个单词');
    console.log('   2. 访问: http://localhost:3000/settings/profile');
    console.log('   3. 点击"☁️ 立即同步到云端"');
    console.log('   4. 等待"✅ 数据同步成功！"提示\n');

    console.log('C. 验证 Supabase 数据：');
    console.log('   1. 访问: https://supabase.com/dashboard');
    console.log('   2. 选择项目 → Table Editor');
    console.log('   3. 打开 word_progress 表');
    console.log('   4. 应该能看到你练习的单词数据\n');
  }
}

console.log('=== 📋 快速验证清单 ===\n');
console.log('☐ 进度页面有同步指示器（右上角☁️图标）');
console.log('☐ 设置页面有"立即同步"和"从云端恢复"按钮');
console.log('☐ 练习单词后能手动同步到云端');
console.log('☐ Supabase的word_progress表中有数据');
console.log('\n完成以上测试，云端同步功能即验证成功！🎉');
