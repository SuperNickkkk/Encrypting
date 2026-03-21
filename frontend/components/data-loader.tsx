'use client';

import { useEffect, useRef } from 'react';
import { useProgressStore } from '@/stores/progress-store';
import { useUserStore } from '@/stores/user-store';
import type { Word, Category } from '@/types/word';

// 全局缓存，用于存储加载的单词数据
let cachedWords: Word[] | null = null;
let cachedCategories: Category[] | null = null;

export function DataLoader() {
  const setWords = useProgressStore((state) => state.setWords);
  const setCategories = useProgressStore((state) => state.setCategories);
  const currentUser = useUserStore((state) => state.currentUser);
  const initialLoadDone = useRef(false);

  // 加载全局数据（单词和分类）
  useEffect(() => {
    if (initialLoadDone.current) return;

    async function loadData() {
      try {
        console.log('🔄 开始加载数据...');

        // 检测当前 basePath（从 window.location 或配置）
        const getBasePath = () => {
          // 优先使用环境变量配置
          const envBasePath = process.env.NEXT_PUBLIC_BASE_PATH;
          if (envBasePath) {
            console.log('📂 使用环境变量 basePath:', envBasePath);
            return envBasePath;
          }

          // 开发环境：检测实际 URL 路径
          if (typeof window !== 'undefined') {
            const hostname = window.location.hostname;
            const path = window.location.pathname;

            // 生产服务器（43.129.207.178）且路径包含 /english
            if (hostname === '43.129.207.178' && path.startsWith('/english/')) {
              console.log('📂 检测到生产环境 + /english 路径');
              return '/english';
            }

            // 本地开发：如果路径以 /english 开头
            if (path.startsWith('/english')) {
              console.log('📂 本地开发检测到 /english 路径');
              return '/english';
            }
          }

          // 默认：无 basePath
          return '';
        };

        const basePath = getBasePath();
        console.log('📂 最终使用 basePath:', basePath || '(none)');
        console.log('📍 当前 URL:', typeof window !== 'undefined' ? window.location.href : 'SSR');

        // 加载分类数据
        console.log('📁 加载分类数据...');
        const categoriesRes = await fetch(`${basePath}/data/categories.json`);
        if (!categoriesRes.ok) {
          throw new Error(`分类数据加载失败: ${categoriesRes.status}`);
        }
        const categories: Category[] = await categoriesRes.json();
        setCategories(categories);
        console.log(`✅ 分类数据加载成功: ${categories.length} 个分类`);

        // 加载单词数据
        console.log('📚 加载单词数据...');
        const wordsRes = await fetch(`${basePath}/data/words.json`);
        if (!wordsRes.ok) {
          throw new Error(`单词数据加载失败: ${wordsRes.status}`);
        }
        const words: Word[] = await wordsRes.json();
        console.log(`✅ 单词数据加载成功: ${words.length} 个单词`);

        // 检查是否有当前用户
        const currentUserId = useProgressStore.getState().currentUserId;

        // 缓存单词数据
        cachedWords = words;
        cachedCategories = categories;

        if (!currentUserId) {
          console.log('⚠️ 没有当前用户，暂时跳过单词数据设置');
          console.log('📝 单词数据已缓存，等待用户登录后应用');
        } else {
          // 检查 store 中是否有已保存的数据
          const store = useProgressStore.getState();
          const currentProgress = store.getCurrentProgress();
          const storedWords = currentProgress?.words || [];

          if (storedWords.length === 0) {
            // 首次加载，直接设置
            console.log('🆕 首次加载，初始化单词数据');
            setWords(words);
          } else {
            // 合并已保存的掌握度数据
            console.log(`🔄 合并已保存的进度 (${storedWords.length} 个单词有进度)`);
            const mergedWords = words.map((word) => {
              const savedWord = storedWords.find((w) => w.id === word.id);
              return savedWord ? { ...word, mastery: savedWord.mastery } : word;
            });
            setWords(mergedWords);
          }
        }

        console.log(`🎉 数据加载完成!`);
        console.log(`📊 统计: ${words.length} 个单词, ${categories.length} 个分类`);

        // 尝试从云端合并数据（已登录用户）
        if (currentUserId) {
          console.log('☁️ 尝试合并云端数据...');
          const mergeResult = await useProgressStore.getState().mergeCloudData();
          if (mergeResult.success) {
            console.log(`✅ 云端数据合并完成，合并了 ${mergeResult.merged || 0} 个单词`);
          } else {
            console.warn('⚠️ 云端数据合并失败:', mergeResult.error);
          }
        }

        // 验证关键单词
        const testWords = ['gold', 'silver', 'dinosaur', 'butterfly'];
        console.log('🔍 验证关键单词:');
        testWords.forEach(test => {
          const found = words.find(w => w.word.toLowerCase() === test.toLowerCase());
          console.log(`  ${found ? '✅' : '❌'} ${test}`);
        });

      } catch (error) {
        console.error('❌ 加载数据失败:', error);
        console.error('错误详情:', error instanceof Error ? error.message : error);
      } finally {
        initialLoadDone.current = true;
      }
    }

    loadData();
  }, [setCategories, setWords]);

  // 当用户登录时，应用缓存的单词数据
  useEffect(() => {
    if (!currentUser || !cachedWords) return;

    const store = useProgressStore.getState();
    const currentProgress = store.getCurrentProgress();
    const storedWords = currentProgress?.words || [];

    // 只在用户还没有单词数据时才设置
    if (storedWords.length === 0) {
      console.log('👤 用户登录后，应用缓存的单词数据');
      setWords(cachedWords);
    } else if (storedWords.length !== cachedWords.length) {
      // 如果单词数量不匹配，说明可能需要更新
      console.log('🔄 更新单词数据...');
      const mergedWords = cachedWords.map((word) => {
        const savedWord = storedWords.find((w) => w.id === word.id);
        return savedWord ? { ...word, mastery: savedWord.mastery } : word;
      });
      setWords(mergedWords);
    }
  }, [currentUser, setWords]);

  return null;
}
