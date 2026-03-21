/**
 * 头像生成模态框 - 儿童友好版
 *
 * 功能：
 * - 显示生成进度动画
 * - 轮播鼓励性提示语
 * - 支持生成3个头像选项
 */

'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';

interface AvatarGenerationModalProps {
  isOpen: boolean;
  onClose: () => void;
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

export function AvatarGenerationModal({ isOpen, onClose }: AvatarGenerationModalProps) {
  const [messageIndex, setMessageIndex] = useState(0);

  // 每5秒切换一次提示语
  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % CHILD_FRIENDLY_MESSAGES.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const currentMessage = CHILD_FRIENDLY_MESSAGES[messageIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-12 text-center"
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
          className="text-sm text-gray-500"
        >
          🎉 马上就好啦，请耐心等待哦~
        </motion.p>
      </motion.div>
    </div>
  );
}
