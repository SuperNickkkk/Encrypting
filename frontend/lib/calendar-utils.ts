/**
 * Calendar Utility Functions
 * Helper functions for formatting calendar data, calculating streaks, and color mapping
 */

import {
  format,
  startOfYear,
  endOfYear,
  eachDayOfInterval,
  startOfWeek,
  getWeek,
  differenceInDays,
  subDays,
  isValid,
  parseISO,
} from 'date-fns';
import { zhCN } from 'date-fns/locale';
import type {
  CalendarDay,
  CalendarWeek,
  CalendarData,
  StreakInfo,
  AchievementBadge,
  ColorScheme,
  ColorSchemePalette,
  IntensityColor,
  DayTooltipContent,
} from '@/types/calendar';
import type { DailyLearningStats } from '@/types/extended-data';

// ============================================================================
// Color Schemes
// ============================================================================

/**
 * Available color schemes for the calendar
 */
export const COLOR_SCHEMES: Record<ColorScheme, ColorSchemePalette> = {
  rainbow: {
    id: 'rainbow',
    name: '彩虹',
    colors: {
      level0: '#f3f4f6', // gray
      level1: '#dbeafe', // light blue
      level2: '#fde68a', // yellow
      level3: '#f9a8d4', // pink
      level4: '#c4b5fd', // purple
      level5: '#86efac', // green
    },
  },
  ocean: {
    id: 'ocean',
    name: '海洋',
    colors: {
      level0: '#f3f4f6', // gray
      level1: '#e0f2fe', // light blue
      level2: '#7dd3fc', // sky blue
      level3: '#38bdf8', // blue
      level4: '#0ea5e9', // dark blue
      level5: '#0369a1', // deep blue
    },
  },
  forest: {
    id: 'forest',
    name: '森林',
    colors: {
      level0: '#f3f4f6', // gray
      level1: '#dcfce7', // light green
      level2: '#86efac', // green
      level3: '#4ade80', // bright green
      level4: '#22c55e', // dark green
      level5: '#15803d', // deep green
    },
  },
  sunset: {
    id: 'sunset',
    name: '日落',
    colors: {
      level0: '#f3f4f6', // gray
      level1: '#fed7aa', // light orange
      level2: '#fbbf24', // yellow-orange
      level3: '#f97316', // orange
      level4: '#ea580c', // dark orange
      level5: '#c2410c', // deep orange
    },
  },
  purple: {
    id: 'purple',
    name: '紫色',
    colors: {
      level0: '#f3f4f6', // gray
      level1: '#f3e8ff', // light purple
      level2: '#d8b4fe', // purple
      level3: '#c084fc', // bright purple
      level4: '#a855f7', // dark purple
      level5: '#7e22ce', // deep purple
    },
  },
};

// ============================================================================
// Intensity Level Calculation
// ============================================================================

/**
 * Practice time thresholds (in minutes) for each intensity level
 */
const PRACTICE_TIME_THRESHOLDS = [0, 5, 10, 20, 30]; // Level 0-5

/**
 * Calculate intensity level based on practice time in seconds
 *
 * Level 0: No practice (0 minutes)
 * Level 1: < 5 minutes
 * Level 2: 5-10 minutes
 * Level 3: 10-20 minutes
 * Level 4: 20-30 minutes
 * Level 5: 30+ minutes
 *
 * @param practiceTimeSeconds - Practice time in seconds
 * @returns Intensity level (0-5)
 */
export function getIntensityLevel(practiceTimeSeconds: number): 0 | 1 | 2 | 3 | 4 | 5 {
  const minutes = practiceTimeSeconds / 60;

  if (minutes === 0) return 0;
  if (minutes < 5) return 1;
  if (minutes < 10) return 2;
  if (minutes < 20) return 3;
  if (minutes < 30) return 4;
  return 5;
}

/**
 * Get color for a given intensity level and color scheme
 *
 * @param level - Intensity level (0-5)
 * @param scheme - Color scheme identifier
 * @returns CSS color string
 */
export function getDayColor(
  level: 0 | 1 | 2 | 3 | 4 | 5,
  scheme: ColorScheme = 'rainbow'
): string {
  const schemeData = COLOR_SCHEMES[scheme];
  const levelKey = `level${level}` as keyof IntensityColor;
  return schemeData.colors[levelKey];
}

// ============================================================================
// Calendar Data Formatting
// ============================================================================

