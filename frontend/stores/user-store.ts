/**
 * 用户状态管理 Store
 *
 * 功能：
 * - 用户档案管理
 * - 多账号支持
 * - 数据持久化（localStorage加密存储）
 * - 头像生成
 * - 家长控制
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { customStorage } from '@/lib/storage-manager';
import {
  createUserProfile,
  cloneUser,
  exportUserToJson,
  importUserFromJson,
  exportAllUsersToJson,
  encodeData,
  decodeData,
  getDefaultAvatar,
  validateUsername,
  validateAge,
  validateParentPin,
} from '@/lib/user-utils';
import type { UserProfile, UserStore, Gender, AvatarStyle, ZootopiaFeatures } from '@/types/user';
import { generateAvatarWithFeatures } from '@/lib/avatar-generator';
import { indexedDBManager } from '@/lib/indexed-db';

// 导入其他 stores（用于用户切换时同步状态）
import { useProgressStore } from '@/stores/progress-store';
import { useSessionStore } from '@/stores/session-store';

// ============================================================================
// User Store
// ============================================================================

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      // ========== 初始状态 ==========
      currentUser: null,
      users: [],
      isFirstTime: true,
      _hasHydrated: false,

      // ========== Actions ==========

      /**
       * 创建新用户
       */
      createUser: (profileData) => {
        // 验证用户名
        const usernameValidation = validateUsername(profileData.username);
        if (!usernameValidation.valid) {
          throw new Error(usernameValidation.error);
        }

        // 验证年龄
        const ageValidation = validateAge(profileData.age);
        if (!ageValidation.valid) {
          throw new Error(ageValidation.error);
        }

        // 创建用户档案
        const newUser = createUserProfile(profileData);

        // 设置默认头像（如果没有提供）
        if (!newUser.avatar) {
          newUser.avatar = getDefaultAvatar(newUser.gender);
        }

        // 添加到用户列表
        set((state) => ({
          users: [...state.users, newUser],
          currentUser: newUser,
          isFirstTime: false,
        }));

        // 同步到 Progress Store，确保答题记录归属新用户
        useProgressStore.getState().switchUser(newUser.id).catch((err) => {
          console.error('❌ 新用户切换进度数据失败:', err);
        });

        return newUser;
      },

      /**
       * 更新用户信息
       */
      updateUser: (id, updates) => {
        set((state) => {
          const users = state.users.map((user) => {
            if (user.id === id) {
              return {
                ...user,
                ...updates,
                updatedAt: new Date().toISOString(),
              };
            }
            return user;
          });

          // 如果更新的是当前用户，同步更新 currentUser
          const currentUser = state.currentUser?.id === id
            ? { ...state.currentUser, ...updates, updatedAt: new Date().toISOString() }
            : state.currentUser;

          return { users, currentUser };
        });
      },

      /**
       * 删除用户
       */
      deleteUser: (id) => {
        set((state) => {
          const users = state.users.filter((u) => u.id !== id);
          // 如果删除的是当前用户，清空currentUser
          const currentUser =
            state.currentUser?.id === id ? null : state.currentUser;
          // 如果没有用户了，标记为首次使用
          const isFirstTime = users.length === 0;
          return {
            users,
            currentUser,
            isFirstTime,
          };
        });
      },

      /**
       * 切换当前用户
       */
      setCurrentUser: (id) => {
        const user = get().users.find((u) => u.id === id);
        if (!user) {
          throw new Error('用户不存在');
        }

        const previousUserId = get().currentUser?.id || null;

        // 更新当前用户
        set({ currentUser: user });

        // 如果用户切换了，执行用户切换逻辑
        if (previousUserId !== id) {
          console.log(`🔄 切换用户: ${previousUserId} → ${id}`);

          // 1. 切换 Progress Store 的用户数据
          useProgressStore.getState().switchUser(id).catch((err) => {
            console.error('❌ 切换用户进度数据失败:', err);
          });

          // 2. 清空 Session Store 的会话数据
          if (previousUserId !== null) {
            useSessionStore.getState().reset();
            console.log('✅ 已清空会话数据');
          }
        }
      },

      /**
       * 退出当前用户
       */
      logout: () => {
        set({ currentUser: null });
      },

      /**
       * 生成AI头像（异步，不阻塞用户）
       *
       * 新的行为：
       * - 立即返回，用户可以继续操作
       * - 头像在后台生成
       * - 生成完成后自动保存并通知
       */
      generateAvatar: async (userId, photoDataUrl, features, style, preferences) => {
        const user = get().users.find((u) => u.id === userId);
        if (!user) {
          throw new Error('用户不存在');
        }

        // 设置生成中状态
        get().updateUser(userId, {
          isAvatarGenerating: true,
          avatar: '⏳', // 占位符
          avatarFeatures: features,
        });

        try {
          console.log('🎨 开始后台头像生成...');

          // 直接调用生成（不使用队列，避免重复）
          const result = await generateAvatarWithFeatures({
            photoDataUrl,
            features,
            style,
            preferences, // 传递兴趣爱好
          });

          // 检查是否使用了降级方案
          if (result.isFallback) {
            console.warn('⚠️ 头像生成失败或使用降级方案，不保存到选项列表');
            get().updateUser(userId, {
              isAvatarGenerating: false, // 清除生成中状态
            });
            return result.avatar; // 返回降级头像，但不保存到 avatarOptions
          }

          console.log('✅ 后台头像生成成功，保存到 IndexedDB');

          // 压缩头像（用于显示），同时保存原始头像（用于下载）
          const { smartCompressAvatar } = await import('../lib/image-compressor');
          const compressedAvatar = await smartCompressAvatar(result.avatar, 50);

          console.log('📦 原始大小:', (result.avatar.length / 1024).toFixed(1), 'KB');
          console.log('🗜️ 压缩后大小:', (compressedAvatar.length / 1024).toFixed(1), 'KB');

          // 步骤 1: 保存当前活跃头像到 IndexedDB（压缩版用于显示，原始版用于下载）
          await indexedDBManager.saveAvatar(userId, compressedAvatar, result.avatar);

          // 步骤 2: 累积头像选项（存实际 base64，非占位符）
          const currentUser = get().users.find(u => u.id === userId);
          const currentOptions = currentUser?.avatarOptions || [];
          // 过滤掉默认头像（SVG/emoji）和占位符，只保留实际 base64 数据
          const existingAIOptions = currentOptions.filter(a =>
            a && a.startsWith('data:') // 只保留 base64 图片
          );
          // 限制最多 3 个头像选项
          const newOptions = [...existingAIOptions, compressedAvatar].slice(-3);

          get().updateUser(userId, {
            avatar: compressedAvatar, // ✅ 直接使用压缩后的头像数据
            avatarFeatures: features,
            avatarStyle: style,
            avatarOptions: newOptions,
            isAvatarGenerating: false, // 清除生成中状态
            _avatarInIndexedDB: true, // ✅ 标记头像在 IndexedDB 中
          });

          // 步骤 2.5: 保存所有头像选项到 IndexedDB（用于刷新后恢复）
          await indexedDBManager.saveAvatarOptions(userId, newOptions);

          console.log('✅ 用户档案已更新（本地 IndexedDB），avatarOptions:', newOptions.length);

          // 步骤 3: 后台上传所有头像选项到 Supabase（不阻塞）
          import('../lib/supabase-storage').then(({ uploadAvatarOptions }) => {
            uploadAvatarOptions(userId, newOptions)
              .then(async (urls) => {
                // urls 是所有头像的 URL 数组
                const currentAvatarUrl = urls[urls.length - 1]; // 最后一个是最新的

                // 更新云端 URL 缓存
                get().updateUser(userId, {
                  _cloudAvatarUrl: currentAvatarUrl,
                  _lastSyncTime: Date.now(),
                });
                console.log('✅ 云端批量上传成功:', urls);

                // 同时更新 Supabase users 表
                try {
                  const { supabase } = await import('../lib/supabase');
                  const { error } = await supabase
                    .from('users')
                    .update({
                      avatar_url: currentAvatarUrl,
                      avatar_urls: urls,  // ✅ 存储所有头像 URL
                    })
                    .eq('local_user_id', userId);

                  if (error) {
                    console.warn('⚠️ 更新云端 avatar_urls 失败:', error);
                  } else {
                    console.log('✅ 云端 avatar_urls 已更新:', urls.length, '个头像');
                  }
                } catch (err) {
                  console.warn('⚠️ 同步 avatar_urls 到数据库失败:', err);
                }
              })
              .catch((error) => {
                console.warn('⚠️ 云端批量上传失败，本地头像已保存:', error);
              });
          });

          // 设置通知标记
          if (typeof window !== 'undefined') {
            localStorage.setItem('avatar-ready-notification', 'true');
          }

          // 显示浏览器通知
          if (typeof window !== 'undefined' && 'Notification' in window) {
            if (Notification.permission === 'default') {
              await Notification.requestPermission();
            }
            if (Notification.permission === 'granted') {
              new Notification('🎨 头像生成完成！', {
                body: `${user.username} 的个性化头像已经准备好啦`,
                icon: '/icon.png',
                tag: `avatar-${userId}`,
              });
            }
          }

          return compressedAvatar;
        } catch (error) {
          console.error('❌ 头像生成失败:', error);

          // 失败后使用默认头像并清除生成中状态
          const defaultAvatar = getDefaultAvatar(user.gender);
          get().updateUser(userId, {
            avatar: defaultAvatar,
            avatarFeatures: features,
            isAvatarGenerating: false, // 清除生成中状态
          });

          throw error;
        }
      },

      /**
       * 更新用户头像
       */
      updateAvatar: (userId, avatar, features) => {
        get().updateUser(userId, {
          avatar,
          avatarFeatures: features,
        });
      },

      /**
       * 导出用户数据
       */
      exportUserData: (id) => {
        const user = get().users.find((u) => u.id === id);
        if (!user) {
          throw new Error('用户不存在');
        }

        return exportUserToJson(user);
      },

      /**
       * 导入用户数据
       */
      importUserData: (jsonData) => {
        try {
          const importedUser = importUserFromJson(jsonData);

          // 检查用户ID是否已存在
          const existingUser = get().users.find((u) => u.id === importedUser.id);

          if (existingUser) {
            // 更新现有用户
            get().updateUser(importedUser.id, importedUser);
          } else {
            // 添加新用户
            set((state) => ({
              users: [...state.users, importedUser],
              isFirstTime: false,
            }));
          }
        } catch (error) {
          throw new Error('导入失败：' + (error as Error).message);
        }
      },

      /**
       * 清空所有数据（需要家长PIN验证）
       */
      clearAllData: () => {
        set({
          users: [],
          currentUser: null,
          isFirstTime: true,
        });
      },

      /**
       * 设置家长PIN码
       */
      setParentPin: (pin) => {
        const validation = validateParentPin(pin);
        if (!validation.valid) {
          throw new Error(validation.error);
        }

        const currentUser = get().currentUser;
        if (!currentUser) {
          throw new Error('没有当前用户');
        }

        get().updateUser(currentUser.id, { parentPin: pin });
      },

      /**
       * 验证家长PIN码
       */
      verifyParentPin: (pin) => {
        const currentUser = get().currentUser;
        if (!currentUser || !currentUser.parentPin) {
          return false;
        }

        return currentUser.parentPin === pin;
      },
    }),
    {
      name: 'eng-typing-users', // localStorage key
      // 持久化配置 - 排除大头像数据，只保存占位符
      partialize: (state) => ({
        // 转换用户数据，用占位符替换大头像数据
        users: state.users.map(user => ({
          ...user,
          // 如果头像在 IndexedDB 中，只保存占位符
          avatar: user._avatarInIndexedDB ? '🎨' : user.avatar,
          // 不保存 avatarOptions 到 localStorage（可能包含大头像数据）
          avatarOptions: undefined,
        })),
        currentUser: state.currentUser ? {
          ...state.currentUser,
          // 如果头像在 IndexedDB 中，只保存占位符
          avatar: state.currentUser._avatarInIndexedDB ? '🎨' : state.currentUser.avatar,
          // 不保存 avatarOptions 到 localStorage
          avatarOptions: undefined,
        } : null,
        isFirstTime: state.isFirstTime,
      }),

      // 使用自定义存储（带写队列和防抖）
      storage: customStorage,

      // 从 localStorage 恢复后，智能同步用户数据（本地优先）
      onRehydrateStorage: () => (state) => {
        if (!state) return;

        // 标记 hydration 完成，解除首页的重定向门控
        useUserStore.setState({ _hasHydrated: true });

        console.log('🔄 从 localStorage 恢复完成，开始智能同步（本地优先）...');

        // 异步智能同步用户数据
        setTimeout(async () => {
          try {
            // 动态导入以避免循环依赖
            const { loadUserFromSupabase } = await import('../lib/supabase-avatar-sync');
            const { indexedDBManager } = await import('../lib/indexed-db');

            // 同步所有用户
            for (const user of state.users) {
              try {
                console.log(`🔄 同步用户 ${user.username}:`, {
                  userId: user.id,
                  avatarType: typeof user.avatar,
                  avatarLength: user.avatar?.length,
                  avatarPreview: user.avatar?.substring(0, 50),
                  _avatarInIndexedDB: user._avatarInIndexedDB,
                });

                // 步骤 1: 检查本地 IndexedDB 是否有头像
                const localAvatar = await indexedDBManager.getAvatar(user.id);

                if (localAvatar) {
                  // ✅ 本地有头像 - 从 IndexedDB 加载实际头像数据
                  console.log(`✅ 用户 ${user.username} 使用本地头像（IndexedDB）`);

                  // 加载实际头像数据并更新到 avatar 字段
                  // localAvatar is already the compressed avatar string
                  state.updateUser(user.id, {
                    avatar: localAvatar, // 使用实际头像数据
                  });

                  // 恢复 avatarOptions（partialize 会剔除它们）
                  try {
                    const savedOptions = await indexedDBManager.getAvatarOptions(user.id);
                    if (savedOptions.length > 0) {
                      state.updateUser(user.id, { avatarOptions: savedOptions });
                      console.log(`📦 恢复 ${savedOptions.length} 个头像选项: ${user.username}`);
                    }
                  } catch (optErr) {
                    console.warn(`⚠️ 恢复头像选项失败: ${user.username}`, optErr);
                  }
                } else {
                  // 步骤 2: 本地无头像，尝试从云端获取
                  console.log(`📥 用户 ${user.username} 本地无头像，尝试从云端恢复...`);

                  const supabaseUser = await loadUserFromSupabase(user.id);

                  if (supabaseUser && supabaseUser.avatar) {
                    console.log(`🔍 从云端获取到头像:`, {
                      username: user.username,
                      avatarType: typeof supabaseUser.avatar,
                      avatarLength: supabaseUser.avatar.length,
                      avatarPreview: supabaseUser.avatar.substring(0, 50),
                      startsWithHttp: supabaseUser.avatar.startsWith('http'),
                      avatarOptionsCount: supabaseUser.avatarOptions?.length || 0,
                    });

                    // ✅ 新增：处理所有头像选项
                    if (supabaseUser.avatarOptions && supabaseUser.avatarOptions.length > 0) {
                      console.log(`📥 从云端下载 ${supabaseUser.avatarOptions.length} 个头像选项...`);

                      const downloadedAvatars: string[] = [];

                      for (let i = 0; i < supabaseUser.avatarOptions.length; i++) {
                        const avatarUrl = supabaseUser.avatarOptions[i];
                        if (!avatarUrl.startsWith('http')) continue;

                        try {
                          console.log(`📥 下载头像 ${i + 1}/${supabaseUser.avatarOptions.length}...`);

                          // 下载头像
                          const response = await fetch(avatarUrl);
                          const blob = await response.blob();

                          // 转换为 base64
                          const base64 = await new Promise<string>((resolve) => {
                            const reader = new FileReader();
                            reader.onloadend = () => resolve(reader.result as string);
                            reader.readAsDataURL(blob);
                          });

                          downloadedAvatars.push(base64);
                        } catch (err) {
                          console.warn(`⚠️ 下载头像 ${i} 失败:`, err);
                        }
                      }

                      if (downloadedAvatars.length > 0) {
                        // 保存所有头像选项到 IndexedDB
                        await indexedDBManager.saveAvatarOptions(user.id, downloadedAvatars);
                        console.log(`✅ 已保存 ${downloadedAvatars.length} 个头像选项到 IndexedDB`);

                        // 使用第一个头像作为当前头像
                        const primaryAvatar = downloadedAvatars[downloadedAvatars.length - 1]; // 最新的是最后一个

                        // 保存当前头像到主存储
                        await indexedDBManager.saveAvatar(user.id, primaryAvatar);

                        // 更新用户状态
                        state.updateUser(user.id, {
                          avatar: primaryAvatar,
                          avatarOptions: downloadedAvatars,
                          _avatarInIndexedDB: true,
                        });

                        console.log(`✅ 所有头像已恢复: ${user.username}`);
                      }
                    } else if (supabaseUser.avatar.startsWith('http')) {
                      // 降级：只下载单个头像（旧数据兼容）
                      console.log(`📥 从云端下载单个头像（旧数据兼容）: ${user.username}`);

                      try {
                        // 下载头像
                        const response = await fetch(supabaseUser.avatar);
                        const blob = await response.blob();

                        // 转换为 base64
                        const base64 = await new Promise<string>((resolve) => {
                          const reader = new FileReader();
                          reader.onloadend = () => resolve(reader.result as string);
                          reader.readAsDataURL(blob);
                        });

                        // 保存到 IndexedDB
                        await indexedDBManager.saveAvatar(user.id, base64);

                        // 更新用户状态
                        state.updateUser(user.id, {
                          avatar: base64,
                          avatarOptions: [base64],
                          _avatarInIndexedDB: true,
                        });

                        console.log(`✅ 头像已缓存到本地 IndexedDB: ${user.username}`);
                      } catch (downloadError) {
                        console.warn(`⚠️ 下载头像失败，使用云端 URL:`, downloadError);

                        // 下载失败，降级使用云端 URL
                        state.updateUser(user.id, {
                          avatar: supabaseUser.avatar,
                          _avatarInIndexedDB: false,
                          _cloudAvatarUrl: supabaseUser.avatar,
                        });
                      }
                    } else {
                      // 云端是 SVG 或其他格式 - 直接使用
                      state.updateUser(user.id, {
                        avatar: supabaseUser.avatar,
                        _cloudAvatarUrl: supabaseUser.avatar,
                      });
                      console.log(`✅ 从云端恢复头像: ${user.username}`);
                    }
                  } else {
                    console.log(`ℹ️ 用户 ${user.username} 云端也无头像`);
                  }
                }
              } catch (error) {
                console.warn(`⚠️ 同步用户 ${user.username} 失败:`, error);
              }
            }

            // 清理过期的临时头像（超过24小时）- 仅在浏览器环境执行
            if (typeof window !== 'undefined') {
              try {
                await indexedDBManager.cleanupExpiredTempAvatars();
              } catch (cleanupErr) {
                console.warn('⚠️ 清理过期临时头像失败:', cleanupErr);
              }
            }

            console.log('✅ 智能同步完成（本地优先）');
          } catch (error) {
            console.error('❌ Supabase 同步失败:', error);
          }

          // 同步 currentUserId 到 Progress Store
          if (state.currentUser) {
            try {
              const { useProgressStore } = await import('../stores/progress-store');
              const progressStore = useProgressStore.getState();

              // 只有当 Progress Store 的 currentUserId 不匹配时才更新
              if (progressStore.currentUserId !== state.currentUser.id) {
                console.log(`🔄 同步用户到 Progress Store: ${state.currentUser.username} (${state.currentUser.id})`);
                progressStore.currentUserId = state.currentUser.id;

                // 触发 Progress Store 的用户切换逻辑
                await progressStore.switchUser(state.currentUser.id);
              }
            } catch (error) {
              console.error('❌ 同步用户到 Progress Store 失败:', error);
            }
          }
        }, 100);
      },

      // 版本控制
      version: 1,
    }
  )
);

