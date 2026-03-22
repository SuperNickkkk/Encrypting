'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import type { CalendarDay, CalendarWeek, ColorScheme } from '@/types/calendar';
import { getDayColor } from '@/lib/calendar-utils';
import { format, startOfMonth, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { useCurrentUser } from '@/stores/user-store';
import { useCalendarRefresh } from '@/lib/calendar-events';

interface HomeCalendarState {
  weeks: CalendarWeek[];
  isLoading: boolean;
  currentStreak: number;
  totalPracticeDays: number;
}

/**
 * GitHub-style calendar component for home page
 * Shows full year view (52-53 weeks) to encourage daily practice
 * Auto-selects color scheme based on user gender (forest for male, purple for female)
 * Auto-refreshes when practice data updates
 */
export function HomePracticeCalendar() {
  const currentUser = useCurrentUser();
  const [state, setState] = useState<HomeCalendarState>({
    weeks: [],
    isLoading: true,
    currentStreak: 0,
    totalPracticeDays: 0,
  });

  // Get today's date in local timezone (YYYY-MM-DD format)
  const todayDate = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  // Auto-select color scheme based on gender
  const colorScheme: ColorScheme = useMemo(() => {
    if (currentUser?.gender === 'male') {
      return 'forest'; // Forest green for boys
    } else if (currentUser?.gender === 'female') {
      return 'purple'; // Purple for girls
    }
    return 'rainbow'; // Default fallback
  }, [currentUser?.gender]);

  // Fetch calendar data function
  const fetchCalendarData = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true }));

    try {
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/english';
      const response = await fetch(
        `${basePath}/api/calendar?days=365`,
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );

      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          setState({
            weeks: result.data.calendar.weeks,
            isLoading: false,
            currentStreak: result.data.streaks.currentStreak,
            totalPracticeDays: result.data.calendar.totalPracticeDays,
          });
          return;
        }
      }

      // If API fails, show empty state
      setState({
        weeks: [],
        isLoading: false,
        currentStreak: 0,
        totalPracticeDays: 0,
      });
    } catch (err) {
      console.log('Calendar fetch failed, showing empty state:', err);
      setState({
        weeks: [],
        isLoading: false,
        currentStreak: 0,
        totalPracticeDays: 0,
      });
    }
  }, []);

  // Fetch data on mount
  useEffect(() => {
    fetchCalendarData();
  }, [fetchCalendarData]);

  // Listen for calendar refresh events
  useCalendarRefresh(() => {
    fetchCalendarData();
  });

  // Calculate month labels for GitHub-style layout
  const monthLabels = useMemo(() => {
    if (state.weeks.length === 0) return [];

    const labels: { weekIndex: number; month: string }[] = [];
    let lastMonth = '';

    state.weeks.forEach((week, index) => {
      if (week.days.length === 0) return;

      const firstDay = parseISO(week.days[0].date);
      const month = format(firstDay, 'M月', { locale: zhCN });

      if (month !== lastMonth) {
        labels.push({ weekIndex: index, month });
        lastMonth = month;
      }
    });

    return labels;
  }, [state.weeks]);

  if (state.isLoading) {
    return (
      <div className="text-center py-8">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-3 border-solid border-blue-500 border-r-transparent"></div>
        <p className="mt-2 text-sm text-gray-600">加载中...</p>
      </div>
    );
  }

  const hasPracticeData = state.totalPracticeDays > 0;

  return (
    <div className="space-y-4">
      {/* Stats header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-center gap-6"
      >
        <div className="text-center">
          <div className="text-3xl font-bold text-orange-500">
            🔥 {state.currentStreak}
          </div>
          <div className="text-xs text-gray-600">连续天数</div>
        </div>

        <div className="text-center">
          <div className="text-3xl font-bold text-green-500">
            📅 {state.totalPracticeDays}
          </div>
          <div className="text-xs text-gray-600">累计练习</div>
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

      {/* GitHub-style Calendar */}
      <div className="overflow-x-auto">
        <div className="min-w-[700px]">
          {/* Day labels */}
          <div className="flex mb-1 pl-8">
            {['日', '一', '二', '三', '四', '五', '六'].map((day) => (
              <div key={day} className="flex-1 text-center text-xs text-gray-400">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="flex">
            {/* Month labels */}
            <div className="w-8 flex-shrink-0 flex flex-col relative">
              {monthLabels.map(({ weekIndex, month }) => (
                <div
                  key={`${weekIndex}-${month}`}
                  className="absolute text-xs text-gray-500"
                  style={{ top: `${weekIndex * 14 + 2}px` }}
                >
                  {month}
                </div>
              ))}
            </div>

            {/* Weeks grid */}
            <div className="flex-1 flex gap-[2px]">
              {state.weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="flex flex-col gap-[2px]">
                  {week.days.slice(0, 7).map((day, dayIndex) => {
                    const bgColor = getDayColor(day.intensityLevel, colorScheme);
                    const isToday = day.date === todayDate;

                    return (
                      <motion.div
                        key={day.date}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: Math.min(weekIndex * 0.01 + dayIndex * 0.005, 0.5) }}
                        className="relative"
                      >
                        <div
                          className="h-3 w-3 rounded-sm cursor-pointer transition-all hover:scale-125 hover:z-10"
                          style={{ backgroundColor: bgColor }}
                          title={day.hasData ? `${day.date}: ${Math.round(day.practiceTimeSeconds / 60)}分钟` : day.date}
                        />
                        {isToday && (
                          <div className="absolute inset-0 border-2 border-blue-500 rounded-sm pointer-events-none" />
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-2 text-xs text-gray-600">
        <span>练习时长:</span>
        <div className="flex gap-1 items-center">
          <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: getDayColor(0, colorScheme) }} />
          <span>无</span>
          <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: getDayColor(1, colorScheme) }} />
          <span>&lt;5分</span>
          <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: getDayColor(2, colorScheme) }} />
          <span>5-10分</span>
          <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: getDayColor(3, colorScheme) }} />
          <span>10-20分</span>
          <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: getDayColor(4, colorScheme) }} />
          <span>20-30分</span>
          <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: getDayColor(5, colorScheme) }} />
          <span>30+分</span>
        </div>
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
    </div>
  );
}
