/**
 * 头像加载器 - 从 IndexedDB 异步加载头像
 */

import { indexedDBManager } from './indexed-db';

/**
 * 从 IndexedDB 加载头像
 * 如果不存在，返回占位符
 */
export async function loadUserAvatar(userId: string): Promise<string> {
  try {
    const avatar = await indexedDBManager.getAvatar(userId);
    if (avatar) {
      console.log(`✅ Loaded avatar from IndexedDB for user: ${userId}`);
      return avatar;
    }
  } catch (error) {
    console.error('❌ Failed to load avatar from IndexedDB:', error);
  }

  // 返回占位符
  return '🎨';
}

/**
 * 初始化用户头像（在应用启动时调用）
 * 将 localStorage 中的头像迁移到 IndexedDB
 */
export async function migrateAvatarsToIndexedDB(userIds: string[]): Promise<void> {
  if (typeof window === 'undefined') return;

  console.log('🔄 Starting avatar migration to IndexedDB...');

  for (const userId of userIds) {
    try {
      // 从 localStorage 读取用户数据
      const userData = localStorage.getItem('eng-typing-users');
      if (!userData) continue;

      const users = JSON.parse(userData);
      const user = users.state?.users?.find((u: any) => u.id === userId);

      if (user?.avatar && user.avatar.startsWith('data:image/')) {
        // 迁移到 IndexedDB
        await indexedDBManager.saveAvatar(userId, user.avatar);

        // 更新用户数据，移除 base64 头像，使用占位符
        user.avatar = '🎨';
        user._avatarInIndexedDB = true;

        console.log(`✅ Migrated avatar for user: ${userId}`);
      }
    } catch (error) {
      console.error(`❌ Failed to migrate avatar for user ${userId}:`, error);
    }
  }

  // 保存更新后的用户数据
  try {
    const userData = localStorage.getItem('eng-typing-users');
    if (userData) {
      localStorage.setItem('eng-typing-users', userData);
    }
  } catch (error) {
    console.error('❌ Failed to save migrated user data:', error);
  }

  console.log('✅ Avatar migration completed');
}
