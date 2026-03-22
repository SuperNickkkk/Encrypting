'use client';

import { motion, AnimatePresence } from 'framer-motion';
import type { CalendarDay } from '@/types/calendar';
import { formatTooltipContent } from '@/lib/calendar-utils';

interface DayTooltipProps {
  /** Day data to display */
  day: CalendarDay;
  /** Current streak for context */
  streakDays: number;
}

/**
 * Tooltip displaying detailed practice information for a calendar day
 *
 * Shows date, practice time, sessions, words practiced, accuracy,
 * and an encouraging message.
 */
export function DayTooltip({ day, streakDays }: DayTooltipProps) {
  const content = formatTooltipContent(day, streakDays);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 4, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 4, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="absolute z-50 w-48 rounded-lg bg-white p-3 shadow-xl border border-gray-200 pointer-events-none"
        style={{ top: '-180px', left: '-80px' }}
      >
        {/* Date */}
        <div className="text-xs font-semibold text-gray-800 mb-2">
          {content.date}
        </div>

        {/* Stats */}
        <div className="space-y-1 text-xs text-gray-600">
          <div className="flex justify-between">
            <span>练习时长:</span>
            <span className="font-medium text-gray-800">{content.practiceTime}</span>
          </div>
          {day.hasData && (
            <>
              <div className="flex justify-between">
                <span>练习次数:</span>
                <span className="font-medium text-gray-800">{content.sessionsCount}次</span>
              </div>
              <div className="flex justify-between">
                <span>单词数量:</span>
                <span className="font-medium text-gray-800">{content.wordsPracticed}个</span>
              </div>
              <div className="flex justify-between">
                <span>准确率:</span>
                <span className="font-medium text-gray-800">{content.accuracy}</span>
              </div>
            </>
          )}
        </div>

        {/* Encouraging message */}
        <div className="mt-2 pt-2 border-t border-gray-200 text-xs text-blue-600 font-medium">
          {content.message}
        </div>

        {/* Arrow */}
        <div
          className="absolute w-2 h-2 bg-white border-r border-b border-gray-200 transform rotate-45"
          style={{ bottom: '-5px', left: '50%', marginLeft: '-4px' }}
        />
      </motion.div>
    </AnimatePresence>
  );
}
