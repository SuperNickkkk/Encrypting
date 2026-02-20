# 数据同步功能测试指南

## 测试前准备

### 1. 确认服务器运行
```bash
# 确认看到这个输出
✓ Ready in X ms
```

### 2. 打开浏览器
访问: http://localhost:3000/

---

## 测试1: 同步状态指示器 ⭐⭐⭐⭐⭐

### 步骤

1. **访问进度页面**
   - 点击"📊 我的进度"
   - 看右上角是否有同步指示器

2. **检查状态显示**
   应该看到类似这样的指示器：
   ```
   ☁️ 未同步  [立即同步]
   或
   ☁️ 5分钟前  [立即同步]
   ```

3. **点击"立即同步"按钮**
   - 按钮文字变为"同步中..."
   - 图标开始旋转（🔄）
   - 背景变为黄色

4. **等待完成**
   - 状态变为"✅ 已同步"
   - 背景变为绿色
   - 3秒后自动隐藏

**✅ 通过标准**:
- [ ] 指示器显示在页面右上角
- [ ] 点击按钮后状态变为"同步中"
- [ ] 完成后显示"已同步"
- [ ] 3秒后自动消失

---

## 测试2: 自动云端数据加载 ⭐⭐⭐⭐⭐

### 步骤

1. **打开浏览器控制台**
   - 按 F12 或 Cmd+Option+I
   - 切换到 "Console" 标签

2. **刷新页面**
   - 按 Cmd+R 或 F5
   - 观察控制台输出

3. **检查日志输出**
   应该看到：
   ```
   🔄 开始从云端加载数据...
   ✅ 云端数据加载成功
   ```

4. **检查localStorage**
   在控制台中运行：
   ```javascript
   const storage = localStorage.getItem('eng-typing-progress');
   const data = JSON.parse(storage);
   console.log('同步状态:', data.state.syncStatus);
   console.log('最后同步:', data.state.lastSyncTime ? new Date(data.state.lastSyncTime) : '未同步');
   ```

**✅ 通过标准**:
- [ ] 控制台显示"开始从云端加载数据..."
- [ ] 控制台显示"云端数据加载成功"或"加载失败"（正常）
- [ ] 没有阻止页面正常显示
- [ ] 如果有云端数据，数据已合并

---

## 测试3: 手动同步到云端 ⭐⭐⭐⭐

### 步骤

1. **完成一个单词**
   - 点击"🎯 开始学习"
   - 练习一个单词并完成

2. **访问设置页面**
   - 点击"⚙️ 设置"
   - 或直接访问: http://localhost:3000/settings/profile

3. **找到数据管理区域**
   应该看到：
   ```
   📤 导出我的数据
   ☁️ 立即同步到云端  ← 点击这个
   📥 从云端恢复数据
   🚪 退出登录
   ```

4. **点击"☁️ 立即同步到云端"**
   - 按钮右侧显示旋转的🔄
   - 等待3-5秒

5. **检查结果**
   应该弹出提示：
   ```
   ✅ 数据同步成功！
   ```

6. **验证数据已上传到Supabase**
   - 打开 Supabase Dashboard: https://supabase.com/dashboard
   - 选择你的项目
   - 点击 "Table Editor"
   - 打开 `word_progress` 表
   - 应该能看到你刚练习的单词数据

**✅ 通过标准**:
- [ ] 点击按钮后显示加载状态
- [ ] 弹出"同步成功"提示
- [ ] Supabase中有数据记录
- [ ] 数据字段完整（attempts, correct_count等）

---

## 测试4: 从云端恢复数据 ⭐⭐⭐⭐

### 准备工作

**重要**: 为了测试这个功能，我们需要模拟数据冲突

1. **记录当前数据**
   在控制台运行：
   ```javascript
   const storage = localStorage.getItem('eng-typing-progress');
   const data = JSON.parse(storage);
   const wordCount = data.state.words.filter(w => w.mastery.attempts > 0).length;
   console.log('当前已练习单词数:', wordCount);
   ```

2. **清除本地数据（模拟换设备）**
   在控制台运行：
   ```javascript
   // 只清除掌握度，保留单词定义
   const storage = localStorage.getItem('eng-typing-progress');
   const data = JSON.parse(storage);

   // 重置所有单词的掌握度
   data.state.words = data.state.words.map(word => ({
     ...word,
     mastery: {
       attempts: 0,
       correctCount: 0,
       averageTime: null,
       lastAttempt: null,
       difficultyLevel: word.difficultyLevel,
       nextReview: null,
       easeFactor: 2.5,
       interval: 0,
     }
   }));

   // 保存
   localStorage.setItem('eng-typing-progress', JSON.stringify(data));

   console.log('✅ 本地数据已清除');
   ```

