# 数据记录验证指南

## 快速验证步骤

### 方法1: 浏览器开发者工具验证

1. **打开练习页面**
   ```
   http://localhost:3000/practice
   ```

2. **完成一个单词**

3. **打开浏览器控制台** (F12 或 Cmd+Option+I)

4. **检查 localStorage**
   ```javascript
   // 在Console中运行
   const storage = localStorage.getItem('progress-storage');
   const data = JSON.parse(storage);
   console.log('State:', data);

   // 查看第一个单词的mastery数据
   console.log('First word mastery:', data.state.words[0].mastery);
   ```

5. **检查详细指标**
   ```javascript
   // 查看最近练习的单词的详细指标
   const words = data.state.words;
   const practicedWords = words.filter(w => w.mastery.lastDetailedMetrics);
   console.log('有详细指标的单词数:', practicedWords.length);
   console.log('最新详细指标:', practicedWords[practicedWords.length - 1]?.mastery.lastDetailedMetrics);
   ```

6. **检查网络请求**
   - 切换到 Network 标签
   - 查找 `word_progress` 的 upsert 请求
   - 点击查看请求 payload
   - 验证是否包含 `last_detailed_metrics`

### 方法2: Supabase Dashboard 验证

1. **登录 Supabase Dashboard**
   ```
   https://supabase.com/dashboard
   ```

2. **选择项目 → Table Editor**

3. **查询 word_progress 表**
   ```sql
   SELECT
     word_id,
     attempts,
     correct_count,
     average_time,
     difficulty_level,
     last_attempt,
     last_detailed_metrics
   FROM public.word_progress
   WHERE user_id = 'YOUR_USER_ID'
   ORDER BY last_attempt DESC
   LIMIT 5;
   ```

4. **验证详细指标字段**
   - 检查 `last_detailed_metrics` 是否不为 NULL
   - 点击查看 JSON 内容
   - 验证是否包含以下字段:
     - `totalDuration`
     - `firstKeyLatency`
     - `interKeyIntervals`
     - `consistency`
     - `backspaceCount`
     - `errorCount`

### 方法3: 使用验证脚本

创建 `/frontend/verify-data.html`:

```html
<!DOCTYPE html>
<html>
<head>
  <title>数据记录验证</title>
</head>
<body>
  <h1>数据记录验证工具</h1>
  <button onclick="verifyLocalStorage()">验证 localStorage</button>
  <button onclick="verifyDetailedMetrics()">验证详细指标</button>
  <button onclick="verifySyncHistory()">验证同步历史</button>
  <pre id="output"></pre>

  <script>
    const output = document.getElementById('output');

    function log(msg) {
      output.textContent += msg + '\n';
    }

    function verifyLocalStorage() {
      output.textContent = '';
      try {
        const storage = localStorage.getItem('progress-storage');
        if (!storage) {
          log('❌ 未找到 progress-storage');
          return;
        }

        const data = JSON.parse(storage);
        log('✅ localStorage 数据存在');
        log(`📊 总单词数: ${data.state.words.length}`);
        log(`📝 已练习单词数: ${data.state.words.filter(w => w.mastery.attempts > 0).length}`);
        log(`⭐ 已掌握单词数: ${data.state.userStats.masteredWords}`);
      } catch (e) {
        log(`❌ 错误: ${e.message}`);
      }
    }

    function verifyDetailedMetrics() {
      output.textContent = '';
      try {
        const storage = localStorage.getItem('progress-storage');
        if (!storage) {
          log('❌ 未找到 progress-storage');
          return;
        }

        const data = JSON.parse(storage);
        const practicedWords = data.state.words.filter(w => w.mastery.lastDetailedMetrics);

        log(`✅ 有详细指标的单词数: ${practicedWords.length}`);

        if (practicedWords.length > 0) {
          const latest = practicedWords[practicedWords.length - 1];
          const metrics = latest.mastery.lastDetailedMetrics;

          log('\n📊 最新详细指标:');
          log(`  单词: ${latest.word.word}`);
          log(`  总时长: ${metrics.totalDuration}秒`);
          log(`  首键延迟: ${metrics.firstKeyLatency}秒`);
          log(`  一致性: ${(metrics.consistency * 100).toFixed(1)}%`);
          log(`  回删次数: ${metrics.backspaceCount}`);
          log(`  错误次数: ${metrics.errorCount}`);
          log(`  按键间隔数: ${metrics.interKeyIntervals.length}`);
        } else {
          log('⚠️  还没有单词有详细指标');
          log('   请先完成一个单词的练习');
        }
      } catch (e) {
        log(`❌ 错误: ${e.message}`);
      }
    }

    function verifySyncHistory() {
      output.textContent = '';
      try {
        const storage = localStorage.getItem('progress-storage');
        if (!storage) {
          log('❌ 未找到 progress-storage');
          return;
        }

        const data = JSON.parse(storage);
        const wordsWithHistory = data.state.words.filter(
          w => w.mastery.consistencyHistory && w.mastery.consistencyHistory.length > 0
        );

        log(`✅ 有历史记录的单词数: ${wordsWithHistory.length}`);

        if (wordsWithHistory.length > 0) {
          const sample = wordsWithHistory[0];
          log('\n📈 示例历史记录:');
          log(`  单词: ${sample.word.word}`);
          log(`  一致性历史长度: ${sample.mastery.consistencyHistory.length}`);
          log(`  首键延迟历史长度: ${sample.mastery.firstKeyLatencyHistory?.length || 0}`);
          log(`  最近5次一致性: ${sample.mastery.consistencyHistory.slice(-5).map(v => (v*100).toFixed(1) + '%').join(', ')}`);
        }
      } catch (e) {
        log(`❌ 错误: ${e.message}`);
      }
    }
  </script>
</body>
</html>
```

