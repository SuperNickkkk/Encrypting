/**
 * 引导流程完成
 */

'use client';

import { motion } from 'framer-motion';

interface OnboardingCompleteStepProps {
  username: string;
  avatar: string;
  gender?: 'male' | 'female'; // 添加性别用于 emoji 回退
  onFinish: () => void;
}

export function OnboardingCompleteStep({
  username,
  avatar,
  gender = 'male',
  onFinish,
}: OnboardingCompleteStepProps) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md w-full">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="bg-white rounded-3xl shadow-2xl p-12 text-center"
        >
          {/* 庆祝动画 */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="mb-6 text-8xl"
          >
            🎉
          </motion.div>

          {/* 头像 */}
          <div className="mb-6 flex justify-center">
            <div className="w-32 h-32 overflow-hidden rounded-full border-4 border-blue-500 shadow-xl">
              {(() => {
                // 情况 1: SVG 默认头像 (直接渲染)
                if (avatar?.startsWith('<svg')) {
                  return (
                    <div
                      className="w-full h-full flex items-center justify-center bg-blue-50"
                      dangerouslySetInnerHTML={{ __html: avatar }}
                    />
                  );
                }

                // 情况 2: 占位符且无实际数据 (显示性别 emoji)
                if (avatar === '🎨' || !avatar) {
                  return (
                    <div className="w-full h-full flex items-center justify-center bg-blue-100">
                      <span className="text-6xl">
                        {gender === 'male' ? '👦' : '👧'}
                      </span>
                    </div>
                  );
                }

                // 情况 3: 图片 URL 或 base64 数据
                return (
                  <img
                    src={avatar}
                    alt={username}
                    className="w-full h-full object-cover"
                  />
                );
              })()}
            </div>
          </div>

          {/* 标题 */}
          <h1 className="mb-4 text-4xl font-bold text-gray-800">
            欢迎你，{username}！
          </h1>

          {/* 描述 */}
          <p className="mb-8 text-xl text-gray-600">
            一切都准备好了，让我们开始英语学习之旅吧！🚀
          </p>

          {/* 按钮 */}
          <button
            onClick={onFinish}
            className="w-full py-4 text-2xl font-bold text-white bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all hover:shadow-xl hover:scale-105"
          >
            开始学习 →
          </button>

          {/* 彩纸效果 */}
          <div className="mt-8 flex justify-center space-x-2">
            {['🎈', '⭐', '🌟', '✨', '🎊'].map((emoji, i) => (
              <motion.div
                key={emoji}
                initial={{ y: 0, opacity: 0 }}
                animate={{
                  y: -20,
                  opacity: 1,
                }}
                transition={{
                  delay: 0.5 + i * 0.1,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  duration: 1.5,
                }}
                className="text-4xl"
              >
                {emoji}
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
