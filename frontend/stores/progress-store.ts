import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { shallow } from 'zustand/shallow';
import type { Word, Category, UserStats, AppSettings } from '@/types/word';
import { updateUserStats as calculateUserStats } from '@/lib/stats-manager';
import { customStorage } from '@/lib/storage-manager';
import {
  syncWordProgress,
  syncUserStats,
  syncAppSettings,
  loadWordProgress,
  loadUserStats,
  loadAppSettings,
} from '@/lib/supabase-sync';
import { getCurrentUser } from '@/lib/simple-auth';

// 防抖同步：避免频繁请求 Supabase
let syncDebounceTimer: ReturnType<typeof setTimeout> | null = null;
const SYNC_DEBOUNCE_MS = 3000; // 3秒防抖

function debouncedSyncWord(userId: string, wordId: string, mastery: Word['mastery']) {
  if (syncDebounceTimer) clearTimeout(syncDebounceTimer);
  syncDebounceTimer = setTimeout(async () => {
    try {
      const result = await syncWordProgress(userId, wordId, mastery);
      if (!result.success) {
        console.warn('云端同步单词进度失败:', result.error);
      }
    } catch (err) {
      console.warn('云端同步异常:', err);
    }
  }, SYNC_DEBOUNCE_MS);
}

/** 单个用户的进度数据 */
interface UserProgress {
  words: Word[];
  userStats: UserStats;
  settings: AppSettings;
  currentCategoryId: string | null;
  masteredWordsCache: number | null;
  lastCacheUpdate: number | null;
  lastUpdated: number;
}

interface ProgressState {
  /** 当前活跃用户 ID */
  currentUserId: string | null;
  /** 按用户隔离的进度数据 */
  progressByUser: Record<string, UserProgress>;
  /** 所有分类数据（全局共享） */
  categories: Category[];

  /** 同步状态 */
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncTime: number | null;
  syncError: string | null;

  /** Actions */
  setWords: (words: Word[]) => void;
  setCategories: (categories: Category[]) => void;
  updateWordMastery: (wordId: string, mastery: Partial<Word['mastery']>) => void;
  updateUserStats: (wordsCompleted: number, starsEarned: number) => void;
  setCurrentCategory: (categoryId: string | null) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  resetProgress: () => void;

  /** 用户切换 */
  switchUser: (userId: string) => Promise<void>;
  getCurrentProgress: () => UserProgress | null;

  /** 数据同步 */
  loadFromCloud: () => Promise<{ success: boolean; error?: string }>;
  mergeCloudData: () => Promise<{ success: boolean; merged?: number; error?: string }>;
  syncToCloud: () => Promise<{ success: boolean; error?: string }>;
  clearSyncError: () => void;
}

const INITIAL_USER_STATS: UserStats = {
  totalWords: 0,
  masteredWords: 0,
  practicedToday: 0,
  streakDays: 0,
  totalStars: 0,
  lastStudyDate: null,
};

