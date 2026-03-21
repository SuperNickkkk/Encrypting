'use client';

import Link from 'next/link';
import { useCategories, useWords, useProgressStore } from '@/stores/progress-store';

export default function CategoriesPage() {
  const categories = useCategories();
  const words = useWords();
  const setCurrentCategory = useProgressStore((state) => state.setCurrentCategory);

  // 计算每个分类的进度
  const categoriesWithProgress = categories.map((category) => {
    const categoryWords = words.filter((w) => w.categoryId === category.id);
    const mastered = categoryWords.filter(
      (w) => w.mastery.difficultyLevel === 3 && w.mastery.correctCount >= 5
    ).length;
    const inProgress = categoryWords.filter((w) => w.mastery.attempts > 0).length;

    return {
      ...category,
      total: categoryWords.length,
      mastered,
      inProgress,
    };
  });

  const handleCategoryClick = (categoryId: string) => {
    setCurrentCategory(categoryId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-orange-50 to-pink-50 p-6">
      {/* 头部 */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="rounded-xl bg-white px-4 py-2 text-lg font-semibold text-gray-700 shadow-lg transition-colors hover:bg-gray-50"
        >
          ← 返回
        </Link>
        <h1 className="text-4xl font-bold text-gray-800">🎵 按分类学习</h1>
        <div className="w-20" />
      </div>

      {/* 分类网格 */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {categoriesWithProgress.map((category) => (
          <Link
            key={category.id}
            href="/practice"
            onClick={() => handleCategoryClick(category.id)}
            className="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl"
          >
            {/* 渐变背景 */}
            <div className={`absolute inset-0 bg-gradient-to-br ${category.color} opacity-0 transition-opacity duration-300 group-hover:opacity-10`} />

            {/* 内容 */}
            <div className="relative">
              {/* 图标 */}
              <div className="mb-3 text-6xl">{category.icon}</div>

              {/* 分类名称 */}
              <h3 className="mb-2 text-xl font-bold text-gray-800">{category.name}</h3>

              {/* 统计 */}
              <div className="mb-2 text-base text-gray-600">
                共 {category.total} 个单词
              </div>

              {/* 进度条 */}
              {category.total > 0 && (
                <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full bg-gradient-to-r from-green-400 to-green-600 transition-all duration-500"
                    style={{
                      width: `${(category.mastered / category.total) * 100}%`,
                    }}
                  />
                </div>
              )}

              {/* 进度文本 */}
              <div className="mt-2 text-xs text-gray-500">
                {category.mastered > 0 && `✓ 已掌握 ${category.mastered} 个`}
                {category.inProgress > 0 && ` · 进行中 ${category.inProgress} 个`}
                {category.mastered === 0 && category.inProgress === 0 && '点击开始学习'}
              </div>

              {/* 箭头 */}
              <div className="mt-3 text-2xl text-gray-400 transition-transform duration-300 group-hover:translate-x-2">
                →
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* 底部提示 */}
      <div className="mt-8 text-center text-lg text-gray-600">
        💡 点击任意分类开始练习
      </div>
    </div>
  );
}
