# 扩展数据存储实现文档

## 概述

本文档记录了对 eng-typing 项目数据存储系统的全面升级，实现了无限历史记录、会话级别追踪和详细错误模式分析。

## 实现的功能

### 1. 无限历史记录存储

**问题**: 原系统只保留最近10次练习记录
**解决方案**:
- 在 `word_progress` 表中添加 `full_history` JSONB 字段
- 存储每次练习的完整数据（时间戳、指标、错误等）
- 支持无限制的历史记录累积

**相关文件**:
- `supabase-schema-extended.sql` - 数据库扩展
- `frontend/types/extended-data.ts` - `WordFullHistory`, `PracticeRecord` 类型
- `frontend/lib/supabase-sync-extended.ts` - `updateWordFullHistory()`, `loadWordFullHistory()`

### 2. 会话级别记录

**问题**: 原系统只记录单词级别数据，缺少整体练习会话信息
**解决方案**:
- 新增 `practice_sessions` 表记录每次完整练习会话
- 包含会话统计（总单词数、正确率、平均时间等）
- 支持不同练习模式（复习、分类、挑战）

**数据结构**:
```typescript
interface PracticeSession {
  id: string;
  userId: string;
  startTime: string;
  endTime: string;
  durationSeconds: number;
  wordsPracticed: number;
  wordsCorrect: number;
  wordsIncorrect: number;
  totalAttempts: number;
  averageTime: number;
  accuracyRate: number;
  consistencyScore: number;
  practiceMode: 'review' | 'category' | 'challenge';
  categoryId?: string;
  sessionSummary: {...};
}
```

**相关文件**:
- `supabase-schema-extended.sql` - `practice_sessions` 表定义
- `frontend/types/extended-data.ts` - `PracticeSession` 类型
- `frontend/lib/supabase-sync-extended.ts` - `syncPracticeSession()`, `loadPracticeSessions()`
- `frontend/app/practice/page.tsx` - 会话数据收集和同步

### 3. 详细错误模式分析

**问题**: 原系统只记录正确/错误，缺少错误类型和模式分析
**解决方案**:
- 新增 `typing_errors` 表记录每个打字错误的详细信息
- 实现错误类型分类（替换、遗漏、插入、换位）
- 提供错误模式统计和改进建议

**错误类型**:
- **Substitution** (替换): 输入了错误的字符
- **Omission** (遗漏): 漏输了字符
- **Insertion** (插入): 多输了字符
- **Transposition** (换位): 字符顺序错误

**数据结构**:
```typescript
interface TypingError {
  id: string;
  userId: string;
  wordId: string;
  sessionId: string;
  errorPosition: number;
  expectedChar: string;
  actualChar: string;
  wordText: string;
  userInput: string;
  errorType: 'substitution' | 'omission' | 'insertion' | 'transposition';
  errorTimestamp: string;
  timeSinceStart: number;
}
```

**相关文件**:
- `supabase-schema-extended.sql` - `typing_errors` 表定义
- `frontend/types/extended-data.ts` - `TypingError`, `ErrorPatternStats` 类型
- `frontend/lib/error-analysis.ts` - 错误分析工具
  - `classifyErrorType()` - 错误类型分类
  - `extractErrors()` - 从输入中提取错误
  - `analyzeErrorPatterns()` - 错误模式统计
  - `generateErrorSuggestions()` - 生成改进建议
  - `analyzeErrorTrend()` - 错误趋势分析
- `frontend/lib/supabase-sync-extended.ts` - `syncTypingErrors()`, `loadWordErrors()`
- `frontend/app/practice/page.tsx` - 错误数据收集

### 4. 每日统计聚合

**功能**: 自动聚合每日学习数据，便于长期趋势分析

**数据结构**:
```typescript
interface DailyLearningStats {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  sessionsCount: number;
  wordsPracticed: number;
  wordsCorrect: number;
  totalPracticeTime: number;
  avgAccuracy: number;
  avgConsistency: number;
  avgResponseTime: number;
  newWordsLearned: number;
  wordsMastered: number;
}
```

**相关文件**:
- `supabase-schema-extended.sql` - `learning_stats_daily` 表定义
- `frontend/types/extended-data.ts` - `DailyLearningStats` 类型
- `frontend/lib/supabase-sync-extended.ts` - `updateDailyStats()`, `loadDailyStats()`

## 数据流程

### 练习过程中的数据收集

1. **会话开始**:
   - 生成唯一 `sessionId`
   - 记录 `sessionStartTime`
   - 初始化 `sessionErrors` 数组

2. **每个单词完成时**:
   - 计算详细打字指标 (`DetailedMetrics`)
   - 提取打字错误 (`extractErrors()`)
   - 转换为 `TypingError` 格式并添加到 `sessionErrors`
   - 更新单词掌握度数据

3. **会话结束时**:
   - 构建完整的 `PracticeSession` 对象
   - 调用 `syncCompleteSession()` 同步数据到 Supabase
   - 包括：会话信息、所有错误记录、每日统计更新

### 数据同步流程

```
练习页面 (practice/page.tsx)
  ↓
收集会话数据 + 错误数据
  ↓
syncCompleteSession()
  ├─→ syncPracticeSession() - 保存会话记录
  ├─→ syncTypingErrors() - 批量保存错误记录
  └─→ updateDailyStats() - 更新每日统计
```

## 数据库架构

### 新增表

1. **practice_sessions** - 练习会话记录
   - 主键: `id` (UUID)
   - 外键: `user_id` → users
   - 索引: `user_id`, `start_time`