const INITIAL_SETTINGS: AppSettings = {
  soundEnabled: true,
  autoPlayAudio: true,
  dailyGoal: 10,
  language: 'zh',
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      currentUserId: null,
      progressByUser: {},
      categories: [],
      syncStatus: 'idle',
      lastSyncTime: null,
      syncError: null,

      setWords: (words) => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          console.warn('No current user, cannot set words');
          return;
        }

        const currentProgress = progressByUser[currentUserId] || {
          words: [],
          userStats: INITIAL_USER_STATS,
          settings: INITIAL_SETTINGS,
          currentCategoryId: null,
          masteredWordsCache: null,
          lastCacheUpdate: null,
          lastUpdated: Date.now(),
        };

        set({
          progressByUser: {
            ...progressByUser,
            [currentUserId]: {
              ...currentProgress,
              words,
              lastUpdated: Date.now(),
            },
          },
        });
      },

      setCategories: (categories) => set({ categories }),

      updateWordMastery: (wordId, masteryUpdate) => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          console.warn('No current user, cannot update word mastery');
          return;
        }

        const currentProgress = progressByUser[currentUserId];
        if (!currentProgress) {
          console.warn('No progress data for current user');
          return;
        }

        const { words, userStats, masteredWordsCache, lastCacheUpdate } = currentProgress;
        const updatedWords = words.map((word) =>
          word.id === wordId
            ? { ...word, mastery: { ...word.mastery, ...masteryUpdate } }
            : word
        );

        // 性能优化：使用缓存避免频繁遍历所有单词
        const CACHE_DURATION = 5000; // 5秒缓存
        const now = Date.now();

        let masteredCount: number;
        if (
          masteredWordsCache !== null &&
          lastCacheUpdate !== null &&
          now - lastCacheUpdate < CACHE_DURATION
        ) {
          // 缓存有效，使用缓存值
          masteredCount = masteredWordsCache;
        } else {
          // 缓存失效，重新计算
          // 判断标准：正确次数≥5次 且 准确率≥80%
          masteredCount = updatedWords.filter((w) => {
            if (w.mastery.attempts === 0) return false;
            const accuracy = w.mastery.correctCount / w.mastery.attempts;
            return w.mastery.correctCount >= 5 && accuracy >= 0.8;
          }).length;
        }

        set({
          progressByUser: {
            ...progressByUser,
            [currentUserId]: {
              ...currentProgress,
              words: updatedWords,
              userStats: {
                ...userStats,
                masteredWords: masteredCount,
                totalWords: updatedWords.length,
              },
              masteredWordsCache: masteredCount,
              lastCacheUpdate: now,
              lastUpdated: now,
            },
          },
        });

        // 异步同步到云端（不阻塞 UI）
        const updatedWord = updatedWords.find((w) => w.id === wordId);
        if (updatedWord) {
          debouncedSyncWord(currentUserId, wordId, updatedWord.mastery);
        }
      },

      updateUserStats: (wordsCompleted, starsEarned) => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          console.warn('No current user, cannot update stats');
          return;
        }

        const currentProgress = progressByUser[currentUserId];
        if (!currentProgress) {
          console.warn('No progress data for current user');
          return;
        }

        const newStats = calculateUserStats(currentProgress.userStats, wordsCompleted, starsEarned);
        set({
          progressByUser: {
            ...progressByUser,
            [currentUserId]: {
              ...currentProgress,
              userStats: newStats,
              lastUpdated: Date.now(),
            },
          },
        });
      },

      setCurrentCategory: (categoryId) => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          console.warn('No current user, cannot set category');
          return;
        }

        const currentProgress = progressByUser[currentUserId];
        if (!currentProgress) {
          console.warn('No progress data for current user');
          return;
        }

        set({
          progressByUser: {
            ...progressByUser,
            [currentUserId]: {
              ...currentProgress,
              currentCategoryId: categoryId,
              lastUpdated: Date.now(),
            },
          },
        });
      },

      updateSettings: (settingsUpdate) => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          console.warn('No current user, cannot update settings');
          return;
        }

        const currentProgress = progressByUser[currentUserId];
        if (!currentProgress) {
          console.warn('No progress data for current user');
          return;
        }

        set({
          progressByUser: {
            ...progressByUser,
            [currentUserId]: {
              ...currentProgress,
              settings: { ...currentProgress.settings, ...settingsUpdate },
              lastUpdated: Date.now(),
            },
          },
        });
      },

      /**
       * 切换用户（加载用户的进度数据）
       */
      switchUser: async (userId: string) => {
        const { progressByUser } = get();

        // 1. 检查本地缓存
        if (progressByUser[userId]) {
          console.log(`✅ 从本地缓存加载用户 ${userId} 的进度数据`);
          set({ currentUserId: userId });
          return;
        }

        // 2. 本地无缓存，从云端加载
        console.log(`📥 用户 ${userId} 本地无缓存，从云端加载...`);
        set({ currentUserId: userId, syncStatus: 'syncing' });

        try {
          // 加载单词进度
          const progressResult = await loadWordProgress(userId);
          if (!progressResult.success || !progressResult.data) {
            throw new Error(progressResult.error || '加载单词进度失败');
          }

          // 加载用户统计
          const statsResult = await loadUserStats(userId);
          if (!statsResult.success || !statsResult.data) {
            throw new Error(statsResult.error || '加载用户统计失败');
          }

          // 加载应用设置
          const settingsResult = await loadAppSettings(userId);
          if (!settingsResult.success || !settingsResult.data) {
            throw new Error(settingsResult.error || '加载应用设置失败');
          }

          // 合并云端数据到本地单词列表
          const { categories } = get();
          const cloudProgressMap = progressResult.data;

          // 从分类生成完整的单词列表（如果还没有）
          let baseWords: Word[] = [];
          if (categories.length > 0) {
            // 这里需要从某个地方获取完整的单词列表
            // 暂时使用空数组，后续会从 data-loader 初始化
            baseWords = [];
          }

          // 应用云端进度到单词列表
          const wordsWithProgress = baseWords.map((word) => {
            const cloudMastery = cloudProgressMap[word.id];
            if (cloudMastery) {
              return { ...word, mastery: cloudMastery };
            }
            return word;
          });

          // 缓存到本地
          set({
            progressByUser: {
              ...progressByUser,
              [userId]: {
                words: wordsWithProgress,
                userStats: statsResult.data,
                settings: settingsResult.data,
                currentCategoryId: null,
                masteredWordsCache: null,
                lastCacheUpdate: null,
                lastUpdated: Date.now(),
              },
            },
            syncStatus: 'synced',
            lastSyncTime: Date.now(),
          });

          console.log(`✅ 用户 ${userId} 的进度数据已从云端加载`);
        } catch (err) {
          const error = String(err);
          console.error('❌ 从云端加载用户数据失败:', error);

          // 失败时创建默认进度
          set({
            progressByUser: {
              ...progressByUser,
              [userId]: {
                words: [],
                userStats: INITIAL_USER_STATS,
                settings: INITIAL_SETTINGS,
                currentCategoryId: null,
                masteredWordsCache: null,
                lastCacheUpdate: null,
                lastUpdated: Date.now(),
              },
            },
            syncStatus: 'error',
            syncError: error,
          });
        }
      },

      /**
       * 获取当前用户的进度数据
       */
      getCurrentProgress: () => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          return null;
        }
        return progressByUser[currentUserId] || null;
      },

      /**
       * 从云端加载数据（智能合并）
       */
      loadFromCloud: async () => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          return { success: false, error: '未登录' };
        }

        set({ syncStatus: 'syncing', syncError: null });

        try {
          // 加载单词进度
          const progressResult = await loadWordProgress(currentUserId);
          if (!progressResult.success || !progressResult.data) {
            throw new Error(progressResult.error || '加载单词进度失败');
          }

          // 加载用户统计
          const statsResult = await loadUserStats(currentUserId);
          if (!statsResult.success || !statsResult.data) {
            throw new Error(statsResult.error || '加载用户统计失败');
          }

          // 加载应用设置
          const settingsResult = await loadAppSettings(currentUserId);
          if (!settingsResult.success || !settingsResult.data) {
            throw new Error(settingsResult.error || '加载应用设置失败');
          }

          // 智能合并数据
          const currentProgress = progressByUser[currentUserId];
          if (!currentProgress) {
            throw new Error('当前用户无进度数据');
          }

          const { words } = currentProgress;
          const cloudProgressMap = progressResult.data;

          // 对每个单词进行智能合并
          const mergedWords = words.map((word) => {
            const cloudMastery = cloudProgressMap[word.id];
            if (!cloudMastery) {
              // 云端没有数据，使用本地数据
              return word;
            }

            const localLastAttempt = word.mastery.lastAttempt
              ? new Date(word.mastery.lastAttempt).getTime()
              : 0;
            const cloudLastAttempt = cloudMastery.lastAttempt
              ? new Date(cloudMastery.lastAttempt).getTime()
              : 0;

            // 使用较新的数据
            if (cloudLastAttempt > localLastAttempt) {
              // 云端数据更新
              return {
                ...word,
                mastery: cloudMastery,
              };
            } else {
              // 本地数据更新或相同
              return word;
            }
          });

          // 更新状态
          set({
            progressByUser: {
              ...progressByUser,
              [currentUserId]: {
                ...currentProgress,
                words: mergedWords,
                userStats: statsResult.data,
                settings: settingsResult.data,
                lastUpdated: Date.now(),
              },
            },
            syncStatus: 'synced',
            lastSyncTime: Date.now(),
          });

          console.log('✅ 数据从云端加载完成');
          return { success: true };
        } catch (err) {
          const error = String(err);
          set({
            syncStatus: 'error',
            syncError: error,
          });
          console.error('❌ 从云端加载数据失败:', error);
          return { success: false, error };
        }
      },

      /**
       * 合并云端数据（保留两边的最新数据）
       */
      mergeCloudData: async () => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          return { success: false, error: '未登录' };
        }

        set({ syncStatus: 'syncing', syncError: null });

        try {
          const currentProgress = progressByUser[currentUserId];
          if (!currentProgress) {
            throw new Error('当前用户无进度数据');
          }

          const { words } = currentProgress;
          const progressResult = await loadWordProgress(currentUserId);

          if (!progressResult.success || !progressResult.data) {
            throw new Error(progressResult.error || '加载云端数据失败');
          }

          const cloudProgressMap = progressResult.data;
          let mergedCount = 0;

          const mergedWords = words.map((word) => {
            const cloudMastery = cloudProgressMap[word.id];
            if (!cloudMastery) {
              return word;
            }

            const localLastAttempt = word.mastery.lastAttempt
              ? new Date(word.mastery.lastAttempt).getTime()
              : 0;
            const cloudLastAttempt = cloudMastery.lastAttempt
              ? new Date(cloudMastery.lastAttempt).getTime()
              : 0;

            // 智能合并：取两边的最优值
            if (cloudLastAttempt > localLastAttempt) {
              // 云端更新，使用云端数据
              mergedCount++;
              return {
                ...word,
                mastery: cloudMastery,
              };
            } else if (localLastAttempt > cloudLastAttempt) {
              // 本地更新，保留本地数据（稍后会同步到云端）
              return word;
            } else {
              // 时间相同，保留原数据
              return word;
            }
          });

          set({
            progressByUser: {
              ...progressByUser,
              [currentUserId]: {
                ...currentProgress,
                words: mergedWords,
                lastUpdated: Date.now(),
              },
            },
            syncStatus: 'synced',
            lastSyncTime: Date.now(),
          });

          console.log(`✅ 数据合并完成，合并了 ${mergedCount} 个单词`);
          return { success: true, merged: mergedCount };
        } catch (err) {
          const error = String(err);
          set({
            syncStatus: 'error',
            syncError: error,
          });
          console.error('❌ 合并云端数据失败:', error);
          return { success: false, error };
        }
      },

      /**
       * 手动同步到云端
       */
      syncToCloud: async () => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          return { success: false, error: '未登录' };
        }

        const currentProgress = progressByUser[currentUserId];
        if (!currentProgress) {
          return { success: false, error: '当前用户无进度数据' };
        }

        set({ syncStatus: 'syncing', syncError: null });

        try {
          const { words, userStats, settings } = currentProgress;

          // 批量同步单词进度
          const syncPromises = words
            .filter((w) => w.mastery.attempts > 0)
            .map((w) => syncWordProgress(currentUserId, w.id, w.mastery));

          await Promise.all(syncPromises);

          // 同步用户统计
          await syncUserStats(currentUserId, userStats);

          // 同步应用设置
          await syncAppSettings(currentUserId, settings);

          set({
            syncStatus: 'synced',
            lastSyncTime: Date.now(),
          });

          console.log('✅ 数据同步到云端完成');
          return { success: true };
        } catch (err) {
          const error = String(err);
          set({
            syncStatus: 'error',
            syncError: error,
          });
          console.error('❌ 同步到云端失败:', error);
          return { success: false, error };
        }
      },

      /**
       * 清除同步错误
       */
      clearSyncError: () => {
        set({ syncError: null, syncStatus: 'idle' });
      },

      resetProgress: () => {
        const { currentUserId, progressByUser } = get();
        if (!currentUserId) {
          console.warn('No current user, cannot reset progress');
          return;
        }

        const currentProgress = progressByUser[currentUserId];
        if (!currentProgress) {
          console.warn('No progress data for current user');
          return;
        }

        set({
          progressByUser: {
            ...progressByUser,
            [currentUserId]: {
              ...currentProgress,
              userStats: INITIAL_USER_STATS,
              masteredWordsCache: null,
              lastCacheUpdate: null,
              words: currentProgress.words.map((word) => ({
                ...word,
                mastery: {
                  attempts: 0,
                  correctCount: 0,
                  averageTime: null,
                  lastAttempt: null,
                  difficultyLevel: word.difficultyLevel,
                  nextReview: null,
                  easeFactor: 2.5,
                  interval: 0,
                },
              })),
              lastUpdated: Date.now(),
            },
          },
        });
      },
    }),
    {
      name: 'eng-typing-progress',
      version: 2, // 版本升级，触发数据迁移
      storage: customStorage,
      partialize: (state) => ({
        currentUserId: state.currentUserId,
        progressByUser: state.progressByUser,
        categories: state.categories,
      }),
      // 从 localStorage 恢复后，确保 currentUserId 与 User Store 同步
      onRehydrateStorage: () => (state) => {
        if (!state) return;

        console.log('🔄 Progress Store 恢复完成，currentUserId:', state.currentUserId);

        // 如果 Progress Store 有 currentUserId 但没有对应的数据，创建空数据
        if (state.currentUserId && !state.progressByUser[state.currentUserId]) {
          console.log(`📝 为用户 ${state.currentUserId} 创建空进度数据`);
          state.progressByUser[state.currentUserId] = {
            words: [],
            userStats: INITIAL_USER_STATS,
            settings: INITIAL_SETTINGS,
            currentCategoryId: null,
            masteredWordsCache: null,
            lastCacheUpdate: null,
            lastUpdated: Date.now(),
          };
        }
      },
      migrate: (persistedState: any, version: number) => {
        // 数据迁移：从 v1 (全局数据) 迁移到 v2 (按用户隔离)
        if (version === 1) {
          console.log('🔄 检测到旧版本数据结构，开始迁移...');

          // 获取当前用户 ID（从 user store）
          const userStoreData = localStorage.getItem('eng-typing-users');
          let currentUserId: string | null = null;

          if (userStoreData) {
            try {
              const userData = JSON.parse(userStoreData);
              currentUserId = userData.state?.currentUser?.id || null;
            } catch (err) {
              console.warn('解析用户数据失败:', err);
            }
          }

          // 如果有当前用户，将旧数据迁移到该用户下
          if (currentUserId && persistedState.words) {
            console.log(`✅ 将旧数据迁移到用户 ${currentUserId}`);

            return {
              currentUserId,
              progressByUser: {
                [currentUserId]: {
                  words: persistedState.words || [],
                  userStats: persistedState.userStats || INITIAL_USER_STATS,
                  settings: persistedState.settings || INITIAL_SETTINGS,
                  currentCategoryId: persistedState.currentCategoryId || null,
                  masteredWordsCache: persistedState.masteredWordsCache || null,
                  lastCacheUpdate: persistedState.lastCacheUpdate || null,
                  lastUpdated: Date.now(),
                },
              },
              categories: persistedState.categories || [],
              syncStatus: 'idle',
              lastSyncTime: null,
              syncError: null,
            };
          }

          // 没有当前用户，创建空的新结构
          console.log('⚠️ 没有当前用户，创建空的数据结构');
          return {
            currentUserId: null,
            progressByUser: {},
            categories: persistedState.categories || [],
            syncStatus: 'idle',
            lastSyncTime: null,
            syncError: null,
          };
        }

        return persistedState;
      },
    }
  )
);

