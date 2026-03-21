/**
 * IndexedDB 头像存储管理器
 *
 * 解决 localStorage 配额限制问题
 * IndexedDB 容量通常为几百 MB，远超 localStorage 的 5MB
 */

const DB_NAME = 'EngTypingDB';
const DB_VERSION = 2; // 升级版本以添加 temp_avatars store
const STORE_NAME = 'avatars';
const TEMP_STORE_NAME = 'temp_avatars';

interface AvatarRecord {
  userId: string;
  avatar: string; // 压缩后的 base64 数据（用于显示）
  originalAvatar?: string; // 原始分辨率的 base64 数据（用于下载）
  timestamp: number;
}

/**
 * 临时头像记录（onboarding 流程中）
 */
interface TempAvatarRecord {
  key: string; // "onboarding_temp_${timestamp}_${index}"
  avatar: string; // 压缩后的头像（用于显示）
  originalAvatar?: string; // 原始分辨率的头像（用于下载）
  timestamp: number;
  index: number;
  features: any; // ZootopiaFeatures
  style: any; // AvatarStyle
}

class IndexedDBManager {
  private db: IDBDatabase | null = null;

  /**
   * 初始化数据库
   */
  async init(): Promise<void> {
    if (this.db) return;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('❌ IndexedDB open failed:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;

        // 验证 temp_avatars store 是否存在
        if (!this.db.objectStoreNames.contains(TEMP_STORE_NAME)) {
          console.warn(`⚠️ 警告: ${TEMP_STORE_NAME} store 不存在！需要重建数据库。`);
          console.warn('💡 解决方法: 在控制台运行 `indexedDB.deleteDatabase("EngTypingDB")` 然后刷新页面');
        } else {
          console.log('✅ IndexedDB initialized, temp_avatars store ready');
        }

        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        const oldVersion = event.oldVersion;
        console.log(`🔄 IndexedDB upgrade: ${oldVersion} → ${DB_VERSION}`);

        // 创建主头像 store
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'userId' });
          console.log('✅ Created IndexedDB store:', STORE_NAME);
        }

        // 创建临时头像 store（版本2新增）
        if (!db.objectStoreNames.contains(TEMP_STORE_NAME)) {
          const tempStore = db.createObjectStore(TEMP_STORE_NAME, { keyPath: 'key' });
          tempStore.createIndex('timestamp', 'timestamp', { unique: false });
          tempStore.createIndex('index', 'index', { unique: false });
          console.log('✅ Created IndexedDB store:', TEMP_STORE_NAME);
        } else {
          console.log('ℹ️ Store already exists:', TEMP_STORE_NAME);
        }

        console.log('📋 Available stores:', Array.from(db.objectStoreNames));
      };
    });
  }

  /**
   * 保存头像
   * @param userId - 用户 ID
   * @param compressedAvatar - 压缩后的头像数据（用于显示）
   * @param originalAvatar - 原始分辨率头像数据（可选，用于下载）
   */
  async saveAvatar(
    userId: string,
    compressedAvatar: string,
    originalAvatar?: string
  ): Promise<void> {
    await this.init();

    console.log('📥 [IndexedDB] saveAvatar called:', {
      userId,
      compressedAvatarLength: compressedAvatar.length,
      compressedAvatarPreview: compressedAvatar.substring(0, 200),
      hasOriginalAvatar: !!originalAvatar,
    });

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      const record: AvatarRecord = {
        userId,
        avatar: compressedAvatar,
        originalAvatar,
        timestamp: Date.now(),
      };

      console.log('💾 [IndexedDB] Record to save:', {
        recordKeys: Object.keys(record),
        avatarLength: record.avatar.length,
        avatarPreview: record.avatar.substring(0, 200),
      });

      const request = store.put(record);

      request.onsuccess = () => {
        const compressedSize = (compressedAvatar.length / 1024).toFixed(1);
        const originalSize = originalAvatar
          ? `${(originalAvatar.length / 1024).toFixed(1)} KB`
          : 'N/A';
        console.log(`✅ Avatar saved to IndexedDB for user: ${userId}`);
        console.log(`   - Compressed: ${compressedSize} KB`);
        console.log(`   - Original: ${originalSize}`);
        resolve();
      };

      request.onerror = () => {
        console.error('❌ Failed to save avatar:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取头像（压缩版本）
   */
  async getAvatar(userId: string): Promise<string | null> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(userId);

      request.onsuccess = () => {
        const record = request.result as AvatarRecord | undefined;

        // Debug logging
        console.log('🔍 [IndexedDB] getAvatar for', userId, ':', {
          hasRecord: !!record,
          recordKeys: record ? Object.keys(record) : [],
          avatarLength: record?.avatar?.length,
          avatarPreview: record?.avatar?.substring(0, 50),
          avatarFull: record?.avatar || null,
        });

        resolve(record?.avatar || null);
      };

      request.onerror = () => {
        console.error('❌ Failed to get avatar:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取原始分辨率头像
   */
  async getOriginalAvatar(userId: string): Promise<string | null> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(userId);

      request.onsuccess = () => {
        const record = request.result as AvatarRecord | undefined;
        // 如果有原始头像，返回原始头像；否则返回压缩版本
        resolve(record?.originalAvatar || record?.avatar || null);
      };

      request.onerror = () => {
        console.error('❌ Failed to get original avatar:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 删除头像
   */
  async deleteAvatar(userId: string): Promise<void> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(userId);

      request.onsuccess = () => {
        console.log(`✅ Avatar deleted from IndexedDB for user: ${userId}`);
        resolve();
      };

      request.onerror = () => {
        console.error('❌ Failed to delete avatar:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 清空所有头像数据（用于修复损坏的数据）
   */
  async clearAllAvatars(): Promise<void> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => {
        console.log('✅ All avatars cleared from IndexedDB');
        resolve();
      };

      request.onerror = () => {
        console.error('❌ Failed to clear avatars:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取存储使用情况
   */
  async getStorageInfo(): Promise<{ count: number; estimatedSize: string }> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const countRequest = store.count();

      countRequest.onsuccess = () => {
        const count = countRequest.result;
        // 估算大小：每个头像大约 20-50KB
        const estimatedSize = `${(count * 30 / 1024).toFixed(1)} KB`;
        resolve({ count, estimatedSize });
      };

      countRequest.onerror = () => {
        console.error('❌ Failed to get storage info:', countRequest.error);
        reject(countRequest.error);
      };
    });
  }

  // ==================== 临时头像管理（Onboarding 流程） ====================

  /**
   * 保存用户的多个头像选项
   */
  async saveAvatarOptions(userId: string, avatarOptions: string[]): Promise<void> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([TEMP_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(TEMP_STORE_NAME);

      // 清除旧的头像选项
      const oldKeysRequest = store.getAllKeys();
      oldKeysRequest.onsuccess = () => {
        const oldKeys = oldKeysRequest.result;
        // 删除旧的头像选项
        oldKeys.forEach(key => {
          if (key.toString().startsWith(`user_${userId}_option_`)) {
            store.delete(key);
          }
        });

        // 保存新的头像选项
        let completed = 0;
        const total = avatarOptions.length;

        avatarOptions.forEach((avatar, index) => {
          const key = `user_${userId}_option_${index}`;
          const record: TempAvatarRecord = {
            key,
            avatar,
            timestamp: Date.now(),
            index,
            features: {},
            style: 'zootopia-cute',
          };

          const request = store.put(record);
          request.onsuccess = () => {
            completed++;
            if (completed === total) {
              console.log(`✅ Saved ${total} avatar options to IndexedDB for user: ${userId}`);
              resolve();
            }
          };
          request.onerror = () => {
            console.error('❌ Failed to save avatar option:', request.error);
            reject(request.error);
          };
        });

        if (total === 0) {
          console.log(`✅ Cleared all avatar options for user: ${userId}`);
          resolve();
        }
      };

      oldKeysRequest.onerror = () => {
        console.error('❌ Failed to get old keys:', oldKeysRequest.error);
        reject(oldKeysRequest.error);
      };
    });
  }

  /**
   * 获取用户的所有头像选项
   */
  async getAvatarOptions(userId: string): Promise<string[]> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([TEMP_STORE_NAME], 'readonly');
      const store = transaction.objectStore(TEMP_STORE_NAME);

      // 查询所有匹配的用户头像选项
      const avatars: string[] = [];
      const request = store.openCursor();

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          const key = cursor.key as string;
          if (key.startsWith(`user_${userId}_option_`)) {
            avatars.push(cursor.value.avatar);
          }
          cursor.continue();
        } else {
          // 排序并返回
          avatars.sort();
          console.log(`📦 Loaded ${avatars.length} avatar options for user: ${userId}`);
          resolve(avatars);
        }
      };

      request.onerror = () => {
        console.error('❌ Failed to get avatar options:', request.error);
        reject(request.error);
      };
    });
  }

  // ==================== 临时头像管理（Onboarding 流程） ====================

  /**
   * 保存临时头像
   * @param index - 头像索引
   * @param compressedAvatar - 压缩后的头像数据
   * @param features - 角色特征
   * @param style - 头像风格
   * @param originalAvatar - 原始分辨率头像数据（可选）
   */
  async saveTempAvatar(
    index: number,
    compressedAvatar: string,
    features: any,
    style: any,
    originalAvatar?: string
  ): Promise<string> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([TEMP_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(TEMP_STORE_NAME);

      const key = `onboarding_temp_${Date.now()}_${index}`;
      const record: TempAvatarRecord = {
        key,
        avatar: compressedAvatar,
        originalAvatar,
        timestamp: Date.now(),
        index,
        features,
        style,
      };

      const request = store.put(record);

      request.onsuccess = () => {
        const compressedSize = (compressedAvatar.length / 1024).toFixed(1);
        const originalSize = originalAvatar
          ? `${(originalAvatar.length / 1024).toFixed(1)} KB`
          : 'N/A';
        console.log(`✅ Temp avatar #${index} saved to IndexedDB`);
        console.log(`   - Compressed: ${compressedSize} KB`);
        console.log(`   - Original: ${originalSize}`);
        resolve(key);
      };

      request.onerror = () => {
        console.error('❌ Failed to save temp avatar:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取所有 onboarding 临时头像（不包括 user_* 头像选项）
   */
  async getAllTempAvatars(): Promise<TempAvatarRecord[]> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([TEMP_STORE_NAME], 'readonly');
      const store = transaction.objectStore(TEMP_STORE_NAME);
      const request = store.openCursor();
      const tempAvatars: TempAvatarRecord[] = [];

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          const record = cursor.value as TempAvatarRecord;
          // 只返回 onboarding 临时头像，不包括 user_* 头像选项
          if (record.key.startsWith('onboarding_temp_')) {
            tempAvatars.push(record);
          }
          cursor.continue();
        } else {
          const sorted = tempAvatars.sort((a, b) => a.index - b.index);
          console.log(`📦 Loaded ${sorted.length} onboarding temp avatars from IndexedDB`);
          resolve(sorted);
        }
      };

      request.onerror = () => {
        console.error('❌ Failed to get temp avatars:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取特定索引的临时头像（包括原始版本）
   */
  async getTempAvatarByIndex(index: number): Promise<TempAvatarRecord | null> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([TEMP_STORE_NAME], 'readonly');
      const store = transaction.objectStore(TEMP_STORE_NAME);
      const indexStore = store.index('index');
      const request = indexStore.get(index);

      request.onsuccess = () => {
        const record = request.result as TempAvatarRecord | undefined;
        resolve(record || null);
      };

      request.onerror = () => {
        console.error('❌ Failed to get temp avatar:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 清理 onboarding 临时头像（保留 user_* 头像选项）
   */
  async clearTempAvatars(): Promise<void> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([TEMP_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(TEMP_STORE_NAME);
      const request = store.openCursor();
      let deleted = 0;
      let scanned = 0;
      const deletedKeys: string[] = [];

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          scanned++;
          const key = cursor.key as string;
          // 只删除 onboarding 临时头像，保留 user_* 头像选项
          if (key.startsWith('onboarding_temp_')) {
            deletedKeys.push(key);
            cursor.delete();
            deleted++;
          }
          cursor.continue();
        } else {
          if (deleted > 0) {
            console.log(`🗑️  Deleted ${deleted} temp avatars:`, deletedKeys.slice(0, 5));
            if (deletedKeys.length > 5) {
              console.log(`   ... and ${deletedKeys.length - 5} more`);
            }
          }
          console.log(`✅ Scanned ${scanned} records, cleared ${deleted} onboarding temp avatars`);
          resolve();
        }
      };

      request.onerror = () => {
        console.error('❌ Failed to clear temp avatars:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 清理过期的 onboarding 临时头像（超过24小时，保留 user_* 头像选项）
   */
  async cleanupExpiredTempAvatars(): Promise<void> {
    await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([TEMP_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(TEMP_STORE_NAME);
      const index = store.index('timestamp');
      const expiredTime = Date.now() - 24 * 60 * 60 * 1000; // 24小时前

      const request = index.openCursor(IDBKeyRange.upperBound(expiredTime));
      let deleted = 0;

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          const key = cursor.value.key as string;
          // 只清理 onboarding 临时头像，保留 user_* 头像选项
          if (key.startsWith('onboarding_temp_')) {
            cursor.delete();
            deleted++;
          }
          cursor.continue();
        } else {
          console.log(`✅ Cleaned up ${deleted} expired onboarding temp avatars`);
          resolve();
        }
      };

      request.onerror = () => {
        console.error('❌ Failed to cleanup expired temp avatars:', request.error);
        reject(request.error);
      };
    });
  }
}

// 单例实例
export const indexedDBManager = new IndexedDBManager();
