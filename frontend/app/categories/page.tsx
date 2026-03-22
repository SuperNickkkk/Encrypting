'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useWords, useProgressStore } from '@/stores/progress-store';

type Category = {
  id: string;
  name: string;
  icon: string;
  color: string;
  wordCount: number;
};

interface DeleteConfirmation {
  show: boolean;
  categoryId: string;
  categoryName: string;
  wordCount: number;
  isDeleteAll?: boolean;
  totalCategories?: number;
  totalWords?: number;
}

export default function CategoriesPage() {
  const words = useWords();
  const setCurrentCategory = useProgressStore((state) => state.setCurrentCategory);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState<DeleteConfirmation>({
    show: false,
    categoryId: '',
    categoryName: '',
    wordCount: 0,
  });

  // 获取分类列表
  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const basePath = getBasePath();
      const response = await fetch(`${basePath}/api/categories`);
      const data = await response.json();
      if (data.success) {
        setCategories(data.categories);
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // 计算每个分类的进度和总单词数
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

  // 计算总单词数（用于全部删除）
  const totalWordsInCategories = categoriesWithProgress.reduce((sum, cat) => sum + cat.total, 0);

  const handleCategoryClick = (categoryId: string) => {
    setCurrentCategory(categoryId);
  };

  // 显示单个删除确认对话框
  const showDeleteConfirm = (categoryId: string, categoryName: string, wordCount: number) => {
    setDeleteConfirmation({
      show: true,
      categoryId,
      categoryName,
      wordCount,
      isDeleteAll: false,
    });
  };

  // 显示全部删除确认对话框
  const showDeleteAllConfirm = () => {
    if (categories.length === 0) {
      alert('没有可删除的分类');
      return;
    }
    setDeleteConfirmation({
      show: true,
      categoryId: '',
      categoryName: '',
      wordCount: 0,
      isDeleteAll: true,
      totalCategories: categories.length,
      totalWords: totalWordsInCategories,
    });
  };

  // 执行删除
  const confirmDelete = async () => {
    setDeletingId(deleteConfirmation.categoryId || 'all');
    setIsDeletingAll(deleteConfirmation.isDeleteAll || false);
    setDeleteConfirmation({ show: false, categoryId: '', categoryName: '', wordCount: 0 });

    try {
      const basePath = getBasePath();

      if (deleteConfirmation.isDeleteAll) {
        // 全部删除
        const response = await fetch(`${basePath}/api/categories?deleteAll=true`, {
          method: 'DELETE',
        });
        const data = await response.json();

        if (data.success) {
          await fetchCategories();
          alert(data.message);
        } else {
          alert(`删除失败：${data.error}`);
        }
      } else {
        // 单个删除
        const response = await fetch(`${basePath}/api/categories?id=${deleteConfirmation.categoryId}`, {
          method: 'DELETE',
        });
        const data = await response.json();

        if (data.success) {
          await fetchCategories();
          alert(data.message);
        } else {
          alert(`删除失败：${data.error}`);
        }
      }
    } catch (error) {
      console.error('Failed to delete category:', error);
      alert('删除失败，请重试');
    } finally {
      setDeletingId(null);
      setIsDeletingAll(false);
    }
  };

  // 取消删除
  const cancelDelete = () => {
    setDeleteConfirmation({ show: false, categoryId: '', categoryName: '', wordCount: 0 });
  };

  function getBasePath(): string {
    const envBasePath = process.env.NEXT_PUBLIC_BASE_PATH;
    if (envBasePath) return envBasePath;

    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (path.startsWith('/english')) {
        return '/english';
      }
    }
    return '';
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-yellow-50 via-orange-50 to-pink-50">
        <div className="text-center">
          <div className="mb-6 text-7xl animate-bounce">🎵</div>
          <h2 className="text-3xl font-bold text-gray-800">加载中...</h2>
        </div>
      </div>
    );
  }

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
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchCategories}
            className="rounded-xl bg-white px-4 py-2 text-lg font-semibold text-gray-700 shadow-lg transition-colors hover:bg-gray-50"
          >
            🔄 刷新
          </button>
          {categories.length > 0 && (
            <button
              onClick={showDeleteAllConfirm}
              disabled={isDeletingAll || categories.length === 0}
              className="rounded-xl bg-red-600 px-4 py-2 text-lg font-semibold text-white shadow-lg transition-colors hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDeletingAll ? '删除中...' : '🗑️ 全部删除'}
            </button>
          )}
        </div>
      </div>

      {/* 分类数量提示 */}
      <div className="mb-4 text-center text-lg text-gray-600">
        共 {categories.length} 个分类
        {categories.length > 0 && (
          <span className="ml-4 text-gray-500">
            ({totalWordsInCategories} 个单词)
          </span>
        )}
      </div>

      {/* 分类网格 */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {categoriesWithProgress.map((category) => (
          <div
            key={category.id}
            className="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl"
          >
            {/* 渐变背景 */}
            <div className={`absolute inset-0 bg-gradient-to-br ${category.color} opacity-0 transition-opacity duration-300 group-hover:opacity-10`} />

            {/* 内容 */}
            <div className="relative">
              {/* 图标和删除按钮 */}
              <div className="mb-3 flex items-start justify-between">
                <div className="text-6xl">{category.icon}</div>
                <button
                  onClick={() => showDeleteConfirm(category.id, category.name, category.total)}
                  disabled={deletingId === category.id || isDeletingAll}
                  className="rounded-lg bg-red-100 p-2 text-red-600 opacity-0 transition-opacity hover:bg-red-200 group-hover:opacity-100 disabled:opacity-50"
                  title="删除分类"
                >
                  {deletingId === category.id ? (
                    <span className="text-sm">删除中...</span>
                  ) : (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  )}
                </button>
              </div>

              {/* 分类名称和练习链接 */}
              <Link
                href="/practice"
                onClick={() => handleCategoryClick(category.id)}
                className="block"
              >
                <h3 className="mb-2 text-xl font-bold text-gray-800 group-hover:text-blue-600 transition-colors">
                  {category.name}
                </h3>

                {/* 统计 */}
                <div className="mb-2 text-base text-gray-600">
                  共 {category.total || category.wordCount} 个单词
                </div>

                {/* 进度条 */}
                {category.total > 0 && (
                  <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full bg-gradient-to-r from-green-400 to-green-600 transition-all duration-500"
                      style={{
                        width: `${Math.min((category.mastered / category.total) * 100, 100)}%`,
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
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* 底部提示 */}
      <div className="mt-8 text-center text-lg text-gray-600">
        💡 点击任意分类开始练习 · 悬停显示删除按钮
      </div>

      {/* 删除确认对话框 */}
      {deleteConfirmation.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-6">
            {/* 警告图标 */}
            <div className="mb-4 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              {deleteConfirmation.isDeleteAll ? (
                <>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">⚠️ 危险操作</h3>
                  <p className="text-red-600 font-semibold">将删除所有分类和单词</p>
                </>
              ) : (
                <>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">确认删除</h3>
                  <p className="text-gray-600">此操作无法撤销</p>
                </>
              )}
            </div>

            {/* 删除详情 */}
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              {deleteConfirmation.isDeleteAll ? (
                <>
                  <p className="text-gray-900 mb-3">
                    <strong className="text-red-600">全部删除模式</strong>
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-red-700">
                      <span className="font-semibold">📁 分类数量：</span>
                      <span>{deleteConfirmation.totalCategories} 个</span>
                    </div>
                    <div className="flex items-center space-x-2 text-red-700">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      <span className="font-semibold">
                        将同时删除 {deleteConfirmation.totalWords} 个单词
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-gray-900 mb-3">
                    即将删除分类：<strong className="text-red-600">{deleteConfirmation.categoryName}</strong>
                  </p>
                  <div className="flex items-center space-x-2 text-red-700">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span className="font-semibold">
                      将同时删除 {deleteConfirmation.wordCount} 个单词
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* 重要提示 */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
              <p className="text-sm text-yellow-800">
                ⚠️ <strong>重要：</strong>此操作将永久删除：
              </p>
              <ul className="mt-2 ml-4 list-disc text-sm text-yellow-700 space-y-1">
                {deleteConfirmation.isDeleteAll ? (
                  <>
                    <li><strong>所有分类</strong>和其中的单词</li>
                    <li>所有单词的练习记录和进度</li>
                    <li>所有相关的单元</li>
                    <li>系统将恢复到初始状态</li>
                  </>
                ) : (
                  <>
                    <li>所有单词的练习记录和进度</li>
                    <li>相关的单元（如果单元变空）</li>
                  </>
                )}
                <li className="font-semibold">无法恢复已删除的数据</li>
              </ul>
            </div>

            {/* 最终确认输入 */}
            {deleteConfirmation.isDeleteAll && (
              <div className="bg-gray-100 rounded-xl p-4 mb-6">
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    id="confirm-all-delete"
                    className="w-4 h-4 mt-0.5 text-red-600"
                  />
                  <span className="text-sm text-gray-700">
                    我确认要删除所有分类和单词，且明白此操作不可撤销
                  </span>
                </label>
              </div>
            )}

            {/* 确认按钮 */}
            <div className="flex space-x-3">
              <button
                onClick={cancelDelete}
                className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-colors"
              >
                取消
              </button>
              <button
                onClick={confirmDelete}
                disabled={deletingId !== null || isDeletingAll}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deletingId || isDeletingAll ? '删除中...' : '确认删除'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