3. **刷新页面**
   - 按 Cmd+R 或 F5
   - 观察"总单词数"和"已掌握"应该变为0

### 恢复测试

4. **访问设置页面**
   - 点击"⚙️ 设置"

5. **点击"📥 从云端恢复数据"**
   - 弹出确认对话框：
     ```
     确定要从云端恢复数据吗？

     这将使用云端数据覆盖本地数据，请确保云端数据是最新的。
     ```

6. **点击"确定"**
   - 按钮右侧显示旋转的🔄
   - 等待3-5秒

7. **检查结果**
   - 弹出提示："✅ 数据恢复成功！页面将重新加载。"
   - 页面自动刷新
   - 数据已恢复

8. **验证恢复成功**
   - 检查"总单词数"和"已掌握"是否恢复
   - 在控制台运行：
     ```javascript
     const storage = localStorage.getItem('eng-typing-progress');
     const data = JSON.parse(storage);
     const practicedWords = data.state.words.filter(w => w.mastery.attempts > 0);
     console.log('已练习单词数:', practicedWords.length);
     practicedWords.forEach(w => {
       console.log(`- ${w.word}: ${w.mastery.attempts}次尝试`);
     });
     ```

**✅ 通过标准**:
- [ ] 清除数据后"总单词数"变为0
- [ ] 点击"恢复数据"后弹出确认对话框
- [ ] 确认后显示加载状态
- [ ] 页面自动刷新
- [ ] 数据已恢复（单词数恢复）

---

## 测试5: 智能数据合并 ⭐⭐⭐⭐

### 目的
验证本地和云端数据不同时，系统会保留较新的数据

### 步骤

1. **记录当前单词数据**
   在控制台运行：
   ```javascript
   const storage = localStorage.getItem('eng-typing-progress');
   const data = JSON.parse(storage);
   const firstWord = data.state.words.find(w => w.mastery.attempts > 0);
   if (firstWord) {
     console.log('单词:', firstWord.word);
     console.log('尝试次数:', firstWord.mastery.attempts);
     console.log('最后练习:', firstWord.mastery.lastAttempt);
   }
   ```

2. **修改本地数据（模拟冲突）**
   ```javascript
   const storage = localStorage.getItem('eng-typing-progress');
   const data = JSON.parse(storage);

   // 找一个有练习记录的单词
   const word = data.state.words.find(w => w.mastery.attempts > 0);
   if (word) {
     // 修改本地数据（让本地数据更新）
     word.mastery.attempts += 10;
     word.mastery.lastAttempt = new Date().toISOString();

     localStorage.setItem('eng-typing-progress', JSON.stringify(data));
     console.log(`✅ 本地${word.word}已更新: ${word.mastery.attempts}次尝试`);
   }
   ```

3. **点击"立即同步到云端"**
   - 将本地更新的数据上传

4. **再次修改本地数据**
   ```javascript
   const storage = localStorage.getItem('eng-typing-progress');
   const data = JSON.parse(storage);

   const word = data.state.words.find(w => w.mastery.attempts > 0);
   if (word) {
     // 修改本地数据（让本地数据更旧）
     word.mastery.attempts += 5;
     const oldDate = new Date();
     oldDate.setHours(oldDate.getHours() - 24); // 1天前
     word.mastery.lastAttempt = oldDate.toISOString();

     localStorage.setItem('eng-typing-progress', JSON.stringify(data));
     console.log(`✅ 本地${word.word}已设置为旧时间`);
   }
   ```

5. **点击"📥 从云端恢复数据"**
   - 系统会比较本地和云端的时间戳
   - 应该使用云端较新的数据

6. **验证合并结果**
   ```javascript
   const storage = localStorage.getItem('eng-typing-progress');
   const data = JSON.parse(storage);
   const word = data.state.words.find(w => w.mastery.attempts > 0);
   console.log('合并后的数据:', {
     单词: word.word,
     尝试: word.mastery.attempts,
     最后练习: word.mastery.lastAttempt
   });
   ```

**✅ 通过标准**:
- [ ] 系统能够识别哪个数据更新
- [ ] 使用较新的数据
- [ ] 不会丢失数据

---

## 测试6: 错误处理 ⭐⭐⭐

### 测试网络断开情况

1. **打开Network标签**
   - 按F12
   - 切换到"Network"标签

2. **模拟离线**
   - 勾选"Offline"复选框
   - 或者断开网络连接

3. **尝试同步**
   - 点击"立即同步到云端"
   - 应该看到"同步失败"状态
   - 右上角显示"❌ 同步失败"

4. **恢复在线**
   - 取消"Offline"复选框
   - 或重新连接网络

5. **重试同步**
   - 点击"立即同步"
   - 应该成功

