'use client';

import { motion } from 'framer-motion';
import type { StreakInfo } from '@/types/calendar';
import { formatPracticeTime } from '@/lib/calendar-utils';

interface CalendarHeaderProps {
  /** Streak information */
  streaks: StreakInfo;
  /** Total practice days */
  totalPracticeDays: number;
  /** Total practice time in seconds */
  totalPracticeTimeSeconds: number;
}

/**
 * Calendar header displaying statistics and streaks
 *
 * Shows total practice days, current streak with fire emoji,
 * and longest streak achievement.
 */
export function CalendarHeader({
  streaks,
  totalPracticeDays,
  totalPracticeTimeSeconds,
}: CalendarHeaderProps) {
  const stats = [
    {
      emoji: '📅',
      value: `${totalPracticeDays}天`,
      label: '累计练习',
    },
    {
      emoji: '⏱️',
      value: formatPracticeTime(totalPracticeTimeSeconds),
      label: '练习时长',
    },
    {
      emoji: '🔥',
      value: `${streaks.currentStreak}天`,
      label: '当前连续',
    },
    {
      emoji: '🏆',
      value: `${streaks.longestStreak}天`,
      label: '最长连续',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: index * 0.05 }}
          className="rounded-xl bg-white p-3 shadow-md"
        >
          <div className="text-2xl mb-1">{stat.emoji}</div>
          <div className="text-lg font-bold text-gray-800">{stat.value}</div>
          <div className="text-xs text-gray-600">{stat.label}</div>
        </motion.div>
      ))}
    </div>
  );
}
