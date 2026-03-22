/**
 * Practice Calendar Types
 * GitHub-inspired contribution calendar for children's English typing practice
 */

// ============================================================================
// Core Calendar Types
// ============================================================================

/**
 * Single day data in the calendar
 */
export interface CalendarDay {
  /** Date string in YYYY-MM-DD format */
  date: string;
  /** Practice time in seconds */
  practiceTimeSeconds: number;
  /** Number of practice sessions */
  sessionsCount: number;
  /** Words practiced */
  wordsPracticed: number;
  /** Average accuracy (0-1) */
  avgAccuracy: number;
  /** Intensity level (0-5) for color mapping */
  intensityLevel: 0 | 1 | 2 | 3 | 4 | 5;
  /** Whether this day has any practice data */
  hasData: boolean;
}

/**
 * A week of days (7 days)
 */
export interface CalendarWeek {
  /** Array of 7 days (Sunday to Saturday) */
  days: CalendarDay[];
  /** Week number in the year (1-53) */
  weekNumber: number;
}

/**
 * Complete calendar data structure
 */
export interface CalendarData {
  /** Array of weeks (52-53 weeks in a year) */
  weeks: CalendarWeek[];
  /** Total practice days in the period */
  totalPracticeDays: number;
  /** Total practice time in seconds */
  totalPracticeTimeSeconds: number;
  /** Date range of the calendar */
  dateRange: {
    start: string; // YYYY-MM-DD
    end: string; // YYYY-MM-DD
  };
}

// ============================================================================
// Streak Types
// ============================================================================

/**
 * Streak information
 */
export interface StreakInfo {
  /** Current consecutive days streak */
  currentStreak: number;
  /** Longest consecutive days streak in history */
  longestStreak: number;
  /** Date when current streak started (YYYY-MM-DD) */
  currentStreakStartDate: string | null;
  /** Date when longest streak occurred (YYYY-MM-DD) */
  longestStreakDate: string | null;
}

/**
 * Achievement badge earned by streaks
 */
export interface AchievementBadge {
  /** Unique badge identifier */
  id: string;
  /** Emoji icon for the badge */
  emoji: string;
  /** Badge name */
  name: string;
  /** Description of the achievement */
  description: string;
  /** Days required to earn this badge */
  requiredDays: number;
  /** Whether user has earned this badge */
  earned: boolean;
  /** Date when badge was earned (YYYY-MM-DD) */
  earnedDate: string | null;
}

// ============================================================================
// Color Scheme Types
// ============================================================================

/**
 * Available color schemes for the calendar
 */
export type ColorScheme = 'rainbow' | 'ocean' | 'forest' | 'sunset' | 'purple';

/**
 * Color palette for a single intensity level
 */
export interface IntensityColor {
  /** Level 0 (no practice) */
  level0: string;
  /** Level 1 (light practice) */
  level1: string;
  /** Level 2 (moderate practice) */
  level2: string;
  /** Level 3 (good practice) */
  level3: string;
  /** Level 4 (heavy practice) */
  level4: string;
  /** Level 5 (excellent practice) */
  level5: string;
}

/**
 * Color scheme definition
 */
export interface ColorSchemePalette {
  /** Scheme identifier */
  id: ColorScheme;
  /** Display name */
  name: string;
  /** Colors for each intensity level */
  colors: IntensityColor;
}

// ============================================================================
// Configuration Types
// ============================================================================

/**
 * Calendar configuration options
 */
export interface CalendarConfig {
  /** Number of days to display (default: 365) */
  daysToDisplay: number;
  /** Selected color scheme */
  colorScheme: ColorScheme;
  /** Whether to show week numbers */
  showWeekNumbers: boolean;
  /** Whether to show day labels (日一二三四五六) */
  showDayLabels: boolean;
  /** First day of week (0 = Sunday, 1 = Monday, etc.) */
  firstDayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * Calendar API response
 */
export interface CalendarApiResponse {
  /** Success status */
  success: boolean;
  /** Calendar data if successful */
  data?: {
    calendar: CalendarData;
    streaks: StreakInfo;
    badges: AchievementBadge[];
  };
  /** Error message if failed */
  error?: string;
}

// ============================================================================
// Tooltip Types
// ============================================================================

/**
 * Tooltip content for a calendar day
 */
export interface DayTooltipContent {
  /** Date formatted for display */
  date: string;
  /** Practice time formatted (e.g., "15分钟") */
  practiceTime: string;
  /** Number of sessions */
  sessionsCount: number;
  /** Words practiced */
  wordsPracticed: number;
  /** Accuracy percentage */
  accuracy: string;
  /** Encouraging message */
  message: string;
}
