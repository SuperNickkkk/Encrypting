'use client';

import { useState } from 'react';
import { PracticeCalendar } from '@/components/calendar/PracticeCalendar';
import { CalendarHeader } from '@/components/calendar/CalendarHeader';
import { CalendarGrid } from '@/components/calendar/CalendarGrid';
import { CalendarLegend } from '@/components/calendar/CalendarLegend';
import { CalendarMotivation } from '@/components/calendar/CalendarMotivation';
import type { CalendarData, StreakInfo, AchievementBadge, ColorScheme } from '@/types/calendar';

/**
 * Calendar Test Page
 * 用于测试练习日历功能的独立页面
 */

// 模拟日历数据
const mockCalendarData: CalendarData = {
  weeks: Array.from({ length: 12 }, (_, weekIndex) => {
    const weekNumber = weekIndex + 1;
    const days: CalendarData['weeks'][0]['days'] = [];

    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      const date = new Date();
      date.setDate(date.getDate() - (12 - weekIndex) * 7 - (6 - dayIndex));

      // 模拟不同强度的练习数据
      const practiceTimeSeconds = Math.random() > 0.3
        ? Math.floor(Math.random() * 6) * 600 // 0-30分钟的随机数据
        : 0;

      const intensityLevel = practiceTimeSeconds === 0
        ? 0
        : practiceTimeSeconds < 300
        ? 1
        : practiceTimeSeconds < 600
        ? 2
        : practiceTimeSeconds < 1200
        ? 3
        : practiceTimeSeconds < 1800
        ? 4
        : 5;

      days.push({
        date: date.toISOString().split('T')[0],
        practiceTimeSeconds,
        sessionsCount: practiceTimeSeconds > 0 ? Math.floor(Math.random() * 5) + 1 : 0,
        wordsPracticed: practiceTimeSeconds > 0 ? Math.floor(Math.random() * 20) + 5 : 0,
        avgAccuracy: practiceTimeSeconds > 0 ? Math.random() * 0.3 + 0.7 : 0,
        intensityLevel,
        hasData: practiceTimeSeconds > 0,
      });
    }

    return { weekNumber, days };
  }),
  totalPracticeDays: 45,
  totalPracticeTimeSeconds: 162000, // 45小时
  dateRange: {
    start: new Date(Date.now() - 84 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  },
};

// 模拟连续数据
const mockStreaks: StreakInfo = {
  currentStreak: 7,
  longestStreak: 14,
  currentStreakStartDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  longestStreakDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
};

// 模拟成就徽章
const mockBadges: AchievementBadge[] = [
  {
    id: 'streak-3',
    emoji: '🌱',
    name: '初出茅庐',
    description: '连续练习3天',
    requiredDays: 3,
    earned: true,
    earnedDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  },
  {
    id: 'streak-7',
    emoji: '🔥',
    name: '坚持一周',
    description: '连续练习7天',
    requiredDays: 7,
    earned: true,
    earnedDate: new Date().toISOString().split('T')[0],
  },
  {
    id: 'streak-14',
    emoji: '⚡',
    name: '双周达人',
    description: '连续练习14天',
    requiredDays: 14,
    earned: true,
    earnedDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  },
  {
    id: 'streak-30',
    emoji: '🌟',
    name: '月度之星',
    description: '连续练习30天',
    requiredDays: 30,
    earned: false,
    earnedDate: null,
  },
  {
    id: 'streak-60',
    emoji: '💫',
    name: '双月冠军',
    description: '连续练习60天',
    requiredDays: 60,
    earned: false,
    earnedDate: null,
  },
  {
    id: 'streak-100',
    emoji: '🏆',
    name: '百日王者',
    description: '连续练习100天',
    requiredDays: 100,
    earned: false,
    earnedDate: null,
  },
];

