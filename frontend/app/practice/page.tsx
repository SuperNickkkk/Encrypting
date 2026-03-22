'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useWords, useSettings, useUserStats, useCurrentCategory, useProgressStore } from '@/stores/progress-store';
import { useSessionStore } from '@/stores/session-store';
import { TypingInput } from '@/components/TypingInput';
import { CompletionAnimation } from '@/components/CompletionAnimation';
import { LearningView } from '@/components/LearningView';

// AI分析组件
import { PracticeAnalysisDisplay as PracticeAnalysisDisplayComponent, LoadingAnalysis as LoadingAnalysisComponent } from '@/components/PracticeAnalysisDisplay';
import {
  getDailyReviewQueue,
  calculateNextReview,
  getReviewQuality,
  shouldLevelUp,
  shouldLevelDown,
} from '@/lib/spaced-repetition';
import { maskWordByMastery, validateInput } from '@/lib/difficulty-system';
import { soundEffects } from '@/lib/sound-effects';
import type { Word, DetailedMetrics, UserBaseline, TypingProficiencyScore } from '@/types/word';
import {
  createInitialTypingState,
  handleKeyPress,
  calculateDetailedMetrics,
  calculateProficiencyScore,
  initializeBaseline,
  type RealtimeTypingState,
} from '@/lib/typing-metrics';
import {
  buildPracticeSessionSummary,
  generateAIAnalysis,
  type AIAnalysisResult,
  type PracticeSessionSummary,
} from '@/lib/ai-analysis';
import { syncCompleteSession } from '@/lib/supabase-sync-extended';
import { getCurrentUser } from '@/lib/simple-auth';
import { triggerCalendarRefresh } from '@/lib/calendar-events';
import type { PracticeSession, TypingError } from '@/types/extended-data';

type PracticeState = 'loading' | 'practicing' | 'learning' | 'complete' | 'finished' | 'analyzing';

