'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarHeader } from './CalendarHeader';
import { CalendarGrid } from './CalendarGrid';
import { CalendarLegend } from './CalendarLegend';
import { CalendarMotivation } from './CalendarMotivation';
import type { CalendarData, StreakInfo, AchievementBadge, ColorScheme } from '@/types/calendar';
import { COLOR_SCHEMES } from '@/lib/calendar-utils';

interface PracticeCalendarProps {
  /** Number of days to display (default: 365) */
  daysToDisplay?: number;
}

interface CalendarState {
  calendar: CalendarData | null;
  streaks: StreakInfo | null;
  badges: AchievementBadge[] | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Main practice calendar component
 *
 * GitHub-style contribution calendar for children's English typing practice.
 * Displays daily practice time using color intensity with motivational elements.
 */
export function PracticeCalendar({ daysToDisplay = 365 }: PracticeCalendarProps) {
  const [colorScheme, setColorScheme] = useState<ColorScheme>('rainbow');
  const [state, setState] = useState<CalendarState>({
    calendar: null,
    streaks: null,
    badges: null,
    isLoading: true,
    error: null,
  });

  // Load color scheme from localStorage
  useEffect(() => {
    const savedScheme = localStorage.getItem('calendar-color-scheme') as ColorScheme;
    if (savedScheme && COLOR_SCHEMES[savedScheme]) {
      setColorScheme(savedScheme);
    }
  }, []);

  // Fetch calendar data
  useEffect(() => {
    async function fetchCalendarData() {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/english';
        const response = await fetch(
          `${basePath}/api/calendar?days=${daysToDisplay}`,
          {
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );

        if (!response.ok) {
          throw new Error('获取日历数据失败');
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.error || '未知错误');
        }

        setState({
          calendar: result.data.calendar,
          streaks: result.data.streaks,
          badges: result.data.badges,
          isLoading: false,
          error: null,
        });
      } catch (err) {
        console.error('Failed to fetch calendar data:', err);
        setState({
          calendar: null,
          streaks: null,
          badges: null,
          isLoading: false,
          error: String(err),
        });
      }
    }

    fetchCalendarData();
  }, [daysToDisplay]);

  // Save color scheme to localStorage
  const handleColorSchemeChange = (scheme: ColorScheme) => {
    setColorScheme(scheme);
    localStorage.setItem('calendar-color-scheme', scheme);
  };

  // Loading state
  if (state.isLoading) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-3xl font-bold text-gray-800">📅 练习日历</h2>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-500 border-r-transparent"></div>
            <p className="mt-2 text-gray-600">加载中...</p>
          </div>
        </div>
      </div>
    );
  }

  // Error state - show empty calendar instead of error
  if (state.error || !state.calendar || !state.streaks || !state.badges) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-3xl font-bold text-gray-800">📅 练习日历</h2>
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="text-4xl mb-2">🌟</div>
            <p className="text-gray-600 mb-2">还没有练习记录</p>
            <p className="text-sm text-gray-500">开始第一次练习吧！</p>
          </div>
        </div>
      </div>
    );
  }

  const { calendar, streaks, badges } = state;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl bg-white p-6 shadow-xl"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-3xl font-bold text-gray-800">📅 练习日历</h2>

        {/* Color scheme selector */}
        <div className="flex gap-1">
          {(Object.keys(COLOR_SCHEMES) as ColorScheme[]).map((scheme) => (
            <motion.button
              key={scheme}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleColorSchemeChange(scheme)}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                colorScheme === scheme
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {COLOR_SCHEMES[scheme].name}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Statistics header */}
      <CalendarHeader
        streaks={streaks}
        totalPracticeDays={calendar.totalPracticeDays}
        totalPracticeTimeSeconds={calendar.totalPracticeTimeSeconds}
      />

      {/* Calendar grid */}
      <div className="mb-4">
        <CalendarGrid
          weeks={calendar.weeks}
          colorScheme={colorScheme}
          streakDays={streaks.currentStreak}
        />
      </div>

      {/* Legend */}
      <div className="mb-4">
        <CalendarLegend colorScheme={colorScheme} />
      </div>

      {/* Motivation section */}
      <CalendarMotivation badges={badges} currentStreak={streaks.currentStreak} />
    </motion.div>
  );
}
