# 键入熟练度分析 - 快速实施指南

**版本**: v1.0
**最后更新**: 2025-02-15

---

## 📋 概述

本指南提供立即可用的键入熟练度分析工具，通过多维度数据判断用户对单词的记忆情况。

### 核心优势

✅ **无需重构** - 可与现有系统并行运行
✅ **立即可用** - 提供完整的工具函数和React Hooks
✅ **科学准确** - 基于认知心理学和教育测量学
✅ **儿童友好** - 专为5-7岁儿童优化

---

## 🚀 快速开始（3步集成）

### 步骤1: 集成到练习页面

**文件**: `app/practice/page.tsx`

```typescript
import { useTypingMetrics } from '@/hooks/useTypingMetrics';
import { calculateProficiencyScore, initializeBaseline } from '@/lib/typing-metrics';

export default function PracticePage() {
  // 现有的状态和hooks...

  // 新增：初始化打字指标追踪
  const typingMetrics = useTypingMetrics();

  // 新增：初始化用户基线（仅在首次使用时）
  const [userBaseline, setUserBaseline] = useState(() => {
    // 根据用户年龄初始化（这里默认6-7岁）
    return initializeBaseline('6-7');
  });

  // 新增：在单词开始时重置指标
  useEffect(() => {
    if (practiceState === 'practicing' && currentWord) {
      typingMetrics.reset();
    }
  }, [practiceState, currentWord, typingMetrics]);

  // 修改：处理输入变化时追踪按键
  const handleInputChange = useCallback((value: string) => {
    setUserInput(value);

    // 检查是否完成
    if (currentWord && validateInput(value, currentWord.word)) {
      // 获取详细指标
      const metrics = typingMetrics.getMetrics();

      // 计算熟练度评分
      const score = calculateProficiencyScore(
        metrics,
        currentWord.word.length,
        userBaseline
      );

      console.log('🎯 熟练度评分:', score);
      console.log('📊 记忆状态:', score.memoryLevel);

      // 继续原有的完成逻辑...
      handleComplete();
    }
  }, [currentWord, typingMetrics, userBaseline]);

  // 修改：监听键盘事件
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (practiceState === 'practicing' && currentWord) {
        typingMetrics.handleKeyDown(e, userInput, currentWord.word);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [practiceState, currentWord, userInput, typingMetrics]);

  // ... 其余代码保持不变
}
```

### 步骤2: 更新掌握度数据结构

**文件**: `types/word.ts`

```typescript
export interface WordMastery {
  // 现有字段
  attempts: number;
  correctCount: number;
  averageTime: number | null;
  lastAttempt: string | null;
  difficultyLevel: 1 | 2 | 3;
  nextReview: string | null;
  easeFactor: number;
  interval: number;

  // 新增字段（可选）
  lastDetailedMetrics?: DetailedMetrics | null;
  consistencyHistory?: number[];
  firstKeyLatencyHistory?: number[];
}

// 新增类型
export interface DetailedMetrics {
  totalDuration: number;
  firstKeyLatency: number;
  interKeyIntervals: number[];
  consistency: number;
  backspaceCount: number;
  errorCount: number;
  timestamp: number;
}
```

### 步骤3: 更新质量评分算法

**文件**: `lib/spaced-repetition.ts`

```typescript
import { calculateProficiencyScore, type DetailedMetrics } from '@/lib/typing-metrics';

/**
 * 增强版质量评分 - 结合键入熟练度
 */
export function getReviewQualityEnhanced(
  isCorrect: boolean,
  metrics: DetailedMetrics | null,
  wordLength: number,
  userBaseline: UserBaseline
): number {
  if (!isCorrect) {
    // 错误情况：根据首次按键延迟判断
    if (metrics && metrics.firstKeyLatency > 5) {
      return 0;  // 完全忘记
    } else {
      return 1;  // 部分记忆
    }
  }

  // 正确情况：使用新的评分系统
  if (metrics) {
    const score = calculateProficiencyScore(metrics, wordLength, userBaseline);

    // 转换为0-5分
    return Math.floor(score.totalScore / 20);
  }

  // 降级到原有算法
  return getReviewQuality(isCorrect, metrics?.totalDuration || 0, wordLength);
}
```

---

## 📊 数据解读指南

### 六层记忆状态

| 状态 | 英文 | 标志 | 特征 | 复习间隔建议 |
|------|------|------|------|------------|
| 自动化提取 | Automatic | ⚡ | 首键<0.5s, 一致性>85% | 30天+ |
| 流畅回忆 | Fluent | 💨 | 首键<1s, 一致性>70% | 14天 |
| 熟练回忆 | Skilled | 🎯 | 首键<2s, 一致性>50% | 7天 |
| 意识回忆 | Conscious | 🤔 | 首键<3s, 一致性>30% | 3天 |
| 检索困难 | Struggling | 😰 | 多次停顿, 大量回删 | 1天 |
| 遗忘状态 | Forgotten | 🔄 | 首键>5s或放弃 | 重新学习 |

