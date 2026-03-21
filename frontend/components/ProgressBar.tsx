'use client';

import { motion } from 'framer-motion';

interface ProgressBarProps {
  /** 当前进度 */
  current: number;
  /** 总数 */
  total: number;
  /** 星星计数 */
  stars?: number;
  /** 连击数 */
  streak?: number;
}

export function ProgressBar({ current, total, stars = 0, streak = 0 }: ProgressBarProps) {
  const percentage = (current / total) * 100;

  return (
    <div className="flex w-full max-w-3xl flex-col items-center space-y-4 px-6">
      {/* 统计信息 */}
      <div className="flex items-center justify-center space-x-4">
        {/* 进度 */}
        <div className="flex items-center space-x-2 rounded-xl bg-blue-100 px-4 py-2 shadow-lg">
          <span className="text-2xl">📝</span>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-blue-700">练习进度</span>
            <span className="text-lg font-bold text-blue-800">
              {current} / {total}
            </span>
          </div>
        </div>

        {/* 星星 */}
        <motion.div
          className="flex items-center space-x-2 rounded-xl bg-yellow-100 px-4 py-2 shadow-lg"
          animate={stars > 0 ? { scale: [1, 1.1, 1] } : {}}
          transition={{ duration: 0.3 }}
        >
          <span className="text-2xl">⭐</span>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-yellow-700">获得星星</span>
            <span className="text-lg font-bold text-yellow-800">{stars}</span>
          </div>
        </motion.div>

        {/* 连击 */}
        {streak > 1 && (
          <motion.div
            className="flex items-center space-x-2 rounded-xl bg-orange-100 px-4 py-2 shadow-lg"
            animate={{
              scale: [1, 1.05, 1],
              rotate: [0, -2, 2, -2, 0],
            }}
            transition={{
              duration: 0.5,
              repeat: Infinity,
              repeatDelay: 1,
            }}
          >
            <span className="text-2xl">🔥</span>
            <div className="flex flex-col">
              <span className="text-xs font-medium text-orange-700">连击</span>
              <span className="text-lg font-bold text-orange-800">{streak}</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* 进度条 */}
      <div className="w-full">
        <div className="relative h-6 w-full overflow-hidden rounded-full bg-gray-200 shadow-inner">
          {/* 背景进度条 */}
          <motion.div
            className="absolute h-full rounded-full bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500"
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />

          {/* 光泽效果 */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent" />

          {/* 进度百分比 */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-lg font-bold text-white drop-shadow-lg">
              {Math.round(percentage)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
