/**
 * 数据迁移工具
 *
 * 功能：
 * - 从 v1（全局数据）迁移到 v2（按用户隔离）
 * - 处理多用户场景下的数据迁移
 * - 生成迁移报告
 */

import { useProgressStore } from '@/stores/progress-store';
import { useUserStore } from '@/stores/user-store';
import type { Word, UserStats, AppSettings } from '@/types/word';

/** 迁移结果 */
export interface MigrationResult {
  success: boolean;
  migratedUsers: number;
  errors: string[];
  details: {
    userId: string;
    username: string;
    wordsMigrated: number;
    statsMigrated: boolean;
    settingsMigrated: boolean;
  }[];
}

/** v1 数据结构（全局数据） */
interface V1ProgressData {
  words: Word[];
  userStats: UserStats;
  settings: AppSettings;
  currentCategoryId: string | null;
}

/**
 * 从 localStorage 读取 v1 数据
 */
function readV1Data(): V1ProgressData | null {
  try {
    const v1Key = 'eng-typing-progress';
    const v1Raw = localStorage.getItem(v1Key);

    if (!v1Raw) {
      return null;
    }

    const v1Parsed = JSON.parse(v1Raw);

    // 检查是否是 v1 结构
    if (v1Parsed.state?.words !== undefined) {
      return {
        words: v1Parsed.state.words || [],
        userStats: v1Parsed.state.userStats || {
          totalWords: 0,
          masteredWords: 0,
          practicedToday: 0,
          streakDays: 0,
          totalStars: 0,
          lastStudyDate: null,
        },
        settings: v1Parsed.state.settings || {
          soundEnabled: true,
          autoPlayAudio: true,
          dailyGoal: 10,
          language: 'zh',
        },
        currentCategoryId: v1Parsed.state.currentCategoryId || null,
      };
    }

    return null;
  } catch (error) {
    console.error('❌ 读取 v1 数据失败:', error);
    return null;
  }
}

/**
 * 备份 v1 数据
 */
function backupV1Data(v1Data: V1ProgressData): boolean {
  try {
    const backupKey = 'eng-typing-progress-v1-backup';
    localStorage.setItem(backupKey, JSON.stringify(v1Data));
    console.log('✅ v1 数据已备份');
    return true;
  } catch (error) {
    console.error('❌ 备份 v1 数据失败:', error);
    return false;
  }
}

/**
 * 将 v1 数据迁移到 v2 结构
 */