### 评分维度解读

#### 1. 时间评分（0-100）

**计算**：
```
实际时间 / 预期时间 = 比率

比率 < 0.8 → 100分（快20%+）
比率 < 1.0 → 90分
比率 < 1.2 → 75分
比率 < 1.5 → 60分
比率 < 2.0 → 40分
比率 > 3.0 → 10分
```

**示例**：
```
单词 "butterfly" (9字母)
预期时间 = 1s + 9 × 0.3s = 3.7s

用户A: 2.5s → 比率 0.68 → 100分 ⚡
用户B: 4.0s → 比率 1.08 → 75分 🎯
用户C: 8.0s → 比率 2.16 → 40分 😰
```

#### 2. 流畅度评分（0-100）

**计算**：
```
一致性分数 × 100

一致性 = 1 / (1 + 标准差 / 200)

标准差 < 50ms → 一致性 > 0.8 → 80-100分
标准差 50-150ms → 一致性 0.5-0.8 → 50-80分
标准差 > 150ms → 一致性 < 0.5 → 0-50分
```

**示例**：
```
用户A（流畅）: [150, 180, 160, 170, 165]
标准差 = 10ms → 一致性 = 0.95 → 95分 ⚡

用户B（犹豫）: [300, 800, 250, 1200, 400]
标准差 = 400ms → 一致性 = 0.33 → 33分 😰
```

#### 3. 准确性评分（0-100）

**计算**：
```
100 - (回删次数 × 5) - (错误次数 × 10)

0回删, 0错误 → 100分
1回删, 0错误 → 95分
2回删, 1错误 → 80分
5回删, 2错误 → 55分
10+回删 → 0分
```

---

## 🎨 可视化组件示例

### 记忆状态指示器

```typescript
import { getMemoryLevelInfo } from '@/lib/typing-metrics';

function MemoryLevelIndicator({ level }: { level: MemoryLevel }) {
  const info = getMemoryLevelInfo(level);

  return (
    <div className={`flex items-center space-x-2 ${info.color}`}>
      <span className="text-3xl">{info.icon}</span>
      <div>
        <div className="font-bold text-lg">{info.label}</div>
        <div className="text-sm opacity-80">{info.description}</div>
      </div>
    </div>
  );
}
```

### 评分进度条

```typescript
function ScoreBar({
  label,
  score,
  color
}: {
  label: string;
  score: number;
  color: string;
}) {
  return (
    <div className="mb-3">
      <div className="flex justify-between mb-1">
        <span className="font-semibold text-gray-700">{label}</span>
        <span className="font-bold">{score}</span>
      </div>
      <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.min(score, 100)}%` }}
        />
      </div>
    </div>
  );
}

// 使用示例
function ProficiencyDashboard({ score }: { score: TypingProficiencyScore }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-lg">
      <h3 className="text-xl font-bold mb-4">键入熟练度分析</h3>

      <ScoreBar
        label="时间评分"
        score={score.timeScore}
        color="bg-blue-500"
      />
      <ScoreBar
        label="流畅度评分"
        score={score.fluencyScore}
        color="bg-green-500"
      />
      <ScoreBar
        label="准确性评分"
        score={score.accuracyScore}
        color="bg-purple-500"
      />

      <div className="mt-4 pt-4 border-t">
        <MemoryLevelIndicator level={score.memoryLevel} />
      </div>
    </div>
  );
}
```

### 打字节奏可视化

```typescript
function RhythmVisualization({ intervals }: { intervals: number[] }) {
  const maxInterval = Math.max(...intervals, 500);

  return (
    <div className="flex items-end space-x-1 h-20">
      {intervals.map((interval, i) => {
        const height = (interval / maxInterval) * 100;
        const color =
          interval < 300 ? 'bg-green-400' :
          interval < 800 ? 'bg-yellow-400' :
          'bg-red-400';

        return (
          <div
            key={i}
            className={`flex-1 ${color} rounded-t transition-all`}
            style={{ height: `${height}%` }}
            title={`${interval}ms`}
          />
        );
      })}
    </div>
  );
}
```

---

## 🔧 调试工具

### 实时指标查看器

```typescript
function MetricsDebugger({ metrics }: { metrics: DetailedMetrics }) {
  return (
    <div className="fixed bottom-4 right-4 bg-black text-white p-4 rounded-lg text-xs font-mono">
      <div className="font-bold mb-2">🔍 打字指标</div>
      <div>总时长: {metrics.totalDuration.toFixed(2)}s</div>
      <div>首键延迟: {metrics.firstKeyLatency.toFixed(2)}s</div>
      <div>一致性: {(metrics.consistency * 100).toFixed(1)}%</div>
      <div>回删: {metrics.backspaceCount}次</div>
      <div>错误: {metrics.errorCount}个</div>
      <div className="mt-2 text-gray-400">
        按键间隔: {metrics.interKeyIntervals.map(i => `${i}ms`).join(', ')}
      </div>
    </div>
  );
}

