import { addDays, startOfDay } from 'date-fns';
import type { Word, WordMastery, SpacedRepetitionConfig } from '@/types/word';

/**
 * 默认间隔重复配置（适合5-7岁儿童）
 */
export const DEFAULT_SPACED_REPETITION_CONFIG: SpacedRepetitionConfig = {
  // 适合儿童的间隔序列（更短的初始间隔）
  initialIntervals: [1, 3, 7, 14, 30], // 天数：1天→3天→1周→2周→1月

  // 难度调整系数
  minEaseFactor: 1.3, // 最小难度系数（避免重复过频）
  maxEaseFactor: 2.5, // 最大难度系数（避免间隔过长）

  // 儿童友好参数
  maxDailyNewWords: 5, // 每天最多新单词（避免过载）
  maxDailyReviews: 20, // 每天最多复习单词
};

/**
 * 评估回答质量（0-5分）
 * 基于 SuperMemo SM-2 算法的质量标准
 *
 * @param isCorrect - 是否回答正确
 * @param responseTime - 响应时间（秒）
 * @param wordLength - 单词长度
 * @returns 质量分数 0-5
 */
export function getReviewQuality(
  isCorrect: boolean,
  responseTime: number,
  wordLength: number
): number {
  if (!isCorrect) {
    // 回答错误：根据响应时间给 0-2 分
    if (responseTime > wordLength * 2) {
      return 0; // 完全忘记，响应很慢
    } else {
      return 1; // 记得一部分，但不确定
    }
  }

  // 回答正确：根据响应速度给 3-5 分
  const timePerLetter = responseTime / wordLength;

  if (timePerLetter < 0.3) {
    return 5; // 完美回忆，快速响应
  } else if (timePerLetter < 0.7) {
    return 4; // 正确，有点犹豫但还好
  } else {
    return 3; // 正确，但很困难
  }
}

/**
 * 计算下次复习时间
 * 基于 SuperMemo SM-2 算法，适配儿童学习特点
 *
 * @param mastery - 当前单词掌握度数据
 * @param quality - 回答质量（0-5）
 * @param config - 间隔重复配置
 * @returns 下次复习日期
 */
export function calculateNextReview(
  mastery: WordMastery,
  quality: number,
  config: SpacedRepetitionConfig = DEFAULT_SPACED_REPETITION_CONFIG
): Date {
  const now = new Date();

  // 1. 更新难度系数 (EF)
  let newEaseFactor = mastery.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  // 限制难度系数范围
  newEaseFactor = Math.max(
    config.minEaseFactor,
    Math.min(config.maxEaseFactor, newEaseFactor)
  );

  // 2. 计算新的间隔
  let newInterval: number;

  if (quality < 3) {
    // 回答失败，重置为最短间隔
    newInterval = 1;
  } else if (mastery.interval === 0) {
    // 第一次正确，使用第一个初始间隔
    newInterval = config.initialIntervals[0];
  } else if (mastery.interval === config.initialIntervals[0]) {
    // 第二次正确，使用第二个初始间隔
    newInterval = config.initialIntervals[1];
  } else {
    // 后续正确：间隔 = 前间隔 × 难度系数
    newInterval = Math.round(mastery.interval * newEaseFactor);
  }

  // 3. 计算下次复习日期
  const nextReviewDate = addDays(startOfDay(now), newInterval);

  console.log(`📅 ${mastery.attempts > 0 ? '复习' : '新学'} → 间隔: ${newInterval}天, EF: ${newEaseFactor.toFixed(2)}, 质量: ${quality}`);

  return nextReviewDate;
}

/**
 * Fisher-Yates 洗牌算法
 * 随机打乱数组顺序
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * 获取每日复习队列
 * 优先级：到期复习 > 新单词 > 即将到期
 * 队列会随机打乱以避免重复感
 *
 * @param allWords - 所有单词数据
 * @param config - 间隔重复配置
 * @returns 复习队列（按优先级排序，但随机打乱）
 */
