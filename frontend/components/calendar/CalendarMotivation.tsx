'use client';

import { motion } from 'framer-motion';
import type { AchievementBadge } from '@/types/calendar';

interface CalendarMotivationProps {
  /** Achievement badges */
  badges: AchievementBadge[];
  /** Current streak days */
  currentStreak: number;
}

/**
 * Motivational component displaying badges and encouraging messages
 *
 * Shows achievement badges earned by streak milestones.
 * Displays dynamic encouragement based on current streak.
 */
export function CalendarMotivation({ badges, currentStreak }: CalendarMotivationProps) {
  const earnedBadges = badges.filter((b) => b.earned);
  const unearnedBadges = badges.filter((b) => !b.earned);

  // Get next badge to earn
  const nextBadge = unearnedBadges.length > 0 ? unearnedBadges[0] : null;
  const daysUntilNext = nextBadge ? nextBadge.requiredDays - currentStreak : 0;

  return (
    <div className="space-y-4">
      {/* Earned badges */}
      {earnedBadges.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl bg-white p-4 shadow-md"
        >
          <h3 className="text-lg font-bold text-gray-800 mb-3">🎖️ 成就徽章</h3>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {earnedBadges.map((badge) => (
              <motion.div
                key={badge.id}
                whileHover={{ scale: 1.05 }}
                className="rounded-lg bg-gradient-to-br from-yellow-50 to-orange-50 p-3 text-center border border-yellow-200"
              >
                <div className="text-2xl mb-1">{badge.emoji}</div>
                <div className="text-xs font-semibold text-gray-800">{badge.name}</div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Next badge progress */}
      {nextBadge && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-xl bg-white p-4 shadow-md"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl opacity-50">{nextBadge.emoji}</span>
              <span className="text-sm font-medium text-gray-600">下一个徽章</span>
            </div>
            <span className="text-sm text-gray-500">
              还差{daysUntilNext}天
            </span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-blue-400 to-purple-500"
              initial={{ width: 0 }}
              animate={{
                width: `${(currentStreak / nextBadge.requiredDays) * 100}%`,
              }}
              transition={{ duration: 0.5, delay: 0.2 }}
            />
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {nextBadge.name}: {nextBadge.description}
          </div>
        </motion.div>
      )}

      {/* Motivational message */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-xl bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 p-4 border border-blue-200"
      >
        {currentStreak === 0 ? (
          <p className="text-center text-sm text-gray-700">
            🌟 开始练习，建立你的连续记录吧！
          </p>
        ) : currentStreak < 3 ? (
          <p className="text-center text-sm text-gray-700">
            🌱 已经连续{currentStreak}天，继续保持！
          </p>
        ) : currentStreak < 7 ? (
          <p className="text-center text-sm text-gray-700">
            🔥 连续{currentStreak}天，表现很棒！
          </p>
        ) : currentStreak < 14 ? (
          <p className="text-center text-sm text-gray-700">
            ⚡ 连续{currentStreak}天，真厉害！
          </p>
        ) : currentStreak < 30 ? (
          <p className="text-center text-sm text-gray-700">
            🌟 连续{currentStreak}天，坚持就是胜利！
          </p>
        ) : currentStreak < 60 ? (
          <p className="text-center text-sm text-gray-700">
            💫 连续{currentStreak}天，你是超级之星！
          </p>
        ) : currentStreak < 100 ? (
          <p className="text-center text-sm text-gray-700">
            🏆 连续{currentStreak}天，冠军水准！
          </p>
        ) : (
          <p className="text-center text-sm text-gray-700">
            👑 连续{currentStreak}天，传说中的王者！
          </p>
        )}
      </motion.div>
    </div>
  );
}