/**
 * Format daily stats into calendar data structure
 *
 * @param stats - Array of daily learning stats
 * @param daysToDisplay - Number of days to display (default: 365)
 * @returns Formatted calendar data
 */
export function formatCalendarData(
  stats: DailyLearningStats[],
  daysToDisplay: number = 365
): CalendarData {
  const endDate = new Date();
  const startDate = subDays(endDate, daysToDisplay - 1);

  // Create a map of date -> stats for quick lookup
  const statsMap = new Map<string, DailyLearningStats>();
  for (const stat of stats) {
    statsMap.set(stat.date, stat);
  }

  // Generate all days in the range
  const allDays = eachDayOfInterval({ start: startDate, end: endDate });

  // Build calendar days
  const calendarDays: CalendarDay[] = allDays.map((day) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    const stat = statsMap.get(dateStr);

    if (stat) {
      return {
        date: dateStr,
        practiceTimeSeconds: stat.totalPracticeTime,
        sessionsCount: stat.sessionsCount,
        wordsPracticed: stat.wordsPracticed,
        avgAccuracy: stat.avgAccuracy,
        intensityLevel: getIntensityLevel(stat.totalPracticeTime),
        hasData: true,
      };
    }

    // No practice data for this day
    return {
      date: dateStr,
      practiceTimeSeconds: 0,
      sessionsCount: 0,
      wordsPracticed: 0,
      avgAccuracy: 0,
      intensityLevel: 0,
      hasData: false,
    };
  });

  // Group days into weeks (starting from Sunday)
  const weeksMap = new Map<number, CalendarDay[]>();

  for (const day of calendarDays) {
    const date = parseISO(day.date);
    if (!isValid(date)) continue;

    const weekStart = startOfWeek(date, { weekStartsOn: 0 }); // Sunday
    const weekNumber = getWeek(weekStart, { weekStartsOn: 0 });

    if (!weeksMap.has(weekNumber)) {
      weeksMap.set(weekNumber, []);
    }

    weeksMap.get(weekNumber)!.push(day);
  }

  // Convert to array of weeks, padding weeks to have exactly 7 days
  const weeks: CalendarWeek[] = Array.from(weeksMap.entries())
    .map(([weekNumber, days]) => ({
      weekNumber,
      days: padWeekTo7Days(days),
    }))
    .sort((a, b) => a.weekNumber - b.weekNumber);

  // Calculate totals
  const totalPracticeDays = calendarDays.filter((d) => d.hasData).length;
  const totalPracticeTimeSeconds = calendarDays.reduce(
    (sum, d) => sum + d.practiceTimeSeconds,
    0
  );

  return {
    weeks,
    totalPracticeDays,
    totalPracticeTimeSeconds,
    dateRange: {
      start: format(startDate, 'yyyy-MM-dd'),
      end: format(endDate, 'yyyy-MM-dd'),
    },
  };
}

/**
 * Pad a week's days array to have exactly 7 days
 * Fills missing days with empty CalendarDay objects
 */
function padWeekTo7Days(days: CalendarDay[]): CalendarDay[] {
  const padded: CalendarDay[] = [];
  const weekStart = days.length > 0 ? startOfWeek(parseISO(days[0].date), { weekStartsOn: 0 }) : new Date();

  // Create all 7 days of the week
  for (let i = 0; i < 7; i++) {
    const dayDate = new Date(weekStart);
    dayDate.setDate(dayDate.getDate() + i);
    const dateStr = format(dayDate, 'yyyy-MM-dd');

    // Find matching day in input array
    const existingDay = days.find((d) => d.date === dateStr);

    if (existingDay) {
      padded.push(existingDay);
    } else {
      // Create empty day
      padded.push({
        date: dateStr,
        practiceTimeSeconds: 0,
        sessionsCount: 0,
        wordsPracticed: 0,
        avgAccuracy: 0,
        intensityLevel: 0,
        hasData: false,
      });
    }
  }

  return padded;
}

// ============================================================================
// Streak Calculation
// ============================================================================

/**
 * Calculate streak information from calendar data
 *
 * Current streak: Counts consecutive days from today backwards
 * Longest streak: Scans entire history for the longest consecutive streak
 *
 * @param days - Array of calendar days sorted by date
 * @returns Streak information
 */