**✅ 通过标准**:
- [ ] 离线时同步失败
- [ ] 显示错误状态
- [ ] 不影响页面其他功能
- [ ] 恢复在线后可以重试

---

## 测试7: 临时用户测试 ⭐⭐⭐

### 步骤

1. **创建临时用户**
   在控制台运行：
   ```javascript
   localStorage.setItem('eng-typing-current-user', JSON.stringify({
     id: 'temp-test-123',
     username: '临时测试用户',
     createdAt: new Date().toISOString()
   }));
   ```

2. **刷新页面**
   - 应该能正常使用

3. **检查控制台**
   - 不应该有"开始从云端加载数据..."的日志
   - 临时用户不会触发云端加载

4. **点击"立即同步"**
   - 应该什么也不会发生（静默跳过）

5. **恢复正式用户**
   - 在设置页面选择正式用户登录
   - 或在控制台删除临时用户：
     ```javascript
     localStorage.removeItem('eng-typing-current-user');
     ```

**✅ 通过标准**:
- [ ] 临时用户能正常使用
- [ ] 不会尝试同步到云端
- [ ] 没有错误提示

---

## 快速验证清单

### 最小验证（2分钟）

- [ ] **进度页面有同步指示器**
  访问 http://localhost:3000/progress
  看右上角是否有 ☁️ 图标

- [ ] **点击同步按钮有反应**
  点击"立即同步"
  应该看到状态变化

- [ ] **设置页面有新按钮**
  访问 http://localhost:3000/settings/profile
  应该看到"☁️ 立即同步到云端"和"📥 从云端恢复数据"按钮

### 完整验证（10分钟）

- [ ] 同步状态指示器正常
- [ ] 自动云端加载触发
- [ ] 手动同步成功
- [ ] 数据恢复成功
- [ ] 智能合并工作
- [ ] 错误处理正常
- [ ] 临时用户跳过

---

## 调试技巧

### 查看详细日志

在控制台运行：
```javascript
// 查看所有存储
Object.keys(localStorage).forEach(key => {
  console.log(key, localStorage.getItem(key).substring(0, 50));
});

// 查看同步状态
const storage = localStorage.getItem('eng-typing-progress');
const data = JSON.parse(storage);
console.table({
  同步状态: data.state.syncStatus,
  最后同步: data.state.lastSyncTime ? new Date(data.state.lastSyncTime).toLocaleString() : '无',
  同步错误: data.state.syncError || '无',
});

// 查看已练习单词
const words = data.state.words.filter(w => w.mastery.attempts > 0);
console.log(`已练习 ${words.length} 个单词`);
words.slice(0, 5).forEach(w => {
  console.log(`- ${w.word}: ${w.mastery.attempts}次尝试, ${w.mastery.correctCount}次正确`);
});
```

### 重置所有数据

如果需要完全重新开始：
```javascript
// ⚠️ 警告：会删除所有本地数据
localStorage.clear();
location.reload();
```

---

## 常见问题排查

### Q: 同步指示器不显示

**检查**:
1. 是否在正确的页面（/progress）
2. 是否已登录
3. 刷新页面重试

### Q: 自动加载不触发

**检查**:
1. 是否是临时用户（temp-*）
2. 控制台是否有错误
3. 网络连接是否正常

### Q: 同步一直显示"同步中"

**解决**:
1. 刷新页面
2. 检查Network标签是否有请求
3. 可能是Supabase连接问题

### Q: 数据没有上传到Supabase

**检查**:
1. Supabase Dashboard中查看表是否有数据
2. 检查RLS策略是否正确
3. 查看Network标签的请求payload

---

## 测试完成标准

### 核心功能（必须全部通过）
- ✅ 同步指示器显示正常
- ✅ 点击同步按钮有反应
- ✅ 同步成功/失败有明确反馈
- ✅ 设置页面有新按钮

### 高级功能（建议测试）
- ✅ 自动云端加载触发
- ✅ 数据恢复功能工作
- ✅ 智能合并保留新数据
- ✅ 错误处理不中断应用

---

## 测试报告模板

完成测试后，可以记录结果：

```
测试日期: ____________
测试人: ____________

核心功能:
☐ 同步指示器显示正常     ____________
☐ 点击同步有反应         ____________
☐ 同步成功有提示         ____________
☐ 设置页面有新按钮       ____________

高级功能:
☐ 自动加载触发           ____________
☐ 数据恢复成功           ____________
☐ 智能合并工作           ____________
☐ 错误处理正常           ____________

总体评价: ⭐⭐⭐⭐⭐
遇到的问题: ____________
改进建议: ____________
```

---

**开始测试吧！** 🚀

如果遇到任何问题，请查看控制台日志，并记录错误信息。
