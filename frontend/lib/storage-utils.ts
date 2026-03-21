/**
 * 存储清理和诊断工具
 */

import { storageManager } from './storage-manager';

/**
 * 清理损坏的存储数据
 */
export function clearCorruptedStorage(): void {
  try {
    console.log('🧹 开始清理存储数据...');

    // 获取所有存储的键
    const keysToCheck = [
      'eng-typing-progress',
      'eng-typing-session',
    ];

    for (const key of keysToCheck) {
      try {
        const value = localStorage.getItem(key);
        if (value) {
          console.log(`📦 检查 "${key}":`, value.length, 'bytes');
          // 尝试解析 JSON 验证完整性
          try {
            JSON.parse(value);
            console.log(`✅ "${key}" 数据完整`);
          } catch (parseError) {
            console.error(`❌ "${key}" 数据损坏，删除...`);
            localStorage.removeItem(key);
          }
        }
      } catch (error) {
        console.error(`❌ 检查 "${key}" 时出错:`, error);
        localStorage.removeItem(key);
      }
    }

    console.log('✅ 存储清理完成');
  } catch (error) {
    console.error('❌ 存储清理失败:', error);
  }
}

/**
 * 诊断存储健康状态
 */
export function diagnoseStorage(): {
  healthy: boolean;
  issues: string[];
  info: ReturnType<typeof storageManager.getStorageInfo>;
} {
  const issues: string[] = [];
  const info = storageManager.getStorageInfo();

  // 检查存储使用率
  if (info.percentage > 80) {
    issues.push(`存储使用率过高: ${info.percentage.toFixed(1)}%`);
  }

  // 检查各个键的数据完整性
  const keysToCheck = [
    'eng-typing-progress',
    'eng-typing-session',
  ];

  for (const key of keysToCheck) {
    try {
      const value = localStorage.getItem(key);
      if (value) {
        try {
          JSON.parse(value);
        } catch (parseError) {
          issues.push(`键 "${key}" 数据损坏: ${parseError}`);
        }
      }
    } catch (error) {
      issues.push(`读取键 "${key}" 失败: ${error}`);
    }
  }

  return {
    healthy: issues.length === 0,
    issues,
    info,
  };
}

/**
 * 导出存储数据（用于备份）
 */
export function exportStorageData(): string {
  const data: Record<string, string> = {};

  const keysToExport = [
    'eng-typing-progress',
    'eng-typing-session',
  ];

  for (const key of keysToExport) {
    const value = localStorage.getItem(key);
    if (value) {
      data[key] = value;
    }
  }

  return JSON.stringify(data, null, 2);
}

/**
 * 导入存储数据（用于恢复）
 */
export function importStorageData(jsonData: string): boolean {
  try {
    const data = JSON.parse(jsonData);

    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string') {
        localStorage.setItem(key, value);
        console.log(`✅ 已导入 "${key}"`);
      }
    }

    return true;
  } catch (error) {
    console.error('❌ 导入失败:', error);
    return false;
  }
}

/**
 * 重置所有应用数据
 */
export function resetAllData(): void {
  if (!confirm('确定要清除所有学习进度吗？此操作不可恢复！')) {
    return;
  }

  try {
    localStorage.removeItem('eng-typing-progress');
    localStorage.removeItem('eng-typing-session');
    console.log('✅ 所有数据已清除');

    // 刷新页面以重置状态
    window.location.reload();
  } catch (error) {
    console.error('❌ 清除数据失败:', error);
  }
}
