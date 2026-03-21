# 数据统计逻辑诊断报告

## 🔍 问题分析

### 用户报告的问题
1. ✅ 练习了5个单词
2. ❌ 星星显示为0
3. ❌ AI评价说是6个单词（数据不统一）

### 日志分析

从控制台日志提取：
```
📚 复习队列: 0个到期, 5个新学, 0个即将到期 → 总计5个
📝 队列单词: gold, beetle, butterfly, silver, camel

📊 练习数据: {words: Array(6), ...}
```

**发现**：
- 队列: 5个单词
- AI分析: 6个单词
- 差异: 1个单词

---

## 🎯 根本原因

### 问题1: 单词计数不一致

**原因**: `practicedWords` 数组包含了所有被处理过的单词，包括：
- 正常完成的单词
- 被跳过的单词（handleSkip）
- 重复处理的单词

**场景**:
```
用户可能：
1. 完成 word1 → practicedWords.push(word1)
2. 跳过 word2 → practicedWords.push(word2)  ← 被跳过的也算
3. 完成 word2 → practicedWords.push(word2)  ← 重新处理也算
4. 完成 word3-5
5. 总共 5个单词，但 practicedWords = 6
```

### 问题2: 星星为0

**原因**: `totalStars` 没有正确累加

**当前逻辑**:
```typescript
// practice/page.tsx:415
setStars(stars + 1);  // 更新 Session Store

// practice/page.tsx:401
updateUserStats(1, isCorrect ? 1 : 0);  // 更新 UserStats.totalStars
```

**可能的问题**:
1. `updateUserStats` 调用时 `currentUserId` 仍然是 null
2. `calculateUserStats` 返回的数据没有正确保存
3. 显示的星星来源错误（Session vs UserStats）

---

## ✅ 解决方案

### 修复1: 确保单词计数一致

在 `handleComplete` 和 `handleSkip` 中，只在实际完成时才添加到 `practicedWords`：

```typescript
// handleComplete - 只在第一次完成时添加
const alreadyPracticed = practicedWords.some(p => p.word.id === currentWord.id);
if (!alreadyPracticed) {
  setPracticedWords(prev => [...prev, { word: currentWord, attempts: newAttempts, isCorrect }]);
}

// handleSkip - 不添加到 practicedWords
// 跳过的单词不应该计入练习统计
```

### 修复2: 确保星星正确累加

添加调试日志验证 `updateUserStats` 被正确调用：

```typescript
updateUserStats(1, isCorrect ? 1 : 0);
console.log('✅ 统计已更新:', { wordsCompleted: 1, starsEarned: isCorrect ? 1 : 0 });
```

并检查 `calculateUserStats` 返回的 `totalStars` 值。

---

## 🔧 修复步骤

1. 添加重复练习检查
2. 修复跳过单词的计数
3. 验证星星累加逻辑
4. 添加调试日志

---

**修复完成后**:
- ✅ 队列单词数 = AI分析单词数
- ✅ 星星正确累加并显示
- ✅ 数据统计一致

