/**
 * useCategories Hook - 获取分类列表
 *
 * 功能：
 * - 从 categories.json 获取所有分类
 * - 返回 Combobox 组件所需的选项格式
 * - 支持加载状态
 * - 错误处理
 */

'use client';

import { useState, useEffect } from 'react';
import type { ComboboxOption } from '@/components/ui/Combobox';
import type { Category } from '@/types/word';

interface UseCategoriesResult {
  categories: ComboboxOption[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

// 检测 basePath（与 data-loader.tsx 中的逻辑保持一致）
function getBasePath(): string {
  // 优先使用环境变量配置
  const envBasePath = process.env.NEXT_PUBLIC_BASE_PATH;
  if (envBasePath) {
    return envBasePath;
  }

  // 开发环境：检测实际 URL 路径
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const path = window.location.pathname;

    // 生产服务器且路径包含 /english
    if (hostname === '43.129.207.178' && path.startsWith('/english/')) {
      return '/english';
    }

    // 本地开发：如果路径以 /english 开头
    if (path.startsWith('/english')) {
      return '/english';
    }
  }

  // 默认：无 basePath
  return '';
}

export function useCategories(): UseCategoriesResult {
  const [categories, setCategories] = useState<ComboboxOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const basePath = getBasePath();
      console.log('📂 useCategories 使用 basePath:', basePath || '(none)');

      const response = await fetch(`${basePath}/api/categories`);

      if (!response.ok) {
        throw new Error(`分类数据加载失败: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        const categoryOptions: ComboboxOption[] = data.categories.map((c: Category) => ({
          value: c.id,
          label: c.name,
          description: `${c.wordCount} 个单词`,
        }));
        setCategories(categoryOptions);
        console.log(`✅ 分类数据加载成功: ${categoryOptions.length} 个分类`);
      } else {
        throw new Error(data.error || '获取分类列表失败');
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err);
      setError(err instanceof Error ? err.message : '获取分类列表失败');
      setCategories([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  return {
    categories,
    isLoading,
    error,
    refresh: fetchCategories,
  };
}
