'use client';

import { motion } from 'framer-motion';
import { Word } from '@/types/word';
import { calculateWeeklyStats } from '@/lib/progress-utils';

interface WeeklyStatsCardsProps {
  words: Word[];
}

/**
 * 本周学习统计卡片组件
 *
 * 显示最近7天的学习数据汇总
 */
export function WeeklyStatsCards({ words }: WeeklyStatsCardsProps) {
  const stats = calculateWeeklyStats(words);

  const statsData = [
    {
      emoji: '📝',
      value: stats.practiceCount,
      label: stats.practiceDays > 0
        ? `练习${stats.practiceCount}次`
        : '开始练习',
      description: stats.practiceDays > 0
        ? `${stats.practiceDays}天活跃`
        : '本周还未开始',
      color: 'text-blue-600',
    },
    {
      emoji: '⏱️',
      value: stats.totalDuration,
      label: `${stats.totalDuration}分钟`,
      description: '累计学习时长',
      color: 'text-purple-600',
    },
    {
      emoji: '🎯',
      value: stats.avgAccuracy,
      label: `${stats.avgAccuracy}%`,
      description: stats.avgAccuracy >= 90
        ? '准确率很棒！'
        : stats.avgAccuracy >= 70
        ? '继续加油！'
        : '多多练习',
      color: stats.avgAccuracy >= 90
        ? 'text-green-600'
        : stats.avgAccuracy >= 70
        ? 'text-orange-600'
        : 'text-red-600',
    },
  ];

  return (
    <div className="rounded-2xl bg-white p-6 shadow-xl">
      <h2 className="mb-4 text-3xl font-bold text-gray-800">📊 本周学习统计</h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statsData.map((stat, index) => (
          <motion.div
            key={stat.emoji}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: index * 0.1 }}
            className="rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 p-5 shadow-md transition-shadow hover:shadow-lg"
          >
            <div className="mb-2 text-4xl">{stat.emoji}</div>
            <div className={`mb-1 text-3xl font-bold ${stat.color}`}>
              {stat.label}
            </div>
            <div className="text-base text-gray-600">{stat.description}</div>
          </motion.div>
        ))}
      </div>

      {/* 鼓励语 */}
      {stats.practiceCount === 0 ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-4 text-center text-gray-500"
        >
          🌟 开始本周的学习之旅吧！
        </motion.p>
      ) : stats.practiceDays >= 5 ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-4 text-center text-gray-500"
        >
          🔥 太棒了！你已经坚持了{stats.practiceDays}天！
        </motion.p>
      ) : null}
    </div>
  );
}