// 选择器 hooks
// 使用稳定的 selector，避免无限循环

// 订阅 currentUserId 和 progressByUser，然后计算 words
export const useWords = () => {
  const currentUserId = useProgressStore((state) => state.currentUserId);
  const progressByUser = useProgressStore((state) => state.progressByUser);

  if (!currentUserId) {
    return [];
  }

  return progressByUser[currentUserId]?.words ?? [];
};

export const useCategories = () => useProgressStore((state) => state.categories);

// 订阅 currentUserId 和 progressByUser，然后计算 userStats
export const useUserStats = () => {
  const currentUserId = useProgressStore((state) => state.currentUserId);
  const progressByUser = useProgressStore((state) => state.progressByUser);

  if (!currentUserId) {
    return INITIAL_USER_STATS;
  }

  return progressByUser[currentUserId]?.userStats ?? INITIAL_USER_STATS;
};

// 订阅 currentUserId 和 progressByUser，然后计算 settings
export const useSettings = () => {
  const currentUserId = useProgressStore((state) => state.currentUserId);
  const progressByUser = useProgressStore((state) => state.progressByUser);

  if (!currentUserId) {
    return INITIAL_SETTINGS;
  }

  return progressByUser[currentUserId]?.settings ?? INITIAL_SETTINGS;
};

// 订阅 currentUserId 和 progressByUser，然后计算 currentCategoryId
export const useCurrentCategory = () => {
  const currentUserId = useProgressStore((state) => state.currentUserId);
  const progressByUser = useProgressStore((state) => state.progressByUser);

  if (!currentUserId) {
    return null;
  }

  return progressByUser[currentUserId]?.currentCategoryId ?? null;
};