export function calculateStreaks(days: CalendarDay[]): StreakInfo {
  if (days.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      currentStreakStartDate: null,
      longestStreakDate: null,
    };
  }

  // Sort days by date (ascending)
  const sortedDays = [...days].sort((a, b) => a.date.localeCompare(b.date));

  // Calculate current streak (from today backwards)
  let currentStreak = 0;
  let currentStreakStartDate: string | null = null;

  const today = format(new Date(), 'yyyy-MM-dd');
  const todayIndex = sortedDays.findIndex((d) => d.date === today);

  // Start from today or the most recent day
  let startIndex = todayIndex >= 0 ? todayIndex : sortedDays.length - 1;

  for (let i = startIndex; i >= 0; i--) {
    const day = sortedDays[i];

    if (day.hasData) {
      currentStreak++;
      currentStreakStartDate = day.date;

      // Check if previous day is consecutive
      if (i > 0) {
        const prevDay = sortedDays[i - 1];
        const dayDate = parseISO(day.date);
        const prevDate = parseISO(prevDay.date);
        const dayDiff = differenceInDays(dayDate, prevDate);

        if (dayDiff !== 1) {
          // Gap in streak, stop counting
          break;
        }
      }
    } else if (i === startIndex && day.date === today) {
      // Today has no data but we can still check yesterday
      continue;
    } else {
      // Break in streak
      break;
    }
  }

  // Calculate longest streak in history
  let longestStreak = 0;
  let longestStreakDate: string | null = null;
  let tempStreak = 0;
  let tempStreakDate: string | null = null;

  for (let i = 0; i < sortedDays.length; i++) {
    const day = sortedDays[i];

    if (day.hasData) {
      if (tempStreak === 0) {
        tempStreakDate = day.date;
      }
      tempStreak++;

      // Check if next day is consecutive
      if (i < sortedDays.length - 1) {
        const nextDay = sortedDays[i + 1];
        const dayDate = parseISO(day.date);
        const nextDate = parseISO(nextDay.date);
        const dayDiff = differenceInDays(nextDate, dayDate);

        if (dayDiff !== 1) {
          // Streak ends here
          if (tempStreak > longestStreak) {
            longestStreak = tempStreak;
            longestStreakDate = tempStreakDate;
          }
          tempStreak = 0;
          tempStreakDate = null;
        }
      } else {
        // End of array, check if this is the longest
        if (tempStreak > longestStreak) {
          longestStreak = tempStreak;
          longestStreakDate = tempStreakDate;
        }
      }
    } else {
      // Reset streak
      tempStreak = 0;
      tempStreakDate = null;
    }
  }

  return {
    currentStreak,
    longestStreak,
    currentStreakStartDate,
    longestStreakDate,
  };
}

// ============================================================================
// Achievement Badges
// ============================================================================

/**
 * Get achievement badges based on streak history
 *
 * @param longestStreak - User's longest streak
 * @returns Array of achievement badges
 */
export function getAchievementBadges(longestStreak: number): AchievementBadge[] {
  const badgeDefinitions = [
    {
      id: 'streak-3',
      emoji: '🌱',
      name: '初出茅庐',
      description: '连续练习3天',
      requiredDays: 3,
    },
    {
      id: 'streak-7',
      emoji: '🔥',
      name: '坚持一周',
      description: '连续练习7天',
      requiredDays: 7,
    },
    {
      id: 'streak-14',
      emoji: '⚡',
      name: '双周达人',
      description: '连续练习14天',
      requiredDays: 14,
    },
    {
      id: 'streak-30',
      emoji: '🌟',
      name: '月度之星',
      description: '连续练习30天',
      requiredDays: 30,
    },
    {
      id: 'streak-60',
      emoji: '💫',
      name: '双月冠军',
      description: '连续练习60天',
      requiredDays: 60,
    },
    {
      id: 'streak-100',
      emoji: '🏆',
      name: '百日王者',
      description: '连续练习100天',
      requiredDays: 100,
    },
  ];

  return badgeDefinitions.map((badge) => ({
    ...badge,
    earned: longestStreak >= badge.requiredDays,
    earnedDate: longestStreak >= badge.requiredDays ? new Date().toISOString().split('T')[0] : null,
  }));
}

// ============================================================================
// Encouraging Messages
// ============================================================================

/**
 * Get an encouraging message based on practice time and streak
 *
 * @param practiceTimeMinutes - Practice time in minutes
 * @param streakDays - Current streak days
 * @returns Encouraging message
 */
