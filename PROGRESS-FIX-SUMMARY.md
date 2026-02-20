# 修复总结

## 问题1: 导出数据功能报错 ✅

### 错误信息
```
exportUserData is not a function
```

### 原因
- 代码中使用了 `require('@/lib/user-utils')` 动态导入
- 但 `exportUserData` 函数实际上在 `user-store.ts` 中，不在 `user-utils.ts` 中
- `user-utils.ts` 中的函数名是 `exportUserToJson`

### 修复
**文件**: `/frontend/app/settings/profile/page.tsx`

**修改前**:
```typescript
const handleExportData = () => {
  const { exportUserData } = require('@/lib/user-utils');
  const jsonData = exportUserData(currentUser.id);
  // ...
};
```

**修改后**:
```typescript
// 导入 store
import { useUserStore } from '@/stores/user-store';

// 在组件中使用
const exportUserData = useUserStore((state) => state.exportUserData);

const handleExportData = () => {
  try {
    const jsonData = exportUserData(currentUser.id);
    // ... 下载逻辑
  } catch (error) {
    console.error('导出数据失败:', error);
    alert('导出失败，请重试');
  }
};
```

## 问题2: 统计逻辑优化 ✅

### 问题
`userStats.totalWords` 显示的是所有单词的总数，而不是已练习的单词数

### 修复
**文件**: `/frontend/stores/progress-store.ts`

**修改前**:
```typescript
set({
  words: updatedWords,
  userStats: {
    ...userStats,
    masteredWords: masteredCount,
    totalWords: updatedWords.length,  // 所有单词总数
  },
  // ...
});
```

**修改后**:
```typescript
// 🔥 计算：已练习的单词数（至少尝试过1次的单词）
const practicedCount = updatedWords.filter((w) => w.mastery.attempts > 0).length;

set({
  words: updatedWords,
  userStats: {
    ...userStats,
    masteredWords: masteredCount,
    totalWords: practicedCount,  // 已练习的单词数
  },
  // ...
});
```

## 统计指标说明

### 进度页面显示的指标

1. **📚 总单词数** (`totalWords`)
   - **定义**: 至少练习过1次的单词数量
   - **计算**: `words.filter(w => w.mastery.attempts > 0).length`

2. **⭐ 已掌握** (`masteredWords`)
   - **定义**: 正确次数≥5次 且 准确率≥80% 的单词数量
   - **计算**: `words.filter(w => w.mastery.correctCount >= 5 && accuracy >= 0.8).length`

3. **📝 今日练习** (`practicedToday`)
   - **定义**: 今天完成的单词数量
   - **逻辑**: 新的一天重新计数，同一天累加

4. **🔥 连续天数** (`streakDays`)
   - **定义**: 连续学习的天数
   - **逻辑**: 每天学习 +1，中断则重置为 1

### 分类进度统计

分类进度在进度页面动态计算：

```typescript
const categoryProgress = words.reduce((acc, word) => {
  if (!acc[word.category]) {
    acc[word.category] = { total: 0, mastered: 0, inProgress: 0 };
  }
  acc[word.category].total++;  // 分类下的单词总数

  // 已掌握：难度3级 + 正确5次以上
  if (word.mastery.difficultyLevel === 3 && word.mastery.correctCount >= 5) {
    acc[word.category].mastered++;
  }
  // 进行中：至少尝试过1次
  else if (word.mastery.attempts > 0) {
    acc[word.category].inProgress++;
  }
  return acc;
}, {});
```

**实时更新**: 每次 `updateWordMastery` 被调用时，会触发 `words` 的更新，进度页面会自动重新计算

## 测试建议

1. **测试导出功能**:
   - 进入设置 → 个人资料
   - 点击"导出数据"按钮
   - 确认下载了 JSON 文件

2. **测试统计更新**:
   - 练习几个单词
   - 查看进度页面
   - 确认"总单词数"显示已练习的数量
   - 确认分类进度条正确更新

3. **验证分类进度**:
   - 练习不同分类的单词
   - 查看进度页面的分类列表
   - 确认每个分类的进度数字正确

## 数据流

```
用户练习单词
  ↓
handleComplete() / handleCommit() / handleSkip()
  ↓
updateWordMastery(wordId, mastery)
  ↓
更新 words[mastery]
  ↓
重新计算统计:
  - masteredWords: 掌握的单词数
  - totalWords: 已练习的单词数
  ↓
自动同步到 localStorage
  ↓
进度页面自动更新 (响应式)
```

## 修复文件清单

1. `/frontend/app/settings/profile/page.tsx` - 修复导出功能
2. `/frontend/stores/progress-store.ts` - 优化统计逻辑

所有修改已编译通过！✅
