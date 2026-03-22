'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { CalendarDay, ColorScheme } from '@/types/calendar';
import { getDayColor } from '@/lib/calendar-utils';
import { DayTooltip } from './DayTooltip';

interface CalendarDayProps {
  /** Day data */
  day: CalendarDay;
  /** Color scheme */
  colorScheme: ColorScheme;
  /** Current streak for context */
  streakDays: number;
}

/**
 * Single day cell in the practice calendar
 *
 * Displays a colored square based on practice intensity.
 * Shows tooltip on hover with detailed practice information.
 */
export function CalendarDay({ day, colorScheme, streakDays }: CalendarDayProps) {
  const [isHovered, setIsHovered] = useState(false);

  const bgColor = getDayColor(day.intensityLevel, colorScheme);

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <motion.div
        className="h-3 w-3 sm:h-4 sm:w-4 rounded-sm cursor-pointer transition-colors"
        style={{ backgroundColor: bgColor }}
        whileHover={{ scale: 1.2 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        aria-label={`${day.date}: ${day.practiceTimeSeconds}秒`}
      />

      {isHovered && (
        <DayTooltip day={day} streakDays={streakDays} />
      )}
    </div>
  );
}
