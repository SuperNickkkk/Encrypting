'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface CompletionAnimationProps {
  /** 单词 */
  word: string;
  /** 音标 */
  ipa: string;
  /** 中文释义 */
  chinese: string;
  /** 完整句子 */
  sentence: string;
  /** 是否自动播放音频 */
  autoPlayAudio?: boolean;
  /** 倒计时结束后回调 */
  onNext?: () => void;
  /** 倒计时时间（秒） */
  countdown?: number;
  /** 音效播放回调 */
  onSoundEffect?: () => void;
}

export function CompletionAnimation({
  word,
  ipa,
  chinese,
  sentence,
  autoPlayAudio = true,
  onNext,
  countdown = 3,
  onSoundEffect,
}: CompletionAnimationProps) {
  const [timeLeft, setTimeLeft] = useState(countdown);

  // 播放音效和语音
  useEffect(() => {
    // 播放音效（先播放）
    if (onSoundEffect) {
      const soundTimer = setTimeout(() => {
        onSoundEffect();
      }, 200);
      return () => clearTimeout(soundTimer);
    }

    // 播放语音（稍后播放，避免和音效冲突）
    if (autoPlayAudio && window.speechSynthesis) {
      const timer = setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = 'en-US';
        utterance.rate = 0.8;
        utterance.pitch = 1.1;

        window.speechSynthesis.speak(utterance);
      }, 600); // 延迟600ms播放语音，让音效先播放

      return () => clearTimeout(timer);
    }
  }, [word, autoPlayAudio, onSoundEffect]);

  // 倒计时
  useEffect(() => {
    if (timeLeft <= 0) {
      onNext?.();
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft(timeLeft - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft, onNext]);

  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center space-y-6 px-6">
      {/* 星星动画 */}
      <div className="relative">
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{
            type: 'spring',
            stiffness: 260,
            damping: 20,
          }}
          className="text-7xl"
        >
          ⭐
        </motion.div>

        {/* 光晕效果 */}
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 0, opacity: 0.5 }}
          animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <div className="text-7xl">✨</div>
        </motion.div>
      </div>

      {/* 完成信息 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex max-w-xl flex-col items-center space-y-3 text-center"
      >
        {/* 单词和音标 */}
        <div className="space-y-1">
          <h2 className="text-4xl font-bold text-gray-800">{word}</h2>
          <p className="text-2xl text-gray-600">{ipa}</p>
        </div>

        {/* 中文释义 */}
        <div className="rounded-xl bg-purple-100 px-5 py-2">
          <p className="text-2xl font-medium text-purple-800">{chinese}</p>
        </div>

        {/* 完整句子 */}
        <div className="rounded-xl bg-blue-50 px-5 py-3">
          <p className="text-xl text-gray-700">{sentence}</p>
        </div>

        {/* 倒计时 */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: 'spring' }}
          className="mt-6"
        >
          <div className="flex flex-col items-center space-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-xl text-gray-500">下一个</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 text-white text-lg font-bold shadow-lg">
                {timeLeft}
              </div>
            </div>
            <p className="text-xs text-gray-400">按 Enter 或 空格键快速跳过</p>
          </div>
        </motion.div>
      </motion.div>

      {/* 彩带效果（简化版） */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute top-0"
            style={{
              left: `${Math.random() * 100}%`,
            }}
            initial={{ y: -100, rotate: Math.random() * 360 }}
            animate={{ y: ['0vh', '100vh'] }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
              ease: 'linear',
            }}
          >
            <div className="text-3xl">{['🎉', '✨', '⭐', '🎊'][Math.floor(Math.random() * 4)]}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
