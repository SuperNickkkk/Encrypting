/**
 * Practice Calendar API
 * Fetches daily learning stats and returns calendar-formatted data
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { formatCalendarData, calculateStreaks, getAchievementBadges } from '@/lib/calendar-utils';
import type { CalendarApiResponse, CalendarDay } from '@/types/calendar';

/**
 * GET /api/calendar
 *
 * Query parameters:
 * - days: Number of days to display (default: 365)
 * - userId: User ID (optional, defaults to 'temp-user')
 *
 * Returns:
 * - Calendar data with daily stats formatted for GitHub-style grid
 * - Streak information (current and longest)
 * - Achievement badges based on streak history
 */
export async function GET(request: NextRequest) {
  try {
    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const daysParam = searchParams.get('days');
    const userId = request.headers.get('x-user-id') || 'temp-user';

    const daysToDisplay = daysParam ? parseInt(daysParam, 10) : 365;

    // Validate days parameter
    if (isNaN(daysToDisplay) || daysToDisplay < 1 || daysToDisplay > 365 * 2) {
      return NextResponse.json<CalendarApiResponse>(
        {
          success: false,
          error: 'days参数必须在1到730之间',
        },
        { status: 400 }
      );
    }

    // Calculate date range
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - daysToDisplay * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    // Fetch daily stats from Supabase
    const { data: statsData, error: statsError } = await supabase
      .from('learning_stats_daily')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true });

    if (statsError) {
      console.error('Failed to fetch daily stats:', statsError);
      return NextResponse.json<CalendarApiResponse>(
        {
          success: false,
          error: '获取每日统计数据失败',
        },
        { status: 500 }
      );
    }

    // Transform to calendar format
    const stats = statsData || [];
    const calendar = formatCalendarData(stats, daysToDisplay);

    // Flatten all days for streak calculation
    const allDays: CalendarDay[] = [];
    for (const week of calendar.weeks) {
      allDays.push(...week.days);
    }

    const streaks = calculateStreaks(allDays);
    const badges = getAchievementBadges(streaks.longestStreak);

    return NextResponse.json<CalendarApiResponse>({
      success: true,
      data: {
        calendar,
        streaks,
        badges,
      },
    });
  } catch (error) {
    console.error('Calendar API error:', error);
    return NextResponse.json<CalendarApiResponse>(
      {
        success: false,
        error: '服务器错误，请稍后重试',
      },
      { status: 500 }
    );
  }
}
