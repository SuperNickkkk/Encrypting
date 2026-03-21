/**
 * 风格选择步骤
 *
 * 功能：
 * - 选择疯狂动物城风格变体
 * - 确认后触发头像生成
 */

'use client';

import { motion } from 'framer-motion';
import type { AvatarStyle } from '@/types/user';

interface StyleSelectionStepProps {
  selectedStyle: AvatarStyle;
  onSelect: (style: AvatarStyle) => void;
  onGenerate: () => void;
  onPrevious: () => void;
}

const styles = [
  {
    value: 'zootopia-cute' as const,
    name: '可爱风格',
    icon: '🐰',
    description: '像兔子朱迪一样可爱',
    color: 'from-pink-400 to-pink-600',
  },
  {
    value: 'zootopia-cool' as const,
    name: '酷帅风格',
    icon: '🦊',
    description: '像狐狸尼克一样帅气',
    color: 'from-orange-400 to-orange-600',
  },
  {
    value: 'zootopia-professional' as const,
    name: '专业风格',
    icon: '🦬',
    description: '像牛局长一样可靠',
    color: 'from-blue-400 to-blue-600',
  },
  {
    value: 'zootopia-artistic' as const,
    name: '艺术风格',
    icon: '🦩',
    description: '像夏奇羊一样闪耀',
    color: 'from-purple-400 to-purple-600',
  },
  {
    value: 'zootopia-sporty' as const,
    name: '运动风格',
    icon: '🐆',
    description: '像猎豹一样快速',
    color: 'from-green-400 to-green-600',
  },
];

export function StyleSelectionStep({
  selectedStyle,
  onSelect,
  onGenerate,
  onPrevious,
}: StyleSelectionStepProps) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-3xl w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-2xl p-8"
        >
          {/* 标题 */}
          <h2 className="mb-2 text-3xl font-bold text-center text-gray-800">
            选择你的头像风格 🎨
          </h2>
          <p className="mb-8 text-center text-gray-600">
            每种风格都有不同的特点，选择你最喜欢的吧！
          </p>

          {/* 风格卡片 */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
            {styles.map((style) => (
              <button
                key={style.value}
                type="button"
                onClick={() => onSelect(style.value)}
                className={`p-6 rounded-2xl border-2 transition-all transform hover:scale-105 ${
                  selectedStyle === style.value
                    ? 'border-blue-500 bg-blue-50 ring-4 ring-blue-300'
                    : 'border-gray-300 hover:border-blue-300'
                }`}
              >
                <div className={`mb-3 text-6xl ${style.color}`}>{style.icon}</div>
                <div className="mb-2 text-lg font-bold text-gray-800">
                  {style.name}
                </div>
                <div className="text-sm text-gray-600">{style.description}</div>
              </button>
            ))}
          </div>

          {/* 按钮 */}
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={onPrevious}
              className="flex-1 py-4 text-lg font-semibold text-gray-700 bg-gray-200 rounded-xl hover:bg-gray-300 transition-colors"
            >
              上一步
            </button>
            <button
              type="button"
              onClick={onGenerate}
              className="flex-1 py-4 text-xl font-bold text-white bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl hover:from-purple-600 hover:to-pink-700 transition-all hover:shadow-xl"
            >
              🎨 生成我的头像！
            </button>
          </div>

          {/* 提示 */}
          <p className="mt-4 text-center text-sm text-gray-700">
            ✨ AI会根据你选择的风格和特征生成个性化头像
          </p>
        </motion.div>
      </div>
    </div>
  );
}