export function getEncouragingMessage(
  practiceTimeMinutes: number,
  streakDays: number
): string {
  // No practice
  if (practiceTimeMinutes === 0) {
    if (streakDays >= 7) {
      return `🔥 已坚持${streakDays}天，今天继续加油！`;
    }
    return '🌟 开始今天的练习吧！';
  }

  // Short practice (< 5 min)
  if (practiceTimeMinutes < 5) {
    if (streakDays >= 7) {
      return `🔥 ${streakDays}天坚持，再练一会！`;
    }
    return '💪 好的开始，继续努力！';
  }

  // Moderate practice (5-10 min)
  if (practiceTimeMinutes < 10) {
    if (streakDays >= 14) {
      return `⚡ ${streakDays}天大神，练习${Math.round(practiceTimeMinutes)}分钟！`;
    }
    return `🎯 练习${Math.round(practiceTimeMinutes)}分钟，很棒！`;
  }

  // Good practice (10-20 min)
  if (practiceTimeMinutes < 20) {
    if (streakDays >= 30) {
      return `🌟 ${streakDays}天之星，${Math.round(practiceTimeMinutes)}分钟练习！`;
    }
    return `✨ 练习${Math.round(practiceTimeMinutes)}分钟，表现优秀！`;
  }

  // Heavy practice (20-30 min)
  if (practiceTimeMinutes < 30) {
    if (streakDays >= 60) {
      return `💫 ${streakDays}天冠军，${Math.round(practiceTimeMinutes)}分钟！`;
    }
    return `🏅 ${Math.round(practiceTimeMinutes)}分钟，超级努力！`;
  }

  // Excellent practice (30+ min)
  if (streakDays >= 100) {
    return `🏆 ${streakDays}天王者，${Math.round(practiceTimeMinutes)}分钟传奇！`;
  }
  return `🎉 ${Math.round(practiceTimeMinutes)}分钟，太厉害了！`;
}

// ============================================================================
// Tooltip Content
// ============================================================================

/**
 * Format tooltip content for a calendar day
 *
 * @param day - Calendar day data
 * @param streakDays - Current streak for context
 * @returns Tooltip content
 */
export function formatTooltipContent(
  day: CalendarDay,
  streakDays: number
): DayTooltipContent {
  const dateObj = parseISO(day.date);
  const formattedDate = format(dateObj, 'M月d日 EEEE', { locale: zhCN });

  const practiceTimeMinutes = day.practiceTimeSeconds / 60;
  const practiceTimeText =
    practiceTimeMinutes === 0
      ? '未练习'
      : practiceTimeMinutes < 1
      ? '不到1分钟'
      : `${Math.round(practiceTimeMinutes)}分钟`;

  const accuracyText = day.hasData ? `${Math.round(day.avgAccuracy * 100)}%` : '-';

  const message = getEncouragingMessage(practiceTimeMinutes, streakDays);

  return {
    date: formattedDate,
    practiceTime: practiceTimeText,
    sessionsCount: day.sessionsCount,
    wordsPracticed: day.wordsPracticed,
    accuracy: accuracyText,
    message,
  };
}

// ============================================================================
// Format Utilities
// ============================================================================

/**
 * Format practice time in a child-friendly way
 *
 * @param seconds - Practice time in seconds
 * @returns Formatted time string
 */
export function formatPracticeTime(seconds: number): string {
  const minutes = Math.round(seconds / 60);

  if (minutes === 0) {
    return '未练习';
  }

  if (minutes < 1) {
    return '不到1分钟';
  }

  if (minutes < 60) {
    return `${minutes}分钟`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (remainingMinutes === 0) {
    return `${hours}小时`;
  }

  return `${hours}小时${remainingMinutes}分钟`;
}

/**
 * Format date range for display
 *
 * @param start - Start date string (YYYY-MM-DD)
 * @param end - End date string (YYYY-MM-DD)
 * @returns Formatted date range string
 */
export function formatDateRange(start: string, end: string): string {
  const startDate = parseISO(start);
  const endDate = parseISO(end);

  if (!isValid(startDate) || !isValid(endDate)) {
    return '';
  }

  const startFormatted = format(startDate, 'yyyy年M月d日', { locale: zhCN });
  const endFormatted = format(endDate, 'yyyy年M月d日', { locale: zhCN });

  return `${startFormatted} - ${endFormatted}`;
}
