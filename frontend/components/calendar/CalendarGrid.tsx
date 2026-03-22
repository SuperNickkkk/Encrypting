'use client';

import { CalendarDay } from './CalendarDay';
import type { CalendarWeek, ColorScheme } from '@/types/calendar';

interface CalendarGridProps {
  /** Weeks to display */
  weeks: CalendarWeek[];
  /** Color scheme */
  colorScheme: ColorScheme;
  /** Current streak for context */
  streakDays: number;
}

/**
 * GitHub-style calendar grid layout
 *
 * Displays days in a 7-column grid (days of week) with 52-53 rows (weeks).
 * Includes day labels (日一二三四五六) on the left.
 */
export function CalendarGrid({ weeks, colorScheme, streakDays }: CalendarGridProps) {
  const dayLabels = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[600px]">
        {/* Day labels */}
        <div className="flex mb-1">
          <div className="w-6 flex-shrink-0" /> {/* Spacer for labels */}
          <div className="flex flex-1">
            {dayLabels.map((label) => (
              <div
                key={label}
                className="flex-1 text-center text-xs text-gray-500 font-medium"
              >
                {label}
              </div>
            ))}
          </div>
        </div>

        {/* Calendar grid */}
        <div className="flex">
          {/* Week row labels */}
          <div className="w-6 flex-shrink-0 flex flex-col">
            {weeks.map((week) => (
              <div
                key={week.weekNumber}
                className="flex-1 flex items-center justify-center text-xs text-gray-400"
              >
                {week.weekNumber}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="flex-1 flex flex-col gap-[2px]">
            {weeks.map((week) => (
              <div key={week.weekNumber} className="flex gap-[2px]">
                {week.days.map((day) => (
                  <div key={day.date} className="flex-1 flex justify-center">
                    <CalendarDay
                      day={day}
                      colorScheme={colorScheme}
                      streakDays={streakDays}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
