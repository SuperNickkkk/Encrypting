import { differenceInDays, startOfDay } from 'date-fns';
import type { UserStats } from '@/types/word';

/**
 * 检查是否是新的一天
 */
export function isNewDay(lastStudyDate: string | null): boolean {
  if (!lastStudyDate) {
    console.log('📅 isNewDay: 首次学习');
    return true;
  }

  const today = startOfDay(new Date());
  const lastDate = startOfDay(new Date(lastStudyDate));
  const daysDiff = differenceInDays(today, lastDate);

  console.log('📅 isNewDay 检查:', {
    lastStudyDate,
    today: today.toISOString(),
    lastDate: lastDate.toISOString(),
    daysDiff,
    isNewDay: daysDiff >= 1
  });

  return daysDiff >= 1;
}

/**
 * 更新用户统计数据
 *
 * @param currentStats - 当前统计数据
 * @param wordsCompleted - 本次完成的单词数
 * @param starsEarned - 本次获得的星星数
 * @returns 更新后的统计数据
 */
export function updateUserStats(
  currentStats: UserStats,
  wordsCompleted: number,
  starsEarned: number
): UserStats {
  const today = startOfDay(new Date()).toISOString();
  const isNewDaySession = isNewDay(currentStats.lastStudyDate);

  console.log('📊 updateUserStats 调用:', {
    当前totalStars: currentStats.totalStars,
    wordsCompleted,
    starsEarned,
    新totalStars: currentStats.totalStars + starsEarned
  });

  // 计算连续学习天数
  let newStreakDays = currentStats.streakDays;
  if (isNewDaySession) {
    // 如果是新的一天，检查是否连续
    if (currentStats.lastStudyDate) {
      const lastDate = new Date(currentStats.lastStudyDate);
      const daysDiff = differenceInDays(startOfDay(new Date()), startOfDay(lastDate));

      if (daysDiff === 1) {
        // 连续（昨天也学习了）
        newStreakDays = currentStats.streakDays + 1;
      } else if (daysDiff > 1) {
        // 中断了
        newStreakDays = 1;
      }
    } else {
      // 第一次学习
      newStreakDays = 1;
    }
  }

  // 更新今日练习数
  const newPracticedToday = isNewDaySession
    ? wordsCompleted // 新的一天，重新计数
    : currentStats.practicedToday + wordsCompleted; // 同一天，累加

  const newStats = {
    ...currentStats,
    practicedToday: newPracticedToday,
    streakDays: newStreakDays,
    totalStars: currentStats.totalStars + starsEarned,
    lastStudyDate: today,
  };

  console.log('✅ updateUserStats 结果:', {
    practicedToday: newStats.practicedToday,
    totalStars: newStats.totalStars,
    streakDays: newStats.streakDays
  });

  return newStats;
}

/**
 * 重置今日练习数（新的一天调用）
 */
export function resetDailyPractice(currentStats: UserStats): UserStats {
  if (!isNewDay(currentStats.lastStudyDate)) {
    return currentStats; // 不是新的一天，不需要重置
  }

  return {
    ...currentStats,
    practicedToday: 0,
  };
}