// ============================================================================
// 便捷 Hooks
// ============================================================================

/**
 * 获取当前用户
 */
export const useCurrentUser = () => useUserStore((state) => state.currentUser);

/**
 * 获取所有用户
 */
export const useAllUsers = () => useUserStore((state) => state.users);

/**
 * 是否首次使用
 */
export const useIsFirstTime = () => useUserStore((state) => state.isFirstTime);
export const useHasHydrated = () => useUserStore((state) => state._hasHydrated);

/**
 * 创建用户操作
 */
export const useCreateUser = () => useUserStore((state) => state.createUser);

/**
 * 更新用户操作
 */
export const useUpdateUser = () => useUserStore((state) => state.updateUser);

/**
 * 删除用户操作
 */
export const useDeleteUser = () => useUserStore((state) => state.deleteUser);

/**
 * 切换用户操作
 */
export const useSetCurrentUser = () => useUserStore((state) => state.setCurrentUser);

/**
 * 退出登录操作
 */
export const useLogout = () => useUserStore((state) => state.logout);

/**
 * 生成头像操作
 */
export const useGenerateAvatar = () => useUserStore((state) => state.generateAvatar);

/**
 * 更新头像操作
 */
export const useUpdateAvatar = () => useUserStore((state) => state.updateAvatar);

/**
 * 设置家长PIN操作
 */
export const useSetParentPin = () => useUserStore((state) => state.setParentPin);

/**
 * 验证家长PIN操作
 */
export const useVerifyParentPin = () => useUserStore((state) => state.verifyParentPin);

/**
 * 清空所有数据操作
 */
export const useClearAllData = () => useUserStore((state) => state.clearAllData);
