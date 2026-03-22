'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { CalendarDay, ColorScheme } from '@/types/calendar';
import { getDayColor, getEncouragingMessage } from '@/lib/calendar-utils';
import { COLOR_SCHEMES } from '@/lib/calendar-utils';

interface HomeCalendarState {
  days: CalendarDay[];
  isLoading: boolean;
  currentStreak: number;
}

/**
 * Simplified calendar component for home page
 * Shows last 7 days to encourage daily practice
 */
export function HomePracticeCalendar() {
  const [colorScheme, setColorScheme] = useState<ColorScheme>('rainbow');
  const [state, setState] = useState<HomeCalendarState>({
    days: [],
    isLoading: true,
    currentStreak: 0,
  });

  // Fetch last 7 days of practice data
  useEffect(() => {
    async function fetchRecentData() {
      setState((prev) => ({ ...prev, isLoading: true }));

      try {
        const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/english';
        const response = await fetch(
          `${basePath}/api/calendar?days=7`,
          {
            headers: { 'Content-Type': 'application/json' },
          }
        );

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            // Flatten all days from weeks
            const allDays: CalendarDay[] = [];
            for (const week of result.data.calendar.weeks) {
              allDays.push(...week.days);
            }

            setState({
              days: allDays.slice(-7), // Last 7 days
              isLoading: false,
              currentStreak: result.data.streaks.currentStreak,
            });
            return;
          }
        }

        // If API fails, show empty state
        setState({
          days: [],
          isLoading: false,
          currentStreak: 0,
        });
      } catch (err) {
        console.log('Calendar fetch failed, showing empty state:', err);
        setState({
          days: [],
          isLoading: false,
          currentStreak: 0,
        });
      }
    }

    fetchRecentData();
  }, []);

  if (state.isLoading) {
    return (
      <div className="text-center py-8">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-3 border-solid border-blue-500 border-r-transparent"></div>
        <p className="mt-2 text-sm text-gray-600">加载中...</p>
      </div>
    );
  }

  const hasPracticeData = state.days.some((d) => d.hasData);

  return (
    <div className="space-y-4">
      {/* Streak display */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex items-center justify-center gap-3"
      >
        <div className="text-center">
          <div className="text-4xl font-bold text-orange-500">
            🔥 {state.currentStreak}
          </div>
          <div className="text-xs text-gray-600">连续天数</div>
        </div>

        {state.currentStreak >= 7 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-3xl"
          >
            🏆
          </motion.div>
        )}
      </motion.div>

      {/* Recent 7 days */}
      <div className="flex justify-center gap-2">
        {state.days.map((day, index) => {
          const bgColor = getDayColor(day.intensityLevel, colorScheme);
          const dayName = ['日', '一', '二', '三', '四', '五', '六'][new Date(day.date).getDay()];
          const isToday = day.date === new Date().toISOString().split('T')[0];

          return (
            <motion.div
              key={day.date}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex flex-col items-center gap-1"
            >
              <div className="text-xs text-gray-500">{dayName}</div>
              <motion.div
                className="h-10 w-10 rounded-lg flex items-center justify-center shadow-md transition-all"
                style={{ backgroundColor: bgColor }}
                whileHover={{ scale: 1.1 }}
                title={day.hasData ? `${Math.round(day.practiceTimeSeconds / 60)}分钟` : '未练习'}
              >
                {day.hasData ? (
                  <span className="text-lg">✓</span>
                ) : isToday ? (
                  <span className="text-xs text-gray-400">今天</span>
                ) : (
                  <span className="text-xs text-gray-400">—</span>
                )}
              </motion.div>
              <div className={`text-xs ${day.hasData ? 'text-green-600 font-semibold' : 'text-gray-400'}`}>
                {day.hasData ? `${Math.round(day.practiceTimeSeconds / 60)}m` : '—'}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Encouraging message */}
      {!hasPracticeData ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-3 bg-blue-50 rounded-lg"
        >
          <p className="text-sm text-blue-700">
            🌟 <span className="font-semibold">开始第一次练习</span>，建立你的学习记录！
          </p>
        </motion.div>
      ) : state.currentStreak === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-3 bg-yellow-50 rounded-lg"
        >
          <p className="text-sm text-yellow-700">
            💪 <span className="font-semibold">坚持每天练习</span>，养成学习好习惯！
          </p>
        </motion.div>
      ) : state.currentStreak < 3 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-3 bg-green-50 rounded-lg"
        >
          <p className="text-sm text-green-700">
            🌱 <span className="font-semibold">坚持{state.currentStreak}天</span>，继续保持！
          </p>
        </motion.div>
      ) : state.currentStreak < 7 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-3 bg-blue-50 rounded-lg"
        >
          <p className="text-sm text-blue-700">
            🔥 <span className="font-semibold">连续{state.currentStreak}天</span>，表现很棒！
          </p>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-3 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg border-2 border-yellow-300"
        >
          <p className="text-sm font-bold text-orange-700">
            🏆 连续{state.currentStreak}天，你是超级之星！
          </p>
        </motion.div>
      )}

      {/* Color scheme selector (small) */}
      <div className="flex justify-center gap-1 mt-2">
        {(Object.keys(COLOR_SCHEMES) as ColorScheme[]).slice(0, 3).map((scheme) => (
          <button
            key={scheme}
            onClick={() => setColorScheme(scheme)}
            className={`w-6 h-6 rounded-full border-2 transition-all ${
              colorScheme === scheme ? 'border-gray-600 scale-110' : 'border-gray-300'
            }`}
            style={{ backgroundColor: COLOR_SCHEMES[scheme].colors.level5 }}
            title={COLOR_SCHEMES[scheme].name}
          />
        ))}
      </div>
    </div>
  );
}
