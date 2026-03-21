/**
 * 欢迎页面 - 引导流程第一步
 *
 * 功能：
 * - 显示欢迎信息
 * - 选择创建新账号或使用已有账号
 */

'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAllUsers, useSetCurrentUser, useUserStore } from '@/stores/user-store';
import { setLocalLicenseStatus } from '@/lib/license-check';
import { getDefaultAvatar } from '@/lib/user-utils';

interface WelcomeStepProps {
  onNext: () => void;
}

export function WelcomeStep({ onNext }: WelcomeStepProps) {
  const router = useRouter();
  const users = useAllUsers();
  const setCurrentUser = useSetCurrentUser();

  const [showRestore, setShowRestore] = useState(false);
  const [licenseCode, setLicenseCode] = useState('');
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState('');

  const handleRestore = async () => {
    if (!licenseCode.trim()) return;
    setIsRestoring(true);
    setRestoreError('');

    try {
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/english'
      const res = await fetch(`${basePath}/api/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: licenseCode }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setRestoreError(json.error || '恢复失败，请稍后重试');
        return;
      }

      const { userId, username, age, gender, avatar, preferences, avatarStyle, avatarFeatures } = json.data;

      console.log('📥 [restore] 恢复用户数据:', { userId, username, age, gender, avatarType: typeof avatar, avatarPreview: avatar?.substring(0, 50) });

      // 处理头像：如果是 HTTP URL，下载并保存到 IndexedDB
      let processedAvatar = avatar;
      let avatarInIndexedDB = false;

      if (avatar && avatar.startsWith('http')) {
        console.log('📥 [restore] 从云端下载头像...');
        try {
          const { indexedDBManager } = await import('@/lib/indexed-db');
          const { smartCompressAvatar } = await import('@/lib/image-compressor');
          const avatarRes = await fetch(avatar);
          const blob = await avatarRes.blob();

          // 转换为 base64
          const base64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(blob);
          });

          console.log('📦 [restore] 原始头像大小:', (base64.length / 1024).toFixed(1), 'KB');

          // 压缩头像（如果失败，使用原始数据）
          let compressedAvatar = base64;
          try {
            compressedAvatar = await smartCompressAvatar(base64, 50);
            console.log('🗜️ [restore] 压缩后大小:', (compressedAvatar.length / 1024).toFixed(1), 'KB');
          } catch (compressError) {
            console.warn('⚠️ [restore] 压缩失败，使用原始数据:', compressError);
            // 压缩失败时，如果原始数据太大，保存一个特殊标记到 IndexedDB
            if (base64.length > 500 * 1024) { // 大于 500KB
              console.log('⚠️ [restore] 原始数据过大，保存 URL 标记到 IndexedDB');
              console.log('🔗 [restore] 原始 avatar URL 长度:', avatar.length, 'URL:', avatar);
              const urlMarker = 'USE_CLOUD_URL:' + avatar;
              console.log('🔗 [restore] 拼接后标记长度:', urlMarker.length, '标记前200字符:', urlMarker.substring(0, 200));
              // 保存一个特殊标记表示应该使用云端 URL
              await indexedDBManager.saveAvatar(userId, urlMarker);
              compressedAvatar = '🎨'; // 使用占位符
            } else {
              compressedAvatar = base64;
            }
          }

          // 保存到 IndexedDB（压缩版或标记）
          if (compressedAvatar !== base64) {
            // 已经在上面保存了
            processedAvatar = '🎨';
          } else {
            console.log('💾 [restore] 准备保存到 IndexedDB:', {
              compressedType: compressedAvatar.substring(0, 50),
              compressedLength: compressedAvatar.length,
            });
            await indexedDBManager.saveAvatar(userId, compressedAvatar, base64);
            processedAvatar = compressedAvatar;
          }
          avatarInIndexedDB = true;
          console.log('✅ [restore] 头像已处理');
        } catch (err) {
          console.warn('⚠️ [restore] 处理头像失败，使用默认头像:', err);
          processedAvatar = undefined;
          avatarInIndexedDB = false;
        }
      }

      // 若本地不存在该用户，先添加
      const existingUser = useUserStore.getState().users.find((u) => u.id === userId);
      if (!existingUser) {
        const restoredProfile = {
          id: userId,
          username: username || '用户',
          age: age || 8,
          gender: (gender === 'male' || gender === 'female') ? gender : 'male',
          avatar: processedAvatar || getDefaultAvatar((gender as 'male' | 'female') || 'male'),
          _avatarInIndexedDB: avatarInIndexedDB,
          _cloudAvatarUrl: avatar && avatar.startsWith('http') ? avatar : undefined,
          preferences: preferences || [],
          avatarStyle: avatarStyle || undefined,
          avatarFeatures: avatarFeatures || undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        useUserStore.setState((state) => ({
          users: [...state.users, restoredProfile],
          isFirstTime: false,
        }));
        console.log('✅ [restore] 用户已添加到本地');
      }

      setCurrentUser(userId);
      setLocalLicenseStatus(userId, true);
      router.push('/');
    } catch {
      setRestoreError('网络错误，请稍后重试');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleSelectUser = (userId: string) => {
    setCurrentUser(userId);
    router.push('/');
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-2xl w-full text-center">
        {/* Logo/图标 */}
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.8, type: 'spring' }}
          className="mb-8"
        >
          <div className="text-9xl">📚</div>
        </motion.div>

        {/* 标题 */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-4 text-5xl font-bold text-gray-800"
        >
          欢迎来到英语打字练习！
        </motion.h1>

        {/* 副标题 */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-12 text-xl text-gray-600"
        >
          让我们一起开始有趣的英语学习之旅吧！✨
        </motion.p>

        {/* 已有账号列表 */}
        {users.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mb-8 p-6 bg-white rounded-2xl shadow-xl"
          >
            <h2 className="mb-4 text-2xl font-bold text-gray-700">
              选择你的账号 👇
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {users.map((user) => (
                <button
                  key={user.id}
                  onClick={() => handleSelectUser(user.id)}
                  className="flex flex-col items-center p-4 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl hover:from-blue-100 hover:to-purple-100 transition-all"
                >
                  <div className="w-16 h-16 mb-2 overflow-hidden rounded-full bg-white shadow-md">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl">
                        {user.gender === 'male' ? '👦' : user.gender === 'female' ? '👧' : '🧒'}
                      </div>
                    )}
                  </div>
                  <div className="text-lg font-semibold text-gray-800">
                    {user.username}
                  </div>
                  <div className="text-sm text-gray-600">
                    {user.age}岁
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* 创建新账号按钮 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <button
            onClick={onNext}
            className="w-full sm:w-auto px-12 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white text-2xl font-bold rounded-2xl shadow-xl hover:from-blue-600 hover:to-purple-700 transition-all hover:scale-105 hover:shadow-2xl"
          >
            {users.length > 0 ? '创建新账号 ➜' : '开始创建账号 🚀'}
          </button>
        </motion.div>

        {/* 已有账号恢复入口 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-6"
        >
          <button
            onClick={() => { setShowRestore(!showRestore); setRestoreError(''); }}
            className="text-base text-gray-500 hover:text-blue-600 transition-colors underline underline-offset-2"
          >
            已有账号？点击恢复
          </button>

          {showRestore && (
            <div className="mt-4 p-5 bg-white rounded-2xl shadow-lg max-w-sm mx-auto text-left">
              <p className="mb-3 text-sm text-gray-600">输入卡密（如 DADLEARN-XXXXXXXX）</p>
              <input
                type="text"
                value={licenseCode}
                onChange={(e) => setLicenseCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRestore()}
                placeholder="DADLEARN-XXXXXXXX"
                className="w-full px-4 py-2 border border-gray-300 rounded-xl text-base font-mono focus:outline-none focus:ring-2 focus:ring-blue-400 mb-3"
              />
              {restoreError && (
                <p className="mb-3 text-sm text-red-500">{restoreError}</p>
              )}
              <button
                onClick={handleRestore}
                disabled={isRestoring || !licenseCode.trim()}
                className="w-full py-2 bg-blue-500 text-white font-semibold rounded-xl hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isRestoring ? '恢复中...' : '恢复账号'}
              </button>
            </div>
          )}
        </motion.div>

        {/* 提示信息 */}
        {users.length > 0 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-6 text-sm text-gray-700"
          >
            或者选择上面的已有账号继续学习
          </motion.p>
        )}
      </div>
    </div>
  );
}
