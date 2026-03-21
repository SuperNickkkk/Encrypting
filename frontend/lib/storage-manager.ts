/**
 * 存储管理器 - 解决 localStorage 并发写入问题
 *
 * 问题：
 * - Zustand persist 中间件在快速更新时会触发并发写入
 * - localStorage 不支持并发操作，导致数据冲突
 *
 * 解决方案：
 * - 使用写队列序列化所有存储操作
 * - 添加防抖机制，避免频繁写入
 * - 错误处理和恢复
 */

interface QueuedWrite {
  key: string;
  value: string;
  timestamp: number;
}

class StorageManager {
  private writeQueue: QueuedWrite[] = [];
  private isProcessing: boolean = false;
  private debounceTimers: Map<string, NodeJS.Timeout> = new Map();
  private pendingValues: Map<string, string> = new Map();

  /**
   * 带防抖的写入操作
   * @param key 存储键
   * @param value 存储值
   * @param delay 防抖延迟（毫秒），默认100ms
   */
  write(key: string, value: string, delay: number = 100): void {
    // 保存待写入的值
    this.pendingValues.set(key, value);

    // 清除之前的定时器
    const existingTimer = this.debounceTimers.get(key);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // 设置新的防抖定时器
    const timer = setTimeout(() => {
      this.enqueueWrite(key, value);
    }, delay);

    this.debounceTimers.set(key, timer);
  }

  /**
   * 将写入操作加入队列
   */
  private enqueueWrite(key: string, value: string): void {
    const write: QueuedWrite = {
      key,
      value,
      timestamp: Date.now(),
    };

    this.writeQueue.push(write);
    this.processQueue();
  }

  /**
   * 处理写入队列（串行执行）
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.writeQueue.length === 0) {
      return;
    }

    this.isProcessing = true;

    while (this.writeQueue.length > 0) {
      const write = this.writeQueue.shift();
      if (!write) break;

      try {
        await this.performWrite(write);
      } catch (error) {
        console.error(`❌ Storage write failed for key "${write.key}":`, error);

        // 如果是并发错误，等待后重试
        if (error instanceof Error && error.message.includes('already active')) {
          await new Promise(resolve => setTimeout(resolve, 50));
          // 重新加入队列重试
          this.writeQueue.unshift(write);
        }
      }
    }

    this.isProcessing = false;
  }

  /**
   * 执行实际的写入操作
   */
  private performWrite(write: QueuedWrite): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        localStorage.setItem(write.key, write.value);
        resolve();
      } catch (error) {
        // 处理 QuotaExceededError
        if (error instanceof DOMException && error.name === 'QuotaExceededError') {
          console.warn('⚠️ localStorage 空间不足，清理旧数据...');

          // 清理旧数据以释放空间
          this.cleanupOldData();

          // 重试一次
          try {
            localStorage.setItem(write.key, write.value);
            resolve();
          } catch (retryError) {
            console.error('❌ 清理后仍然无法保存，数据可能过大');
            reject(retryError);
          }
        } else {
          reject(error);
        }
      }
    });
  }

  /**
   * 清理旧数据以释放空间
   */
  private cleanupOldData(): void {
    try {
      const storageInfo = this.getStorageInfo();
      console.log(`📊 当前存储使用: ${(storageInfo.percentage).toFixed(1)}%`);

      // 清理非关键数据（保留用户数据和单词数据）
      const keysToKeep = ['eng-typing-users', 'eng-typing-words', 'eng-typing-progress'];
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key) && !keysToKeep.includes(key)) {
          localStorage.removeItem(key);
          console.log(`🗑️ 已清理: ${key}`);
        }
      }
    } catch (error) {
      console.error('❌ 清理数据失败:', error);
    }
  }

  /**
   * 读取存储值
   */
  read(key: string): string | null {
    // 检查是否在浏览器环境
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.error(`❌ Storage read failed for key "${key}":`, error);
      return null;
    }
  }

  /**
   * 删除存储值
   */
  remove(key: string): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      localStorage.removeItem(key);
      this.pendingValues.delete(key);
    } catch (error) {
      console.error(`❌ Storage remove failed for key "${key}":`, error);
    }
  }

  /**
   * 清空所有存储
   */
  clear(): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      localStorage.clear();
      this.pendingValues.clear();
      this.writeQueue = [];
    } catch (error) {
      console.error('❌ Storage clear failed:', error);
    }
  }

  /**
   * 获取存储使用情况（调试用）
   */
  getStorageInfo(): { used: number; total: number; percentage: number } {
    if (typeof window === 'undefined') {
      return { used: 0, total: 5 * 1024 * 1024, percentage: 0 };
    }

    let used = 0;
    try {
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          used += localStorage[key].length + key.length;
        }
      }
    } catch (error) {
      console.error('❌ Failed to calculate storage usage:', error);
    }

    const total = 5 * 1024 * 1024; // 5MB (localStorage limit)
    return {
      used,
      total,
      percentage: (used / total) * 100,
    };
  }
}

// 单例实例
export const storageManager = new StorageManager();

/**
 * 自定义 persist storage 配置
 * 使用 storageManager 替代默认的 localStorage
 */
export const customStorage = {
  getItem: (key: string) => {
    const value = storageManager.read(key);
    if (!value) return null;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  },
  setItem: (key: string, value: unknown) => {
    // 使用 100ms 防抖
    const jsonValue = JSON.stringify(value);
    storageManager.write(key, jsonValue, 100);
  },
  removeItem: (key: string) => {
    storageManager.remove(key);
  },
};