// 在练习页面使用
{process.env.NODE_ENV === 'development' && (
  <MetricsDebugger metrics={typingMetrics.getMetrics()} />
)}
```

---

## 📈 进阶功能

### 1. 历史趋势分析

```typescript
function analyzeProgress(history: DetailedMetrics[]): {
  improving: boolean;
  improvementRate: number;
  trend: 'up' | 'down' | 'stable';
} {
  if (history.length < 2) {
    return { improving: false, improvementRate: 0, trend: 'stable' };
  }

  const latest = history[0];
  const previous = history[1];

  // 时间改善率
  const timeImprovement =
    (previous.totalDuration - latest.totalDuration) /
    previous.totalDuration;

  // 一致性改善率
  const consistencyImprovement =
    latest.consistency - previous.consistency;

  const overallImprovement = (timeImprovement + consistencyImprovement) / 2;

  return {
    improving: overallImprovement > 0,
    improvementRate: overallImprovement,
    trend:
      overallImprovement > 0.1 ? 'up' :
      overallImprovement < -0.1 ? 'down' :
      'stable',
  };
}
```

### 2. 个人基线自动调优

```typescript
function autoTuneBaseline(
  baseline: UserBaseline,
  recentMetrics: DetailedMetrics[]
): UserBaseline {
  if (recentMetrics.length === 0) return baseline;

  // 计算最近的平均打字速度（毫秒/字母）
  const avgSpeed = recentMetrics.reduce((sum, m) => {
    const wordLength = m.interKeyIntervals.length + 1;
    const speedPerLetter = (m.totalDuration * 1000) / wordLength;
    return sum + speedPerLetter;
  }, 0) / recentMetrics.length;

  // 更新基线
  return updateBaseline(baseline, avgSpeed, false);
}
```

### 3. 预测最佳复习时间

```typescript
function predictOptimalReview(
  metrics: DetailedMetrics,
  currentLevel: MemoryLevel
): Date {
  const now = new Date();

  // 基于记忆状态和熟练度调整间隔
  const baseDays = {
    automatic: 30,
    fluent: 14,
    skilled: 7,
    conscious: 3,
    struggling: 1,
    forgotten: 0,
  };

  // 根据一致性微调
  const consistencyBonus = Math.floor(metrics.consistency * 7);
  const days = baseDays[currentLevel] + consistencyBonus;

  return addDays(now, days);
}
```

---

## ⚠️ 注意事项

### 1. 性能优化

**问题**：高频按键事件可能影响性能

**解决**：
```typescript
// 使用防抖（可选）
import { debounce } from 'lodash';

const debouncedMetricsUpdate = debounce(() => {
  const metrics = typingMetrics.getMetrics();
  onMetricsUpdate(metrics);
}, 300);  // 300ms防抖
```

### 2. 数据隐私

**当前实现**：
- ✅ 所有数据仅存储在本地 localStorage
- ✅ 不上传到任何服务器
- ✅ 完全符合儿童隐私保护要求

### 3. 浏览器兼容性

**测试环境**：
- ✅ Chrome 90+
- ✅ Safari 14+
- ✅ Firefox 88+
- ✅ Edge 90+

**已知问题**：
- 部分旧版浏览器不支持 `performance.now()` 高精度计时
- 解决：自动降级到 `Date.now()`

---

## 🎯 下一步行动

### 立即可做（今天）

1. **集成基础追踪**：按照"快速开始"3步骤集成
2. **测试数据收集**：完成几个单词，查看控制台输出
3. **验证评分**：检查评分是否符合预期

### 本周完成

1. **添加可视化**：实现 `ProficiencyDashboard` 组件
2. **用户基线**：实现基线初始化和更新
3. **A/B测试**：对比新旧评分系统的效果

### 本月完成

1. **历史分析**：实现进度趋势图
2. **自适应难度**：根据实时表现调整提示
3. **数据导出**：允许用户导出学习数据

---

## 📞 支持

**问题反馈**：
- 在 GitHub Issues 提交问题
- 附带详细的错误日志和重现步骤

**功能建议**：
- 欢迎提出改进建议
- 我们会定期审查和实施高优先级功能

---

**最后更新**: 2025-02-15
**维护者**: Claude Code AI Assistant
