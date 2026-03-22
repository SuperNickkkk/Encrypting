'use client';

import Link from 'next/link';
import { useUserStats, useWords } from '@/stores/progress-store';
import { MemoryStatusGrid } from '@/components/progress/MemoryStatusGrid';
import { WeeklyStatsCards } from '@/components/progress/WeeklyStatsCards';
import { NeedReinforcementList } from '@/components/progress/NeedReinforcementList';
import { PracticeCalendar } from '@/components/calendar/PracticeCalendar';

export default function ProgressPage() {
  const userStats = useUserStats();
  const words = useWords();

  // 计算分类进度
  const categoryProgress = words.reduce((acc, word) => {
    if (!acc[word.category]) {
      acc[word.category] = { total: 0, mastered: 0, inProgress: 0 };
    }
    acc[word.category].total++;

    // 统一的掌握判断逻辑（与 progress-store.ts 一致）
    if (word.mastery.attempts > 0) {
      const accuracy = word.mastery.correctCount / word.mastery.attempts;
      if (word.mastery.correctCount >= 5 && accuracy >= 0.8) {
        // 已掌握：5次正确 + 80%准确率
        acc[word.category].mastered++;
      } else {
        // 进行中：有练习记录但未达到掌握标准
        acc[word.category].inProgress++;
      }
    }

    return acc;
  }, {} as Record<string, { total: number; mastered: number; inProgress: number }>);

  // 调试日志：输出分类进度
  console.log('📊 分类进度统计:', categoryProgress);
  console.log('📊 总单词数:', words.length);
  console.log('📊 有练习记录的单词数:', words.filter(w => w.mastery.attempts > 0).length);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 p-6">
      {/* 头部 */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="rounded-xl bg-white px-4 py-2 text-lg font-semibold text-gray-700 shadow-lg transition-colors hover:bg-gray-50"
        >
          ← 返回
        </Link>
        <h1 className="text-4xl font-bold text-gray-800">📊 我的学习进度</h1>
        <div className="w-20" />
      </div>

      {/* 统计卡片 */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl bg-white p-5 shadow-xl">
          <div className="text-5xl mb-2">📚</div>
          <div className="text-2xl font-bold text-gray-800">{userStats.totalWords}</div>
          <div className="text-lg text-gray-600">总单词数</div>
          <div className="text-sm text-gray-400 mt-1">当前可用单词</div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-xl">
          <div className="text-5xl mb-2">⭐</div>
          <div className="text-2xl font-bold text-green-600">{userStats.masteredWords}</div>
          <div className="text-lg text-gray-600">已掌握</div>
          <div className="text-xs text-gray-400 mt-1">5次正确 + 80%准确率</div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-xl">
          <div className="text-4xl mb-2">✨</div>
          <div className="text-2xl font-bold text-yellow-600">{userStats.totalStars}</div>
          <div className="text-lg text-gray-600">答对单词数</div>
          <div className="text-sm text-gray-400 mt-1">累计正确次数</div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-xl">
          <div className="text-5xl mb-2">📝</div>
          <div className="text-2xl font-bold text-blue-600">{userStats.practicedToday}</div>
          <div className="text-lg text-gray-600">今日练习</div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-xl">
          <div className="text-5xl mb-2">🔥</div>
          <div className="text-2xl font-bold text-orange-600">{userStats.streakDays}</div>
          <div className="text-lg text-gray-600">连续天数</div>
        </div>
      </div>

      {/* Practice Calendar */}
      <div className="mb-6">
        <PracticeCalendar daysToDisplay={365} />
      </div>

      {/* 记忆状态网格 */}
      <div className="mb-6">
        <MemoryStatusGrid words={words} />
      </div>

      {/* 本周学习统计 */}
      <div className="mb-6">
        <WeeklyStatsCards words={words} />
      </div>

      {/* 需要巩固的单词 */}
      <div className="mb-6">
        <NeedReinforcementList words={words} />
      </div>

      {/* 分类进度 */}
      <div className="rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-3xl font-bold text-gray-800">📁 分类进度</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(categoryProgress).map(([category, progress]) => (
            <div
              key={category}
              className="rounded-xl bg-gray-50 p-4 transition-colors hover:bg-gray-100"
            >
              <div className="mb-2 text-xl font-bold text-gray-800">{category}</div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-base text-gray-600">进度</span>
                <span className="text-base font-semibold text-gray-800">
                  {progress.mastered} / {progress.total}
                </span>
              </div>
              {/* 进度条 */}
              <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full bg-gradient-to-r from-green-400 to-green-600 transition-all duration-500"
                  style={{
                    width: `${(progress.mastered / progress.total) * 100}%`,
                  }}
                />
              </div>
              <div className="mt-2 space-y-1">
                <div className="text-sm text-gray-500">
                  📝 正在学习: {progress.inProgress} 个
                </div>
                {progress.mastered > 0 && (
                  <div className="text-sm text-green-600 font-medium">
                    ⭐ 太棒了！已经掌握 {progress.mastered} 个单词啦！
                  </div>
                )}
                {progress.mastered === 0 && progress.inProgress === 0 && (
                  <div className="text-sm text-blue-500">
                    💡 开始学习这个分类吧！
                  </div>
                )}
                {progress.mastered > 0 && progress.mastered === progress.total && (
                  <div className="text-sm text-yellow-600 font-bold">
                    🎉 哇！这个分类全部掌握啦！
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 儿童友好的说明 */}
        <div className="mt-6 rounded-xl bg-blue-50 p-4 border-2 border-blue-200">
          <h3 className="mb-2 text-lg font-bold text-blue-800">💡 小提示</h3>
          <ul className="space-y-1 text-sm text-blue-700">
            <li>📊 <strong>进度数字</strong>: "3 / 10" 表示你已经掌握了 3 个单词，总共 10 个单词</li>
            <li>📝 <strong>正在学习</strong>: 这些单词你已经开始练习，但还没有完全记住</li>
            <li>⭐ <strong>掌握标准</strong>: 答对 5 次 + 准确率 80%，就能算掌握啦！</li>
            <li>🎯 <strong>小目标</strong>: 每天学习一点点，坚持就是胜利！</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
