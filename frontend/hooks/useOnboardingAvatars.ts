'use client';

/**
 * Onboarding 临时头像管理 Hook
 *
 * 功能：
 * - 使用 IndexedDB 持久化临时头像数据
 * - 页面刷新后自动恢复头像和计数
 * - 提供头像压缩功能
 * - 完成引导后清理临时数据
 */

import { useState, useEffect, useRef } from 'react';
import { indexedDBManager } from '@/lib/indexed-db';
import { smartCompressAvatar } from '@/lib/image-compressor';
import type { ZootopiaFeatures, AvatarStyle } from '@/types/user';

interface TempAvatarData {
  avatar: string;
  features: ZootopiaFeatures;
  style: AvatarStyle;
}

export function useOnboardingAvatars() {
  const [avatars, setAvatars] = useState<TempAvatarData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [nextIndex, setNextIndex] = useState(0); // ✅ 使用独立的计数器，避免竞态条件

  // 使用 ref 来确保在异步操作期间使用正确的 index
  const nextIndexRef = useRef(0);
  const loadPromiseRef = useRef<Promise<void> | null>(null);

  // 组件挂载时从 IndexedDB 恢复
  useEffect(() => {
    let mounted = true;

    async function loadAvatars() {
      setIsLoading(true);
      console.log('🔍 开始从 IndexedDB 加载临时头像...');

      // 如果已经在加载中，等待完成
      if (loadPromiseRef.current) {
        console.log('⏳ 等待之前的加载完成...');
        await loadPromiseRef.current;
      }

      const loadPromise = (async () => {
        try {
          const tempAvatars = await indexedDBManager.getAllTempAvatars();
          console.log('📥 IndexedDB 返回数据:', tempAvatars);

          if (mounted && tempAvatars && tempAvatars.length > 0) {
            const sorted = tempAvatars.sort((a, b) => a.index - b.index);
            const avatarData = sorted.map(av => ({
              avatar: av.avatar,
              features: av.features,
              style: av.style,
            }));
            setAvatars(avatarData);

            // ✅ 更新计数器为下一个可用的 index
            const maxIndex = Math.max(...sorted.map(a => a.index));
            const newIndex = maxIndex + 1;
            setNextIndex(newIndex);
            nextIndexRef.current = newIndex;

            console.log(`📦 从 IndexedDB 恢复 ${avatarData.length} 个临时头像`);
            console.log(`🔢 下一个头像 index: ${newIndex}`);
          } else {
            console.log('ℹ️ IndexedDB 中没有临时头像数据');
            setNextIndex(0);
            nextIndexRef.current = 0;
          }
        } catch (error) {
          console.error('❌ 加载临时头像失败:', error);
          setNextIndex(0);
          nextIndexRef.current = 0;
        } finally {
          if (mounted) setIsLoading(false);
        }
      })();

      loadPromiseRef.current = loadPromise;
      await loadPromise;
      loadPromiseRef.current = null;
    }

    loadAvatars();
    return () => {
      mounted = false;
    };
  }, []);

  /**
   * 保存新头像（自动压缩）
   */
  const saveAvatar = async (
    avatarData: string,
    features: ZootopiaFeatures,
    style: AvatarStyle
  ) => {
    // ✅ 等待加载完成
    if (isLoading) {
      console.log('⏳ 等待 IndexedDB 加载完成...');
      if (loadPromiseRef.current) {
        await loadPromiseRef.current;
      }
    }

    // ✅ 使用 ref 确保使用最新的 index
    const index = nextIndexRef.current;
    console.log(`💾 准备保存头像 #${index}, 当前头像数: ${avatars.length}, nextIndex: ${nextIndex}`);
    console.log('📝 原始头像大小:', (avatarData.length / 1024).toFixed(1), 'KB');

    try {
      // 压缩头像
      const compressedAvatar = await smartCompressAvatar(avatarData, 50);
      console.log('🗜️ 压缩后大小:', (compressedAvatar.length / 1024).toFixed(1), 'KB');

      // 保存到 IndexedDB（同时保存压缩版和原始版）
      const key = await indexedDBManager.saveTempAvatar(
        index,
        compressedAvatar,
        features,
        style,
        avatarData // ✅ 传递原始头像
      );
      console.log('✅ IndexedDB 返回 key:', key);

      // 验证保存是否成功
      const verify = await indexedDBManager.getAllTempAvatars();
      console.log('✅ 验证: IndexedDB 中现在有', verify.length, '个头像');

      // ✅ 更新 state 和 ref
      setAvatars(prev => [...prev, { avatar: compressedAvatar, features, style }]);
      const newIndex = index + 1;
      setNextIndex(newIndex);
      nextIndexRef.current = newIndex;

      console.log(`✅ 临时头像 #${index} 已压缩并保存到 IndexedDB，下一个 index: ${newIndex}`);
    } catch (error) {
      console.error('❌ 保存临时头像失败:', error);
      // 如果压缩失败，保存原始数据
      try {
        await indexedDBManager.saveTempAvatar(
          index,
          avatarData,
          features,
          style,
          avatarData // 原始头像就是自己
        );
        setAvatars(prev => [...prev, { avatar: avatarData, features, style }]);
        const newIndex = index + 1;
        setNextIndex(newIndex);
        nextIndexRef.current = newIndex;
      } catch (fallbackError) {
        console.error('❌ 保存原始头像也失败:', fallbackError);
        throw error;
      }
    }
  };

  /**
   * 清理所有临时头像
   */
  const clearAvatars = async () => {
    try {
      await indexedDBManager.clearTempAvatars();
      setAvatars([]);
      setNextIndex(0);
      nextIndexRef.current = 0;
      console.log('🧹 临时头像已清理，计数器已重置');
    } catch (error) {
      console.error('❌ 清理临时头像失败:', error);
    }
  };

  return {
    avatars: avatars.map(a => a.avatar),      // 纯头像数组（用于显示）
    avatarData: avatars,                       // 完整数据（包含 features/style）
    avatarCount: avatars.length,              // 头像数量
    isLoading,
    saveAvatar,
    clearAvatars,
  };
}