2. **typing_errors** - 打字错误详情
   - 主键: `id` (UUID)
   - 外键: `user_id` → users, `word_id` → words, `session_id` → practice_sessions
   - 索引: `user_id`, `word_id`, `session_id`, `error_type`

3. **learning_stats_daily** - 每日学习统计
   - 主键: `id` (UUID)
   - 外键: `user_id` → users
   - 唯一约束: `(user_id, date)`
   - 索引: `user_id`, `date`

### 扩展字段

- **word_progress.full_history** (JSONB) - 完整历史记录数组

## 使用示例

### 1. 加载单词完整历史

```typescript
import { loadWordFullHistory } from '@/lib/supabase-sync-extended';

const result = await loadWordFullHistory('user_123', 'word_456');
if (result.success && result.data) {
  console.log('总练习次数:', result.data.totalPractices);
  console.log('平均准确率:', result.data.averageAccuracy);
  console.log('准确率趋势:', result.data.accuracyTrend);
}
```

### 2. 分析错误模式

```typescript
import { loadWordErrors } from '@/lib/supabase-sync-extended';
import { analyzeErrorPatterns, generateErrorSuggestions } from '@/lib/error-analysis';

const errorsResult = await loadWordErrors('user_123', 'word_456');
if (errorsResult.success && errorsResult.data) {
  const stats = analyzeErrorPatterns(errorsResult.data);
  const suggestions = generateErrorSuggestions(stats);

  console.log('最常见错误类型:', stats.mostCommonErrorType);
  console.log('改进建议:', suggestions);
}
```

### 3. 查看练习会话历史

```typescript
import { loadPracticeSessions } from '@/lib/supabase-sync-extended';

const result = await loadPracticeSessions('user_123', 10); // 最近10次
if (result.success && result.data) {
  result.data.forEach(session => {
    console.log(`会话 ${session.id}:`);
    console.log(`- 练习单词: ${session.wordsPracticed}`);
    console.log(`- 正确率: ${(session.accuracyRate * 100).toFixed(1)}%`);
    console.log(`- 时长: ${session.durationSeconds}秒`);
  });
}
```

### 4. 查看每日统计

```typescript
import { loadDailyStats } from '@/lib/supabase-sync-extended';

const result = await loadDailyStats('user_123', '2026-02-01', '2026-02-18');
if (result.success && result.data) {
  result.data.forEach(day => {
    console.log(`${day.date}:`);
    console.log(`- 练习单词: ${day.wordsPracticed}`);
    console.log(`- 平均准确率: ${(day.avgAccuracy * 100).toFixed(1)}%`);
    console.log(`- 练习时长: ${day.totalPracticeTime}秒`);
  });
}
```

## 部署步骤

### 1. 执行数据库迁移

在 Supabase Dashboard 中执行 SQL 脚本:

```bash
# 文件位置
supabase-schema-extended.sql
```

**重要**: 确保先执行基础 schema (`supabase-schema.sql`)，再执行扩展 schema。

### 2. 验证表结构

检查以下表是否创建成功:
- `practice_sessions`
- `typing_errors`
- `learning_stats_daily`
- `word_progress` 表中的 `full_history` 字段

### 3. 测试数据同步

1. 启动前端应用
2. 完成一次完整的练习会话
3. 检查 Supabase Dashboard 中的数据:
   - `practice_sessions` 表应有新记录
   - `typing_errors` 表应有错误记录（如果有错误）
   - `learning_stats_daily` 表应有当日统计

## 性能优化建议

### 1. 批量同步

当前实现已支持批量同步错误记录，避免多次数据库调用。

### 2. 索引优化

数据库 schema 已包含必要的索引:
- `practice_sessions(user_id, start_time)`
- `typing_errors(user_id, word_id, session_id)`
- `learning_stats_daily(user_id, date)`

### 3. 数据归档

建议定期归档旧数据（如1年前的详细错误记录），保留聚合统计。

## 未来扩展方向

### 1. 可视化分析

- 错误热力图（哪些字符/位置最容易出错）
- 学习曲线图（准确率、速度随时间变化）
- 错误类型分布饼图

### 2. 智能推荐

- 基于错误模式推荐针对性练习
- 识别薄弱字母组合，生成专项训练

### 3. 对比分析

- 与同龄用户对比
- 与自己历史最佳成绩对比

### 4. 导出功能

- 导出学习报告（PDF/Excel）
- 导出错误分析数据

## 技术栈

- **数据库**: Supabase (PostgreSQL)
- **前端**: Next.js 16 + React 19 + TypeScript
- **状态管理**: Zustand
- **数据同步**: Supabase Client SDK

## 相关文档

- [数据存储分析](./DATA-STORAGE-ANALYSIS.md) - 原始需求分析
- [Supabase 集成指南](./SUPABASE-INTEGRATION.md) - 基础集成文档
- [数据库 Schema](./supabase-schema-extended.sql) - 扩展数据库结构

## 更新日志

### 2026-02-18
- ✅ 创建扩展数据库 schema
- ✅ 实现类型定义 (`extended-data.ts`)
- ✅ 实现数据同步工具 (`supabase-sync-extended.ts`)
- ✅ 实现错误分析工具 (`error-analysis.ts`)
- ✅ 集成到练习页面 (`practice/page.tsx`)
- ✅ 完成文档编写

## 总结

本次升级实现了完整的数据存储和分析系统，为后续的智能分析和个性化推荐奠定了基础。所有数据都被完整保留，支持深度分析和长期趋势追踪。
