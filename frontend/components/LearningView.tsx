'use client';

import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { soundEffects } from '@/lib/sound-effects';

interface LearningViewProps {
  /** 正确单词 */
  correctWord: string;
  /** 用户输入 */
  userInput: string;
  /** 音标 */
  ipa: string;
  /** 中文释义 */
  chinese: string;
  /** 完整句子 */
  sentence: string;
  /** 继续回调 */
  onContinue: () => void;
}

export function LearningView({
  correctWord,
  userInput,
  ipa,
  chinese,
  sentence,
  onContinue,
}: LearningViewProps) {
  // 播放温和的错误提示音
  useEffect(() => {
    const timer = setTimeout(() => {
      soundEffects.playError();
    }, 200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center space-y-6 px-6">
      {/* 温和的学习图标 */}
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{
          type: 'spring',
          stiffness: 200,
          damping: 20,
        }}
        className="text-7xl"
      >
        🌱
      </motion.div>

      {/* 学习信息 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex max-w-xl flex-col items-center space-y-4 text-center"
      >
        {/* 对比视图 */}
        <div className="w-full rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 p-6 shadow-lg">
          {/* 你的答案 */}
          <div className="mb-4">
            <p className="text-sm text-red-600 mb-2 font-medium">你的答案:</p>
            <p className="text-2xl text-red-500 font-medium">{userInput}</p>
          </div>

          {/* 分隔线 */}
          <div className="border-t border-amber-200 my-4"></div>

          {/* 正确答案 */}
          <div className="mb-4">
            <p className="text-sm text-green-600 mb-2 font-medium">正确答案:</p>
            <p className="text-3xl text-green-600 font-bold">{correctWord}</p>
          </div>

          {/* 音标和中文 */}
          <div className="flex items-center justify-center space-x-3 text-base text-gray-600">
            <span className="text-gray-700">{ipa}</span>
            <span className="text-gray-400">|</span>
            <span className="text-gray-700">{chinese}</span>
          </div>
        </div>

        {/* 例句 */}
        <div className="w-full rounded-xl bg-blue-50 px-5 py-3">
          <p className="text-lg text-gray-700">{sentence}</p>
        </div>

        {/* 提示继续 */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.4, type: 'spring' }}
          className="mt-4"
        >
          <div className="flex flex-col items-center space-y-2">
            <div className="rounded-full bg-blue-500 px-6 py-3 shadow-lg">
              <span className="text-lg font-semibold text-white">按任意键继续</span>
            </div>
            <p className="text-sm text-gray-500">记住正确答案，继续学习</p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