export async function migrateV1ToV2(): Promise<MigrationResult> {
  console.log('🔄 开始数据迁移：v1 → v2');

  const result: MigrationResult = {
    success: false,
    migratedUsers: 0,
    errors: [],
    details: [],
  };

  try {
    // 1. 读取 v1 数据
    const v1Data = readV1Data();
    if (!v1Data) {
      console.log('⚠️ 未检测到 v1 数据，无需迁移');
      result.success = true;
      return result;
    }

    console.log(`📦 检测到 v1 数据：${v1Data.words.length} 个单词`);

    // 2. 备份 v1 数据
    if (!backupV1Data(v1Data)) {
      result.errors.push('备份 v1 数据失败');
      return result;
    }

    // 3. 获取所有用户
    const users = useUserStore.getState().users;
    console.log(`👥 检测到 ${users.length} 个用户`);

    if (users.length === 0) {
      console.log('⚠️ 没有用户，无法迁移数据');
      result.errors.push('没有用户可迁移');
      return result;
    }

    // 4. 为每个用户迁移数据
    const progressStore = useProgressStore.getState();

    for (const user of users) {
      try {
        console.log(`🔄 迁移用户：${user.username} (${user.id})`);

        // 创建用户进度数据
        const userProgress = {
          words: v1Data.words.map((word) => ({
            ...word,
            mastery: {
              ...word.mastery,
              lastAttempt: word.mastery.lastAttempt,
            },
          })),
          userStats: {
            ...v1Data.userStats,
            totalWords: v1Data.words.length,
          },
          settings: { ...v1Data.settings },
          currentCategoryId: v1Data.currentCategoryId,
          masteredWordsCache: null,
          lastCacheUpdate: null,
          lastUpdated: Date.now(),
        };

        // 检查用户是否已有进度数据
        if (progressStore.progressByUser[user.id]) {
          console.log(`⚠️ 用户 ${user.username} 已有进度数据，跳过迁移`);
          result.details.push({
            userId: user.id,
            username: user.username,
            wordsMigrated: 0,
            statsMigrated: false,
            settingsMigrated: false,
          });
          continue;
        }

        // 设置用户进度数据
        progressStore.progressByUser[user.id] = userProgress;
        progressStore.currentUserId = user.id;

        result.details.push({
          userId: user.id,
          username: user.username,
          wordsMigrated: userProgress.words.length,
          statsMigrated: true,
          settingsMigrated: true,
        });

        result.migratedUsers++;
        console.log(`✅ 用户 ${user.username} 迁移完成`);
      } catch (error) {
        const errorMsg = `迁移用户 ${user.username} 失败: ${error}`;
        console.error(`❌ ${errorMsg}`);
        result.errors.push(errorMsg);
      }
    }

    // 5. 清除 v1 数据（可选）
    // try {
    //   localStorage.removeItem('eng-typing-progress');
    //   console.log('✅ v1 数据已清除');
    // } catch (error) {
    //   console.warn('⚠️ 清除 v1 数据失败:', error);
    // }

    result.success = result.migratedUsers > 0;
    console.log(`✅ 数据迁移完成：迁移了 ${result.migratedUsers} 个用户`);

    return result;
  } catch (error) {
    const errorMsg = `数据迁移失败: ${error}`;
    console.error(`❌ ${errorMsg}`);
    result.errors.push(errorMsg);
    return result;
  }
}

/**
 * 验证迁移结果
 */
export function validateMigration(): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const progressStore = useProgressStore.getState();
  const users = useUserStore.getState().users;

  // 1. 检查每个用户是否有进度数据
  for (const user of users) {
    if (!progressStore.progressByUser[user.id]) {
      issues.push(`用户 ${user.username} (${user.id}) 没有进度数据`);
    }
  }

  // 2. 检查当前用户是否设置
  if (!progressStore.currentUserId && users.length > 0) {
    issues.push('当前用户未设置');
  }

  // 3. 检查进度数据完整性
  for (const [userId, progress] of Object.entries(progressStore.progressByUser)) {
    if (!progress.words) {
      issues.push(`用户 ${userId} 的 words 数据缺失`);
    }
    if (!progress.userStats) {
      issues.push(`用户 ${userId} 的 userStats 数据缺失`);
    }
    if (!progress.settings) {
      issues.push(`用户 ${userId} 的 settings 数据缺失`);
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

/**
 * 生成迁移报告
 */
export function generateMigrationReport(result: MigrationResult): string {
  const lines: string[] = [];
  lines.push('========================================');
  lines.push('数据迁移报告');
  lines.push('========================================');
  lines.push('');

  lines.push(`状态: ${result.success ? '✅ 成功' : '❌ 失败'}`);
  lines.push(`迁移用户数: ${result.migratedUsers}`);
  lines.push('');

  if (result.details.length > 0) {
    lines.push('用户详情:');
    for (const detail of result.details) {
      lines.push(`  - ${detail.username} (${detail.userId})`);
      lines.push(`    单词数: ${detail.wordsMigrated}`);
      lines.push(`    统计: ${detail.statsMigrated ? '✅' : '❌'}`);
      lines.push(`    设置: ${detail.settingsMigrated ? '✅' : '❌'}`);
    }
    lines.push('');
  }

  if (result.errors.length > 0) {
    lines.push('错误:');
    for (const error of result.errors) {
      lines.push(`  ❌ ${error}`);
    }
    lines.push('');
  }

  const validation = validateMigration();
  if (validation.issues.length > 0) {
    lines.push('验证问题:');
    for (const issue of validation.issues) {
      lines.push(`  ⚠️ ${issue}`);
    }
  } else {
    lines.push('验证: ✅ 通过');
  }

  lines.push('========================================');

  return lines.join('\n');
}