export function getDailyReviewQueue(
  allWords: Word[],
  config: SpacedRepetitionConfig = DEFAULT_SPACED_REPETITION_CONFIG
): Word[] {
  const now = new Date();
  const startOfToday = startOfDay(now);

  // 1. 优先级1：已到复习时间的单词
  const dueReviews = allWords.filter((word) => {
    if (!word.mastery.nextReview) return false;
    const reviewDate = new Date(word.mastery.nextReview);
    return reviewDate <= startOfToday;
  });

  // 2. 优先级2：新单词（不超过每日上限）
  const newWords = allWords.filter((word) => word.mastery.attempts === 0);

  // 限制新单词数量（考虑复习单词数量）
  const maxNewWords = Math.max(
    0,
    config.maxDailyNewWords - Math.min(dueReviews.length, config.maxDailyReviews / 2)
  );

  const selectedNewWords = newWords.slice(0, maxNewWords);

  // 3. 优先级3：即将到期的单词（未来1-2天内到期）
  const upcomingReviews = allWords.filter((word) => {
    if (!word.mastery.nextReview) return false;
    const reviewDate = new Date(word.mastery.nextReview);
    const daysUntilReview = Math.ceil((reviewDate.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilReview > 0 && daysUntilReview <= 2;
  });

  // 组合队列并去除重复（通过ID去重）
  const seenIds = new Set<string>();
  const combinedQueue: Word[] = [];

  for (const word of [...dueReviews, ...selectedNewWords, ...upcomingReviews]) {
    if (!seenIds.has(word.id)) {
      seenIds.add(word.id);
      combinedQueue.push(word);
    }
  }

  // 打乱队列顺序（让练习更有变化）
  const shuffledQueue = shuffleArray(combinedQueue);

  // 限制总数
  const limitedQueue = shuffledQueue.slice(0, config.maxDailyReviews);

  console.log(`📚 复习队列: ${dueReviews.length}个到期, ${selectedNewWords.length}个新学, ${upcomingReviews.length}个即将到期 → 总计${limitedQueue.length}个`);
  console.log(`📝 队列单词: ${limitedQueue.map(w => w.word).join(', ')}`);

  return limitedQueue;
}

/**
 * 获取弱项单词（需要加强练习的单词）
 *
 * @param allWords - 所有单词数据
 * @param limit - 返回数量限制
 * @returns 弱项单词列表
 */
export function getWeakWords(allWords: Word[], limit: number = 20): Word[] {
  return allWords
    .filter((word) => word.mastery.attempts >= 3) // 至少练习过3次
    .map((word) => ({
      ...word,
      accuracy: word.mastery.correctCount / word.mastery.attempts,
    }))
    .sort((a, b) => a.accuracy - b.accuracy) // 按准确率升序
    .slice(0, limit);
}

/**
 * 检查是否应该升级难度等级
 *
 * @param mastery - 单词掌握度数据
 * @returns 是否应该升级
 */
export function shouldLevelUp(mastery: WordMastery): boolean {
  if (mastery.difficultyLevel >= 3) return false; // 已经是最高等级

  const accuracy = mastery.correctCount / mastery.attempts;
  const recentCorrect = mastery.correctCount >= 3; // 连续3次正确
  const hasEnoughAttempts = mastery.attempts >= 5; // 至少练习5次

  return accuracy >= 0.8 && recentCorrect && hasEnoughAttempts;
}

/**
 * 检查是否应该降级难度等级
 *
 * @param mastery - 单词掌握度数据
 * @returns 是否应该降级
 */
export function shouldLevelDown(mastery: WordMastery): boolean {
  if (mastery.difficultyLevel <= 1) return false; // 已经是最低等级

  const accuracy = mastery.correctCount / mastery.attempts;
  const hasAttempts = mastery.attempts >= 3;

  // 准确率低于50%或最近经常错误
  return accuracy < 0.5 && hasAttempts;
}