export default function PracticePage() {
  const router = useRouter();
  const words = useWords();
  const settings = useSettings();
  const userStats = useUserStats();
  const updateWordMastery = useProgressStore((state) => state.updateWordMastery);
  const updateUserStats = useProgressStore((state) => state.updateUserStats);
  const currentCategoryId = useCurrentCategory();
  const setCurrentCategory = useProgressStore((state) => state.setCurrentCategory);
  const syncToCloud = useProgressStore((state) => state.syncToCloud);
  const syncStatus = useProgressStore((state) => state.syncStatus);

  // Session state from Zustand store (persisted)
  const currentIndex = useSessionStore((state) => state.currentIndex);
  const setCurrentIndex = useSessionStore((state) => state.setCurrentIndex);
  const sessionQueueIds = useSessionStore((state) => state.queue);
  const setSessionQueueIds = useSessionStore((state) => state.setQueue);
  const userInput = useSessionStore((state) => state.userInput);
  const setUserInput = useSessionStore((state) => state.setUserInput);
  const stars = useSessionStore((state) => state.stars);
  const setStars = useSessionStore((state) => state.setStars);
  const streak = useSessionStore((state) => state.streak);
  const setStreak = useSessionStore((state) => state.setStreak);
  const feedback = useSessionStore((state) => state.feedback);
  const setFeedback = useSessionStore((state) => state.setFeedback);
  const resetSession = useSessionStore((state) => state.reset);
  const setStartTime = useSessionStore((state) => state.setStartTime);
  const sessionStartTime = useSessionStore((state) => state.startTime);

  // Local component state (non-persisted)
  const [practiceState, setPracticeState] = useState<PracticeState>('loading');
  const [queue, setQueue] = useState<Word[]>([]);
  const [isInitialized, setIsInitialized] = useState(false); // 跟踪是否已初始化队列
  const [lastInitializedCategoryId, setLastInitializedCategoryId] = useState<string | null>(null);
  const [lastUserInput, setLastUserInput] = useState<string>(''); // 保存用户最后的输入（用于学习视图）

  // 当前单词
  const currentWord = queue[currentIndex];
  const categories = useProgressStore((state) => state.categories);
  const currentCategory = currentCategoryId ? categories.find(c => c.id === currentCategoryId) : null;

  // 打字指标追踪（新功能）
  const [typingState, setTypingState] = useState<RealtimeTypingState>(
    createInitialTypingState()
  );
  const [userBaseline] = useState<UserBaseline>(() => initializeBaseline('6-7'));

  // 🔥 AI分析状态
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);

  // 🔥 本次练习的单词记录（用于AI分析）
  const [practicedWords, setPracticedWords] = useState<Array<{
    word: Word;
    attempts: number;
    isCorrect: boolean;
  }>>([]);

  // 练习会话开始时间（用于扩展分析）
  const [practiceStartTime] = useState<string>(() => new Date().toISOString());

  // 🔥 防止重复提交的flag
  const isProcessingCompleteRef = useRef(false);
  // 🔥 跟踪已记录的单词ID，防止重复记录
  const recordedWordIdsRef = useRef<Set<string>>(new Set());

  // 重置打字指标（每个新单词开始时）
  useEffect(() => {
    if (practiceState === 'practicing' && currentWord) {
      setTypingState(createInitialTypingState());
    }
  }, [practiceState, currentWord, currentIndex]);

  // 加载复习队列（仅在必要时执行）
  useEffect(() => {
    console.log('🔍 useEffect触发了:', {
      wordsLength: words.length,
      currentCategoryId,
      currentIndex,
      queueLength: queue.length,
      isInitialized,
      lastInitializedCategoryId
    });

    if (words.length === 0) {
      setPracticeState('loading');
      return;
    }

    // 判断是否需要重新生成队列
    const needsInitialization = !isInitialized;
    const categoryChanged = currentCategoryId !== lastInitializedCategoryId;
    const queueEmpty = queue.length === 0;

    console.log('📋 队列状态检查:', {
      needsInitialization,
      categoryChanged,
      queueEmpty,
      shouldRegenerate: needsInitialization || categoryChanged || queueEmpty
    });

    // 只有在以下情况才重新生成队列：
    // 1. 还未初始化
    // 2. 分类改变了
    // 3. 队列为空（但不是在练习中）
    if (!(needsInitialization || categoryChanged || (queueEmpty && practiceState !== 'practicing'))) {
      console.log('✅ 跳过队列生成');
      return;
    }

    // 根据当前分类ID过滤单词
    let filteredWords = words;
    if (currentCategoryId) {
      filteredWords = words.filter(word => word.categoryId === currentCategoryId);
    }

    console.log('📊 过滤后的单词数:', filteredWords.length);

    // 获取复习队列
    const reviewQueue = getDailyReviewQueue(filteredWords);

    console.log('📝 生成的队列:', {
      length: reviewQueue.length,
      words: reviewQueue.map(w => w.word),
      ids: reviewQueue.map(w => w.id)
    });

    if (reviewQueue.length === 0) {
      setPracticeState('finished');
      return;
    }

    // 检查是否有已保存的会话状态
    const newQueueIds = reviewQueue.map(w => w.id);
    const shouldRestoreSession =
      sessionQueueIds.length > 0 &&
      sessionQueueIds.every(id => newQueueIds.includes(id)) &&
      currentIndex < reviewQueue.length;

    console.log('🔄 会话状态检查:', {
      sessionQueueIds,
      newQueueIds,
      currentIndex,
      shouldRestoreSession
    });

    if (shouldRestoreSession) {
      // 恢复会话：根据保存的ID重建完整单词队列
      console.log('✅ 恢复会话状态:', { currentIndex, queueIds: sessionQueueIds });
      const restoredQueue = sessionQueueIds
        .map(id => reviewQueue.find(w => w.id === id))
        .filter((w): w is Word => w !== undefined);
      setQueue(restoredQueue);
      console.log('✅ 恢复的队列:', restoredQueue.map(w => w.word));
    } else {
      // 新会话：重置并开始新的队列
      console.log('🆕 开始新会话');
      resetSession();
      setQueue(reviewQueue);
      setSessionQueueIds(newQueueIds);
      setCurrentIndex(0);
      setStartTime(Date.now());
      recordedWordIdsRef.current.clear(); // 🔥 清空已记录单词追踪
    }

    // 标记已初始化
    setIsInitialized(true);
    setLastInitializedCategoryId(currentCategoryId);
    setPracticeState('practicing');
  }, [words, currentCategoryId]);

  // 下一个单词
  const handleNext = useCallback(() => {
    setUserInput('');
    setLastUserInput(''); // 清空保存的用户输入
    setStartTime(Date.now());
    isProcessingCompleteRef.current = false; // 🔥 重置处理flag，确保下一个单词可以正常提交

    if (currentIndex + 1 >= queue.length) {
      // 所有单词完成 - 触发AI分析
      setPracticeState('analyzing');
      generatePracticeReport();
    } else {
      setCurrentIndex(currentIndex + 1);
      setPracticeState('practicing');
    }
  }, [currentIndex, queue.length, setUserInput, setStartTime, setCurrentIndex]);

  // 🔥 生成练习报告并调用AI分析
  const generatePracticeReport = useCallback(async () => {
    try {
      console.log('🤖 开始生成AI分析...');

      // 构建练习会话摘要
      const sessionSummary: PracticeSessionSummary = buildPracticeSessionSummary(
        practicedWords,
        userStats,
        userBaseline
      );

      console.log('📊 练习数据:', sessionSummary);

      // 调用AI生成分析
      const analysis: AIAnalysisResult = await generateAIAnalysis(sessionSummary);

      console.log('✅ AI分析完成:', analysis);

      setAiAnalysis(analysis);
      setShowAnalysis(true);
      setPracticeState('finished');
    } catch (error) {
      console.error('❌ AI分析失败:', error);
      // 即使失败也显示finished状态
      setPracticeState('finished');
    }
  }, [practicedWords, userStats, userBaseline]);

  // 跳过当前单词
  const handleSkip = useCallback(() => {
    if (!currentWord) return;

    // 播放跳过音效
    if (settings.soundEnabled) {
      soundEffects.playSkip();
    }

    // 记录为错误（降低质量分数）
    const endTime = Date.now();
    const responseTime = (endTime - sessionStartTime) / 1000;
    const quality = 0; // 跳过视为完全忘记

    // 更新掌握度数据
    const newAttempts = currentWord.mastery.attempts + 1;
    const newCorrectCount = currentWord.mastery.correctCount;

    // 计算新的平均时间
    const oldAverageTime = currentWord.mastery.averageTime || 0;
    const newAverageTime = oldAverageTime === 0
      ? responseTime
      : (oldAverageTime * (newAttempts - 1) + responseTime) / newAttempts;

    // 计算下次复习时间（跳过会重置间隔）
    const nextReview = calculateNextReview({
      ...currentWord.mastery,
      attempts: newAttempts,
      correctCount: newCorrectCount,
      averageTime: newAverageTime,
    }, quality);

    // 检查是否需要调整难度（跳过可能导致降级）
    let newDifficultyLevel = currentWord.mastery.difficultyLevel;
    const tempMastery = {
      ...currentWord.mastery,
      attempts: newAttempts,
      correctCount: newCorrectCount,
    };

    if (shouldLevelDown(tempMastery)) {
      newDifficultyLevel = Math.max(1, newDifficultyLevel - 1) as 1 | 2 | 3;
    }

    // 更新单词掌握度
    updateWordMastery(currentWord.id, {
      attempts: newAttempts,
      correctCount: newCorrectCount,
      averageTime: newAverageTime,
      lastAttempt: new Date().toISOString(),
      difficultyLevel: newDifficultyLevel,
      nextReview: nextReview.toISOString(),
    });

    // 重置连击
    setStreak(0);

    // 清空输入
    setUserInput('');

    // 直接进入下一个单词
    handleNext();
  }, [currentWord, sessionStartTime, settings.soundEnabled, updateWordMastery, handleNext, setStreak, setUserInput]);

  // 处理完成单词
  const handleComplete = useCallback((inputValue?: string) => {
    if (!currentWord) return;

    // 🔥 防止重复提交
    if (isProcessingCompleteRef.current) {
      console.log('⚠️ 正在处理中，跳过重复调用 handleComplete');
      return;
    }

    // 设置处理flag
    isProcessingCompleteRef.current = true;

    // 使用传入的值或当前状态值
    const finalInput = inputValue !== undefined ? inputValue : userInput;

    const endTime = Date.now();
    const responseTime = (endTime - sessionStartTime) / 1000; // 秒
    const isCorrect = validateInput(finalInput, currentWord.word);

    // 延迟后处理数据更新和状态切换
    setTimeout(() => {
      // 🔥 新功能：收集详细打字指标
      const detailedMetrics: DetailedMetrics = calculateDetailedMetrics(typingState);

      // 🔥 新功能：计算熟练度评分
      const proficiencyScore: TypingProficiencyScore = calculateProficiencyScore(
        detailedMetrics,
        currentWord.word.length,
        userBaseline
      );

      // 输出评分结果（开发调试）
      console.log('🎯 单词:', currentWord.word);
      console.log('📊 熟练度评分:', proficiencyScore);
      console.log('💾 记忆状态:', proficiencyScore.memoryLevel);
      console.log('⏱️ 详细指标:', detailedMetrics);

      // 计算质量分数（0-5）- 使用新算法
      const quality = getReviewQuality(isCorrect, responseTime, currentWord.word.length);

      // 更新掌握度数据
      const newAttempts = currentWord.mastery.attempts + 1;
      const newCorrectCount = isCorrect ? currentWord.mastery.correctCount + 1 : currentWord.mastery.correctCount;

      // 计算新的平均时间
      const oldAverageTime = currentWord.mastery.averageTime || 0;
      const newAverageTime = oldAverageTime === 0
        ? responseTime
        : (oldAverageTime * (newAttempts - 1) + responseTime) / newAttempts;

      // 计算下次复习时间
      const nextReview = calculateNextReview({
        ...currentWord.mastery,
        attempts: newAttempts,
        correctCount: newCorrectCount,
        averageTime: newAverageTime,
      }, quality);

      // 检查是否需要调整难度
      let newDifficultyLevel = currentWord.mastery.difficultyLevel;
      const tempMastery = {
        ...currentWord.mastery,
        attempts: newAttempts,
        correctCount: newCorrectCount,
      };

      if (shouldLevelUp(tempMastery)) {
        newDifficultyLevel = Math.min(3, newDifficultyLevel + 1) as 1 | 2 | 3;
      } else if (shouldLevelDown(tempMastery)) {
        newDifficultyLevel = Math.max(1, newDifficultyLevel - 1) as 1 | 2 | 3;
      }

      // 更新单词掌握度（包含详细指标）
      updateWordMastery(currentWord.id, {
        attempts: newAttempts,
        correctCount: newCorrectCount,
        averageTime: newAverageTime,
        lastAttempt: new Date().toISOString(),
        difficultyLevel: newDifficultyLevel,
        nextReview: nextReview.toISOString(),
        lastDetailedMetrics: detailedMetrics,  // 🔥 新增
        consistencyHistory: [
          ...(currentWord.mastery.consistencyHistory || []),
          detailedMetrics.consistency,
        ].slice(-10),  // 保留最近10次
        firstKeyLatencyHistory: [
          ...(currentWord.mastery.firstKeyLatencyHistory || []),
          detailedMetrics.firstKeyLatency,
        ].slice(-10),  // 保留最近10次
      });

      // 立即更新统计（每完成1个单词就更新）
      console.log('📊 调用 updateUserStats:', {
        wordsCompleted: 1,
        starsEarned: isCorrect ? 1 : 0,
        当前totalStars: userStats.totalStars
      });
      updateUserStats(1, isCorrect ? 1 : 0);

      // 🔥 新增：记录到本次练习列表（用于AI分析）
      // 防止重复记录同一个单词（使用 ref 追踪，因为 setState 是异步的）
      setPracticedWords(prev => {
        // 使用 ref 检查是否已记录（比 prev.some() 更可靠）
        if (recordedWordIdsRef.current.has(currentWord.id)) {
          console.warn(`⚠️ 单词 ${currentWord.word} 已记录过（ref检查），跳过重复添加`);
          return prev;
        }
        console.log(`📝 记录练习单词: ${currentWord.word} (正确: ${isCorrect})`);
        // 标记为已记录
        recordedWordIdsRef.current.add(currentWord.id);
        return [
          ...prev,
          {
            word: currentWord,
            attempts: newAttempts,
            isCorrect: isCorrect,
          },
        ];
      });

      // 更新会话统计
      if (isCorrect) {
        setStars(stars + 1);
        setStreak(streak + 1);
      } else {
        setStreak(0);
      }

      // 🔥 保存用户输入（用于学习视图显示错误答案）
      if (!isCorrect) {
        setLastUserInput(finalInput);
      }

      // 清空输入并重置反馈
      setUserInput('');
      setFeedback(null);

      // 答对进入完成动画，答错进入学习视图
      if (isCorrect) {
        setPracticeState('complete');
      } else {
        setPracticeState('learning');
      }

      // 🔥 重置处理flag（允许下一次提交）
      isProcessingCompleteRef.current = false;
    }, isCorrect ? 300 : 300); // 快速进入下一个状态
  }, [currentWord, userInput, sessionStartTime, stars, streak, updateWordMastery, setStars, setStreak, setUserInput, typingState, userBaseline]);

  // 处理输入变化
  const handleInputChange = useCallback((value: string) => {
    setUserInput(value);

    // 检查是否完成（自动提交）- 仅在答案完全正确时自动提交
    if (currentWord && validateInput(value, currentWord.word)) {
      handleComplete(value); // 传递当前值，避免状态更新延迟
    }
  }, [currentWord, handleComplete]);

  // 手动提交答案（Enter/Space）- 允许提交任何答案（包括错误答案）
  const handleSubmit = useCallback(() => {
    if (!currentWord || practiceState !== 'practicing') return;

    // 直接调用 handleComplete，使用当前 state 中的 userInput
    // isProcessingCompleteRef 会防止重复提交
    handleComplete();
  }, [currentWord, practiceState, handleComplete]);

  // 键盘快捷键和打字指标追踪
  useEffect(() => {
    // 检查是否在浏览器环境
    if (typeof window === 'undefined') {
      return
    }

    const handleKeyDownEvent = (e: KeyboardEvent) => {
      // 🔥 新功能：追踪打字指标（仅在练习状态）
      if (practiceState === 'practicing' && currentWord) {
        setTypingState(prev => handleKeyPress(prev, e.key, userInput, currentWord.word));
      }

      // Escape - 返回首页
      if (e.key === 'Escape') {
        router.push('/');
        return;
      }

      // Tab - 跳过当前单词
      if (practiceState === 'practicing' && e.key === 'Tab') {
        e.preventDefault();
        handleSkip();
        return;
      }

      // Enter/Space - 手动提交答案（仅在练习状态）
      if (practiceState === 'practicing' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleSubmit();
        return;
      }

      // 在学习视图状态下，按任意键继续
      if (practiceState === 'learning') {
        e.preventDefault();
        handleNext();
        return;
      }

      // 在完成动画状态下，按 Enter/Space 快速跳过
      if (practiceState === 'complete' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleNext();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDownEvent);
    return () => window.removeEventListener('keydown', handleKeyDownEvent);
  }, [practiceState, handleNext, handleSkip, router, currentWord, userInput, handleSubmit]);

  // 返回首页（清除分类选择）
  const handleBackToHome = () => {
    setCurrentCategory(null); // 清除分类选择
    router.push('/');
  };

  // 练习结束时清除分类选择、重置会话、同步云端
  useEffect(() => {
    if (practiceState === 'finished' && queue.length > 0) {
      setCurrentCategory(null); // 清除分类选择
      resetSession(); // 重置会话状态

      // 异步批量同步到云端（不阻塞 UI）
      syncToCloud().then((result) => {
        if (result.success) {
          console.log('✅ 练习数据已同步到云端');
        } else {
          console.warn('⚠️ 云端同步失败:', result.error);
        }
      });

      // 同步扩展分析数据（practice_sessions + daily_stats）
      const user = getCurrentUser();
      if (user && practicedWords.length > 0) {
        const endTime = new Date().toISOString();
        const startMs = new Date(practiceStartTime).getTime();
        const endMs = new Date(endTime).getTime();
        const durationSeconds = Math.round((endMs - startMs) / 1000);
        const wordsCorrect = practicedWords.filter((w) => w.isCorrect).length;
        const wordsIncorrect = practicedWords.length - wordsCorrect;
        const accuracyRate = practicedWords.length > 0 ? wordsCorrect / practicedWords.length : 0;

        const session: PracticeSession = {
          id: crypto.randomUUID(),
          userId: user.id,
          startTime: practiceStartTime,
          endTime,
          durationSeconds,
          wordsPracticed: practicedWords.length,
          wordsCorrect,
          wordsIncorrect,
          totalAttempts: practicedWords.reduce((sum, w) => sum + w.attempts, 0),
          averageTime: durationSeconds / Math.max(practicedWords.length, 1),
          accuracyRate,
          consistencyScore: 0,
          practiceMode: currentCategoryId ? 'category' : 'review',
          categoryId: currentCategoryId || undefined,
          sessionSummary: {
            words: [],
            overallStats: {
              totalDuration: durationSeconds,
              avgFirstKeyLatency: 0,
              avgConsistency: 0,
              totalErrors: wordsIncorrect,
              totalBackspaces: 0,
            },
          },
          createdAt: endTime,
        };

        syncCompleteSession({ session, errors: [] }).then((result) => {
          if (result.success) {
            console.log('✅ 扩展分析数据已同步');
            // 触发日历刷新事件，让首页日历更新
            triggerCalendarRefresh();
          } else {
            console.warn('⚠️ 扩展分析同步失败:', result.error);
          }
        });
      }
    }
  }, [practiceState, queue.length, setCurrentCategory, resetSession, syncToCloud, practicedWords, practiceStartTime, currentCategoryId]);

  // 加载中
  if (practiceState === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
        <div className="text-center">
          <div className="mb-6 text-7xl animate-bounce">📚</div>
          <h2 className="text-3xl font-bold text-gray-800">加载中...</h2>
        </div>
      </div>
    );
  }

  // 全部完成
  if (practiceState === 'finished') {
    return (
      <>
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 p-6">
          <div className="max-w-3xl text-center">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              className="mb-6 text-7xl"
            >
              🎉
            </motion.div>
            <h1 className="mb-3 text-5xl font-bold text-gray-800">太棒了！</h1>
            <p className="mb-6 text-2xl text-gray-600">今天的练习全部完成</p>

            <div className="mb-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-5 shadow-xl">
                <div className="mb-2 text-4xl">⭐</div>
                <div className="text-3xl font-bold text-yellow-600">{userStats.totalStars}</div>
                <div className="text-lg text-gray-600">总星星数</div>
              </div>
              <div className="rounded-2xl bg-white p-5 shadow-xl">
                <div className="mb-2 text-4xl">📝</div>
                <div className="text-3xl font-bold text-blue-600">{practicedWords.length}</div>
                <div className="text-lg text-gray-600">练习单词</div>
              </div>
            </div>

            {/* 云端同步状态指示器 */}
            {syncStatus === 'syncing' && (
              <div className="mb-4 rounded-xl bg-blue-50 px-6 py-3 text-lg text-blue-700">
                ☁️ 正在同步到云端...
              </div>
            )}
            {syncStatus === 'synced' && (
              <div className="mb-4 rounded-xl bg-green-50 px-6 py-3 text-lg text-green-700">
                ✅ 已同步到云端
              </div>
            )}
            {syncStatus === 'error' && (
              <div className="mb-4 rounded-xl bg-red-50 px-6 py-3 text-lg text-red-700">
                ⚠️ 云端同步失败，数据已保存到本地
              </div>
            )}

            {/* 🔥 新增：查看AI分析按钮 */}
            {aiAnalysis && (
              <button
                onClick={() => setShowAnalysis(true)}
                className="mb-4 rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 px-8 py-3 text-xl font-semibold text-white shadow-xl transition-all hover:scale-105 hover:shadow-2xl"
              >
                🤖 查看AI分析报告
              </button>
            )}

            <button
              onClick={handleBackToHome}
              className="rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 px-8 py-3 text-xl font-semibold text-white shadow-xl transition-all hover:scale-105 hover:shadow-2xl"
            >
              返回首页
            </button>
          </div>
        </div>

        {/* 🔥 AI分析展示 */}
        {showAnalysis && aiAnalysis && (
          <PracticeAnalysisDisplayComponent
            analysis={aiAnalysis}
            onClose={() => setShowAnalysis(false)}
          />
        )}
      </>
    );
  }

  // 🔥 新增：AI分析中状态
  if (practiceState === 'analyzing') {
    return <LoadingAnalysisComponent onClose={handleBackToHome} />;
  }

  // 练习中或完成动画
  if (!currentWord) return null;

  const maskedWord = maskWordByMastery(currentWord.word, currentWord.mastery);
  const isComplete = validateInput(userInput, currentWord.word);

  // 播放单词发音
  const playWordAudio = () => {
    if (!settings.soundEnabled || !window.speechSynthesis) {
      console.log('语音未启用或不支持');
      return;
    }

    const utterance = new SpeechSynthesisUtterance(currentWord.word);
    utterance.lang = 'en-US';
    utterance.rate = 0.8; // 稍慢一点，适合儿童
    utterance.pitch = 1.1; // 稍高一点，更亲切
    utterance.volume = 1.0;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 overflow-x-hidden">
      {/* 顶部导航 - 简化版 */}
      <div className="flex items-center justify-between border-b border-white/30 bg-white/40 p-2 backdrop-blur-sm">
        <button
          onClick={handleBackToHome}
          className="rounded-lg bg-white/80 px-3 py-1 text-base font-semibold text-gray-700 shadow transition-colors hover:bg-white"
        >
          ← 返回
        </button>
        <div className="flex flex-col items-center space-y-1">
          {/* 主要进度 */}
          <div className="flex items-center space-x-3">
            {currentCategoryId && (
              <div className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                分类模式
              </div>
            )}
            <div className="text-base font-bold text-gray-800">
              {currentIndex + 1} / {queue.length} ({Math.round((currentIndex / queue.length) * 100)}%)
            </div>
          </div>
          {/* 今日目标和总体进度 */}
          <div className="flex items-center space-x-3 text-xs text-gray-600">
            <span>今日: {userStats.practicedToday} / {settings.dailyGoal}</span>
            <span>·</span>
            <span>掌握: {userStats.masteredWords} / {userStats.totalWords}</span>
          </div>
        </div>
        <button
          onClick={handleSkip}
          className="rounded-lg bg-gray-100 px-3 py-1 text-sm text-gray-600 transition-colors hover:bg-gray-200"
        >
          ⏭️ 跳过
        </button>
      </div>

      {/* 主要内容区 - 居中聚焦 */}
      <div className="flex flex-1 flex-col items-center justify-center p-4 w-full">
        {practiceState === 'practicing' ? (
          <div className="w-full max-w-3xl space-y-4">
            {/* 分类标题 */}
            {currentCategory && (
              <div className="text-center">
                <div className="inline-flex items-center space-x-2 rounded-lg bg-gradient-to-r from-blue-100 to-purple-100 px-4 py-2">
                  <span className="text-2xl">{currentCategory.icon}</span>
                  <span className="text-lg font-bold text-gray-700">{currentCategory.name}</span>
                </div>
              </div>
            )}

            {/* 简化的进度指示器 */}
            <div className="flex items-center justify-center space-x-3">
              <div className="flex items-center space-x-1 rounded-lg bg-yellow-100 px-3 py-1">
                <span className="text-lg">⭐</span>
                <span className="text-base font-bold text-yellow-700">{stars}</span>
              </div>
              {streak > 1 && (
                <motion.div
                  className="flex items-center space-x-1 rounded-lg bg-orange-100 px-3 py-1"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 0.3, repeat: 1 }}
                >
                  <span className="text-lg">🔥</span>
                  <span className="text-base font-bold text-orange-700">{streak}</span>
                </motion.div>
              )}
            </div>

            {/* 难度指示器 */}
            <div className="flex items-center justify-center">
              <div className="flex items-center space-x-2 rounded-lg bg-blue-50 px-3 py-1">
                <span className="text-sm text-blue-600">提示:</span>
                <span className="text-base font-bold text-blue-700">
                  {Math.round((maskedWord.hints.length / currentWord.word.length) * 100)}%
                </span>
                <span className="text-sm text-blue-600">
                  ({currentWord.mastery.correctCount}次正确)
                </span>
              </div>
            </div>

            {/* 例句展示 - 简化版 */}
            <div className="text-center">
              <div
                className="text-xl font-medium leading-relaxed text-gray-700"
                dangerouslySetInnerHTML={{
                  __html: currentWord.example.replace(
                    new RegExp(currentWord.word, 'gi'),
                    `<span class="inline-block mx-1 px-2 py-1 bg-yellow-200 text-gray-800 rounded-lg font-bold text-2xl">${maskedWord.masked}</span>`
                  )
                }}
              />
              <div className="mt-3 flex items-center justify-center space-x-3">
                <span className="text-base text-gray-600">{currentWord.ipa}</span>
                <span className="text-gray-400">|</span>
                <span className="text-base text-gray-600">{currentWord.chinese}</span>
                {settings.soundEnabled && (
                  <button
                    onClick={playWordAudio}
                    className="ml-2 flex items-center space-x-1 rounded-lg bg-blue-100 px-3 py-1 text-blue-700 transition-colors hover:bg-blue-200"
                  >
                    <span className="text-lg">🔊</span>
                    <span className="text-sm font-medium">播放</span>
                  </button>
                )}
              </div>
            </div>

            {/* 输入框 - 视觉焦点 */}
            <div className="w-full">
              <TypingInput
                value={userInput}
                onChange={handleInputChange}
                correctWord={currentWord.word}
                isComplete={isComplete}
                feedback={feedback}
              />
            </div>

            {/* 提示文本 - 减小 */}
            <div className="text-center text-sm text-gray-500">
              按 <kbd className="px-1 py-0.5 bg-gray-200 rounded text-xs">Enter</kbd> 提交 · 按 <kbd className="px-1 py-0.5 bg-gray-200 rounded text-xs">Tab</kbd> 跳过 · 短语需输入空格
            </div>
          </div>
        ) : practiceState === 'learning' ? (
          /* 学习视图 - 答错时显示 */
          <LearningView
            correctWord={currentWord.word}
            userInput={lastUserInput}
            ipa={currentWord.ipa}
            chinese={currentWord.chinese}
            sentence={currentWord.example}
            onContinue={handleNext}
          />
        ) : (
          /* 完成动画 */
          <CompletionAnimation
            word={currentWord.word}
            ipa={currentWord.ipa}
            chinese={currentWord.chinese}
            sentence={currentWord.example}
            autoPlayAudio={settings.autoPlayAudio}
            onNext={handleNext}
            countdown={2}
            onSoundEffect={() => {
              if (settings.soundEnabled) {
                soundEffects.playComplete();
              }
            }}
          />
        )}
      </div>
    </div>
  );
}
