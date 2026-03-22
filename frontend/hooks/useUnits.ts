/**
 * useUnits Hook - 获取单元列表
 *
 * 功能：
 * - 从 API 获取所有单元列表
 * - 返回 Combobox 组件所需的选项格式
 * - 支持加载状态
 * - 错误处理
 */

'use client';

import { useState, useEffect } from 'react';
import type { ComboboxOption } from '@/components/ui/Combobox';
import type { WordUnit } from '@/types/upload';

interface UseUnitsResult {
  units: ComboboxOption[];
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

export function useUnits(): UseUnitsResult {
  const [units, setUnits] = useState<ComboboxOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUnits = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const basePath = getBasePath();
      console.log('📂 useUnits 使用 basePath:', basePath || '(none)');

      const response = await fetch(`${basePath}/api/words`);

      if (!response.ok) {
        throw new Error(`单元数据加载失败: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        const unitOptions: ComboboxOption[] = data.units.map((u: WordUnit) => ({
          value: u.id,
          label: u.name,
          description: `${u.wordCount} 个单词`,
        }));
        setUnits(unitOptions);
        console.log(`✅ 单元数据加载成功: ${unitOptions.length} 个单元`);
      } else {
        throw new Error(data.error || '获取单元列表失败');
      }
    } catch (err) {
      console.error('Failed to fetch units:', err);
      setError(err instanceof Error ? err.message : '获取单元列表失败');
      setUnits([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUnits();
  }, []);

  return {
    units,
    isLoading,
    error,
    refresh: fetchUnits,
  };
}