访问: `http://localhost:3000/verify-data.html`

---

## 数据完整性检查清单

### 核心数据 ✅

- [x] **单词掌握度数据**
  - [x] attempts (尝试次数)
  - [x] correctCount (正确次数)
  - [x] averageTime (平均时间)
  - [x] lastAttempt (最后练习时间)
  - [x] difficultyLevel (难度等级)
  - [x] nextReview (下次复习时间)
  - [x] easeFactor (容易度系数)
  - [x] interval (间隔天数)

- [x] **详细打字指标** (lastDetailedMetrics)
  - [x] totalDuration (总时长)
  - [x] firstKeyLatency (首键延迟)
  - [x] interKeyIntervals (按键间隔)
  - [x] consistency (一致性分数)
  - [x] backspaceCount (回删次数)
  - [x] errorCount (错误次数)
  - [x] timestamp (时间戳)

- [x] **历史数据**
  - [x] consistencyHistory (一致性历史，最近10次)
  - [x] firstKeyLatencyHistory (首键延迟历史，最近10次)

- [x] **用户统计**
  - [x] totalWords (总单词数)
  - [x] masteredWords (已掌握单词数)
  - [x] practicedToday (今日练习数)
  - [x] streakDays (连续天数)
  - [x] totalStars (总星星数)

### 扩展数据 ⚠️

- [ ] **练习会话** (practice_sessions)
  - [ ] 会话开始/结束时间
  - [ ] 会话总时长
  - [ ] 会话统计
  - [ ] 会话摘要

- [ ] **打字错误** (typing_errors)
  - [ ] 错误位置
  - [ ] 错误类型
  - [ ] 错误上下文

- [ ] **每日统计** (learning_stats_daily)
  - [ ] 每日练习会话数
  - [ ] 每日平均准确率
  - [ ] 每日进步指标

---

## 常见问题排查

### Q1: 详细指标为 NULL？

**可能原因**:
1. 单词未完成练习
2. 数据同步失败
3. 旧数据（在详细指标功能添加前）

**解决方法**:
```javascript
// 重新练习一个单词，然后检查
const storage = localStorage.getItem('progress-storage');
const data = JSON.parse(storage);
const latestWord = data.state.words
  .filter(w => w.mastery.lastDetailedMetrics)
  .pop();
console.log('最新详细指标:', latestWord?.mastery.lastDetailedMetrics);
```

### Q2: 历史记录只有10次？

**原因**: 这是设计如此，保留最近10次记录

**验证**:
```javascript
const storage = localStorage.getItem('progress-storage');
const data = JSON.parse(storage);
const sample = data.state.words.find(w => w.mastery.consistencyHistory?.length > 0);
console.log('历史长度:', sample?.mastery.consistencyHistory.length);
// 应该显示 ≤ 10
```

### Q3: Supabase中没有数据？

**可能原因**:
1. 使用的是临时用户ID (temp-*)
2. 未登录Supabase账户
3. 网络同步失败

**检查**:
```javascript
// 检查用户ID
const storage = localStorage.getItem('user-storage');
const userData = JSON.parse(storage);
console.log('当前用户ID:', userData.state.currentUser?.id);

// 如果是 temp-xxx，说明是临时用户
```

### Q4: 数据丢失？

**检查localStorage是否被清除**:
```javascript
// 检查所有存储项
Object.keys(localStorage).forEach(key => {
  console.log(key, localStorage.getItem(key)?.substring(0, 50));
});
```

---

## 数据恢复建议

如果发现数据丢失：

1. **检查Supabase云端数据**
   ```sql
   SELECT * FROM public.word_progress WHERE user_id = 'YOUR_USER_ID';
   ```

2. **使用批量同步功能**（需要实现）
   ```typescript
   import { batchSyncWordProgress } from '@/lib/supabase-sync';
   const result = await batchSyncWordProgress(userId, words);
   ```

3. **联系技术支持**（如果是生产环境）

---

**验证工具版本**: 1.0
**更新时间**: 2026-02-19
**适用版本**: 所有版本
