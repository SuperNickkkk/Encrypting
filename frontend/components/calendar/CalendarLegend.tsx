'use client';

import { getDayColor } from '@/lib/calendar-utils';
import type { ColorScheme } from '@/types/calendar';

interface CalendarLegendProps {
  /** Current color scheme */
  colorScheme: ColorScheme;
}

/**
 * Legend showing intensity levels and their corresponding colors
 *
 * Displays color intensity guide with child-friendly labels (少, 中, 多, 超多).
 */
export function CalendarLegend({ colorScheme }: CalendarLegendProps) {
  const levels = [
    { level: 0 as const, label: '无' },
    { level: 1 as const, label: '少' },
    { level: 2 as const, label: '中' },
    { level: 3 as const, label: '多' },
    { level: 4 as const, label: '很多' },
    { level: 5 as const, label: '超多' },
  ];

  return (
    <div className="flex items-center gap-2 text-xs text-gray-600">
      <span>练习时长:</span>
      <div className="flex gap-1">
        {levels.map(({ level, label }) => (
          <div key={level} className="flex items-center gap-1">
            <div
              className="h-3 w-3 rounded-sm"
              style={{ backgroundColor: getDayColor(level, colorScheme) }}
            />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