export default function CalendarTestPage() {
  const [useRealData, setUseRealData] = useState(false);
  const [colorScheme, setColorScheme] = useState<ColorScheme>('rainbow');

  const calendar = useRealData ? null : mockCalendarData;
  const streaks = useRealData ? null : mockStreaks;
  const badges = useRealData ? null : mockBadges;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <a
          href="/"
          className="rounded-xl bg-white px-4 py-2 text-lg font-semibold text-gray-700 shadow-lg transition-colors hover:bg-gray-50"
        >
          ← 返回
        </a>
        <h1 className="text-4xl font-bold text-gray-800">📅 练习日历测试</h1>
        <div className="w-32" />
      </div>

      {/* Controls */}
      <div className="mb-6 rounded-2xl bg-white p-4 shadow-xl">
        <h2 className="mb-3 text-xl font-bold text-gray-800">🎮 测试控制</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setUseRealData(!useRealData)}
            className={`rounded-lg px-4 py-2 font-medium transition-colors ${
              useRealData
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {useRealData ? '🔄 使用模拟数据' : '📡 使用真实数据'}
          </button>

          <div className="flex gap-1 ml-4">
            {([
              ['rainbow', '彩虹'],
              ['ocean', '海洋'],
              ['forest', '森林'],
              ['sunset', '日落'],
              ['purple', '紫色'],
            ] as [ColorScheme, string][]).map(([scheme, name]) => (
              <button
                key={scheme}
                onClick={() => setColorScheme(scheme)}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  colorScheme === scheme
                    ? 'bg-purple-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-sm text-gray-600">
          {useRealData
            ? '📡 正在从 Supabase 获取真实数据...'
            : '🎭 使用模拟数据进行演示'}
        </p>
      </div>

      {/* Calendar Components */}
      {useRealData ? (
        <PracticeCalendar daysToDisplay={84} />
      ) : (
        <div className="space-y-6">
          {/* Main Calendar Component with Mock Data */}
          <div className="rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-3xl font-bold text-gray-800">📅 练习日历</h2>
              <span className="text-sm text-gray-500">模拟数据演示</span>
            </div>

            <CalendarHeader
              streaks={streaks!}
              totalPracticeDays={calendar!.totalPracticeDays}
              totalPracticeTimeSeconds={calendar!.totalPracticeTimeSeconds}
            />

            <div className="mb-4">
              <CalendarGrid
                weeks={calendar!.weeks}
                colorScheme={colorScheme}
                streakDays={streaks!.currentStreak}
              />
            </div>

            <div className="mb-4">
              <CalendarLegend colorScheme={colorScheme} />
            </div>

            <CalendarMotivation badges={badges!} currentStreak={streaks!.currentStreak} />
          </div>

          {/* Individual Component Tests */}
          <div className="rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-2xl font-bold text-gray-800">🧪 组件测试</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl bg-gray-50 p-4">
                <h4 className="font-bold text-gray-800 mb-2">颜色测试 ({colorScheme})</h4>
                <div className="flex gap-2">
                  {[0, 1, 2, 3, 4, 5].map((level) => (
                    <div key={level} className="flex flex-col items-center">
                      <div
                        className="h-8 w-8 rounded"
                        style={{
                          backgroundColor: {
                            rainbow: ['#f3f4f6', '#dbeafe', '#fde68a', '#f9a8d4', '#c4b5fd', '#86efac'],
                            ocean: ['#f3f4f6', '#e0f2fe', '#7dd3fc', '#38bdf8', '#0ea5e9', '#0369a1'],
                            forest: ['#f3f4f6', '#dcfce7', '#86efac', '#4ade80', '#22c55e', '#15803d'],
                            sunset: ['#f3f4f6', '#fed7aa', '#fbbf24', '#f97316', '#ea580c', '#c2410c'],
                            purple: ['#f3f4f6', '#f3e8ff', '#d8b4fe', '#c084fc', '#a855f7', '#7e22ce'],
                          }[colorScheme][level],
                        }}
                      />
                      <span className="text-xs text-gray-600 mt-1">{level}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <h4 className="font-bold text-gray-800 mb-2">数据统计</h4>
                <div className="space-y-1 text-sm">
                  <div>总练习天数: {calendar!.totalPracticeDays}天</div>
                  <div>总练习时长: {Math.round(calendar!.totalPracticeTimeSeconds / 60)}分钟</div>
                  <div>当前连续: {streaks!.currentStreak}天</div>
                  <div>最长连续: {streaks!.longestStreak}天</div>
                  <div>已获得徽章: {badges!.filter((b) => b.earned).length}个</div>
                </div>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="rounded-2xl bg-blue-50 p-6 border-2 border-blue-200">
            <h3 className="mb-3 text-xl font-bold text-blue-800">💡 测试说明</h3>
            <ul className="space-y-2 text-sm text-blue-700">
              <li>🎨 <strong>颜色方案:</strong> 点击上方颜色按钮切换不同主题</li>
              <li>📊 <strong>日历网格:</strong> 鼠标悬停查看每日详情</li>
              <li>🔥 <strong>连续记录:</strong> 模拟当前7天连续，最长14天</li>
              <li>🏆 <strong>成就徽章:</strong> 已获得3个徽章，下一个需30天</li>
              <li>🔄 <strong>真实数据:</strong> 切换到真实数据从 Supabase 加载</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
