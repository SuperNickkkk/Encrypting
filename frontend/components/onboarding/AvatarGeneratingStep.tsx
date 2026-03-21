/**
 * 头像生成中 - 加载动画
 */

'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import type { AvatarStyle, ZootopiaFeatures } from '@/types/user';

interface AvatarGeneratingStepProps {
  features: ZootopiaFeatures;
  style: AvatarStyle;
  onSkip?: () => void; // 新增：跳过按钮回调
}

// 儿童友好的等待提示（轮播）
const CHILD_FRIENDLY_MESSAGES = [
  { emoji: '🎨', text: '小画家正在调配颜色...' },
  { emoji: '✨', text: '魔法画笔开始工作啦！' },
  { emoji: '🌈', text: '给你的头像加点彩虹色...' },
  { emoji: '🎭', text: '正在设计你的专属表情...' },
  { emoji: '🦊', text: '疯狂动物城的朋友们在帮忙呢！' },
  { emoji: '🎪', text: '马戏团的魔术师在施展魔法...' },
  { emoji: '🌟', text: '快完成啦，再等一小会儿！' },
];

export function AvatarGeneratingStep({ features, style, onSkip }: AvatarGeneratingStepProps) {
  const [messageIndex, setMessageIndex] = useState(0);

  // 每5秒切换一次提示语
  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % CHILD_FRIENDLY_MESSAGES.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const currentMessage = CHILD_FRIENDLY_MESSAGES[messageIndex];

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl shadow-2xl p-12"
        >
          {/* 动画图标 */}
          <AnimatePresence mode="wait">
            <motion.div
              key={messageIndex}
              initial={{ opacity: 0, scale: 0.5, rotate: -180 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.5, rotate: 180 }}
              transition={{ duration: 0.5 }}
              className="mb-8 text-9xl"
            >
              {currentMessage.emoji}
            </motion.div>
          </AnimatePresence>

          {/* 标题 */}
          <h2 className="mb-4 text-3xl font-bold text-gray-800">
            正在创作你的专属头像
          </h2>

          {/* 动态描述 */}
          <AnimatePresence mode="wait">
            <motion.p
              key={messageIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="mb-8 text-lg text-gray-600 h-7"
            >
              {currentMessage.text}
            </motion.p>
          </AnimatePresence>

          {/* 进度指示 */}
          <div className="flex justify-center space-x-2 mb-8">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                animate={{
                  scale: [1, 1.5, 1],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  delay: i * 0.2,
                }}
                className="w-4 h-4 rounded-full bg-gradient-to-r from-purple-400 to-pink-500"
              />
            ))}
          </div>

          {/* 鼓励提示 */}
          <motion.p
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="text-sm text-gray-700 mb-6"
          >
            🎉 大约需要1分钟，请耐心等待哦~
          </motion.p>

          {/* 跳过按钮 */}
          {onSkip && (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 3 }} // 3秒后显示
              onClick={onSkip}
              className="px-6 py-3 bg-gradient-to-r from-green-400 to-blue-500 text-white text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
            >
              💪 先开始学习，头像稍后自动完成！
            </motion.button>
          )}
        </motion.div>
      </div>
    </div>
  );
}
