import { Word, MemoryLevel } from '@/types/word';

/**
 * 记忆状态分组结果
 */
export interface MemoryLevelGroup {
  level: MemoryLevel;
  count: number;
  words: Word[];
}

/**
 * 本周统计数据
 */
export interface WeeklyStats {
  /** 练习过的单词总数（去重） */
  practiceCount: number;
  /** 练习天数 */
  practiceDays: number;
  /** 累计练习时长（分钟） */
  totalDuration: number;
  /** 平均准确率（百分比） */
  avgAccuracy: number;
}

/**
 * 需要巩固的单词信息
 */
export interface ReinforcementWord {
  word: Word;
  accuracy: number;
}

/**
 * 计算单词的记忆状态等级
 *
 * 基于准确率和尝试次数估算记忆状态
 *
 * 估算逻辑：
 * - automatic (L6): 准确率≥90% 且 尝试≥5次
 * - fluent (L5): 准确率≥80% 且 尝试≥4次
 * - skilled (L4): 准确率≥70% 且 尝试≥3次
 * - conscious (L3): 准确率≥60%
 * - struggling (L2): 有练习记录但准确率<60%
 * - forgotten (L1): 无练习记录
 *
 * @param word - 单词数据
 * @returns 记忆状态等级
 */
export function calculateMemoryLevel(word: Word): MemoryLevel {
  // 基于准确率和尝试次数估算
  const accuracy = word.mastery.attempts > 0
    ? word.mastery.correctCount / word.mastery.attempts
    : 0;

  const attempts = word.mastery.attempts;

  // 估算逻辑
  if (accuracy >= 0.9 && attempts >= 5) return 'automatic';
  if (accuracy >= 0.8 && attempts >= 4) return 'fluent';
  if (accuracy >= 0.7 && attempts >= 3) return 'skilled';
  if (accuracy >= 0.6) return 'conscious';
  if (attempts > 0) return 'struggling';
  return 'forgotten';
}

/**
 * 按记忆状态等级分组单词
 *
 * @param words - 单词列表
 * @returns 按记忆状态分组的单词
 */
export function groupWordsByMemoryLevel(words: Word[]): Record<MemoryLevel, MemoryLevelGroup> {
  const groups: Record<MemoryLevel, MemoryLevelGroup> = {
    automatic: { level: 'automatic', count: 0, words: [] },
    fluent: { level: 'fluent', count: 0, words: [] },
    skilled: { level: 'skilled', count: 0, words: [] },
    conscious: { level: 'conscious', count: 0, words: [] },
    struggling: { level: 'struggling', count: 0, words: [] },
    forgotten: { level: 'forgotten', count: 0, words: [] },
  };

  for (const word of words) {
    const level = calculateMemoryLevel(word);
    groups[level].count++;
    groups[level].words.push(word);
  }

  return groups;
}

/**
 * 计算本周（最近7天）的学习统计
 *
 * @param words - 单词列表
 * @returns 本周统计数据
 */
export function calculateWeeklyStats(words: Word[]): WeeklyStats {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // 筛选最近7天练习过的单词
  const practicedWords = words.filter(w =>
    w.mastery.lastAttempt && new Date(w.mastery.lastAttempt) >= weekAgo
  );

  // 唯一练习天数
  const practiceDaysSet = new Set(
    practicedWords
      .filter(w => w.mastery.lastAttempt)
      .map(w => new Date(w.mastery.lastAttempt!).toDateString())
  );
  const practiceDays = practiceDaysSet.size;

  // 总时长（从详细指标汇总，秒转分钟）
  const totalDurationSeconds = practicedWords.reduce((sum, w) => {
    const duration = w.mastery.lastDetailedMetrics?.totalDuration || 0;
    return sum + duration;
  }, 0);
  const totalDuration = Math.round(totalDurationSeconds / 60);

  // 平均准确率
  const avgAccuracy = practicedWords.length > 0
    ? practicedWords.reduce((sum, w) => {
        const accuracy = w.mastery.attempts > 0
          ? (w.mastery.correctCount / w.mastery.attempts)
          : 0;
        return sum + accuracy;
      }, 0) / practicedWords.length
    : 0;

  return {
    practiceCount: practicedWords.length,
    practiceDays,
    totalDuration,
    avgAccuracy: Math.round(avgAccuracy * 100),
  };
}

/**
 * 获取需要巩固的单词列表
 *
 * 筛选条件：
 * - 准确率 < 70% 或 尝试次数 < 3
 * - 按准确率从低到高排序
 * - 限制最多返回10个
 *
 * @param words - 单词列表
 * @param maxCount - 最大返回数量，默认10
 * @returns 需要巩固的单词列表
 */
export function getWordsNeedingReinforcement(words: Word[], maxCount: number = 10): ReinforcementWord[] {
  const reinforcementWords: ReinforcementWord[] = [];

  for (const word of words) {
    const accuracy = word.mastery.attempts > 0
      ? (word.mastery.correctCount / word.mastery.attempts)
      : 0;

    // 筛选条件：准确率 < 70% 或 尝试次数 < 3
    if (accuracy < 0.7 || word.mastery.attempts < 3) {
      reinforcementWords.push({
        word,
        accuracy: Math.round(accuracy * 100),
      });
    }
  }

  // 按准确率从低到高排序
  reinforcementWords.sort((a, b) => a.accuracy - b.accuracy);

  // 限制返回数量
  return reinforcementWords.slice(0, maxCount);
}

/**
 * 获取记忆状态的儿童友好显示信息
 *
 * @param level - 记忆状态等级
 * @returns 显示信息（emoji、名称、颜色、描述）
 */
export function getMemoryLevelDisplay(level: MemoryLevel): {
  emoji: string;
  name: string;
  color: string;
  description: string;
} {
  const displayMap: Record<MemoryLevel, { emoji: string; name: string; color: string; description: string }> = {
    automatic: {
      emoji: '⚡',
      name: '自动化',
      color: 'bg-green-500',
      description: '无需思考，自然流畅',
    },
    fluent: {
      emoji: '💨',
      name: '流畅',
      color: 'bg-blue-500',
      description: '反应迅速，节奏稳定',
    },
    skilled: {
      emoji: '🎯',
      name: '熟练',
      color: 'bg-purple-500',
      description: '需要短暂思考',
    },
    conscious: {
      emoji: '🤔',
      name: '思考',
      color: 'bg-orange-500',
      description: '需要主动回忆',
    },
    struggling: {
      emoji: '😰',
      name: '困难',
      color: 'bg-red-500',
      description: '需要提示或尝试',
    },
    forgotten: {
      emoji: '🔄',
      name: '遗忘',
      color: 'bg-gray-400',
      description: '需要重新学习',
    },
  };

  return displayMap[level];
}
