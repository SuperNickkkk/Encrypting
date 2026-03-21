/**
 * 特征选择步骤
 *
 * 功能：
 * - 手动选择特征
 * - 发色、发型、配饰等
 */

'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { ZootopiaFeatures, Gender } from '@/types/user';

interface FeaturesSelectionStepProps {
  profileData: {
    username?: string;
    gender?: Gender;
    age?: number;
  };
  features: ZootopiaFeatures;
  onUpdate: (features: Partial<ZootopiaFeatures>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export function FeaturesSelectionStep({
  profileData,
  features,
  onUpdate,
  onNext,
  onPrevious,
}: FeaturesSelectionStepProps) {
  const [localFeatures, setLocalFeatures] = useState<ZootopiaFeatures>({
    ...features,
    gender: profileData.gender || 'male',
    age: profileData.age || 6,
  });

  // 发色选项
  const hairColors = [
    { value: 'black' as const, label: '黑色', color: 'bg-gray-900' },
    { value: 'brown' as const, label: '棕色', color: 'bg-amber-800' },
    { value: 'blonde' as const, label: '金色', color: 'bg-yellow-400' },
    { value: 'red' as const, label: '红色', color: 'bg-red-600' },
    { value: 'gray' as const, label: '灰色', color: 'bg-gray-400' },
    { value: 'other' as const, label: '其他', color: 'bg-purple-400' },
  ];

  // 发型选项
  const hairStyles = [
    { value: 'short' as const, label: '短发', icon: '👱' },
    { value: 'long' as const, label: '长发', icon: '👩' },
    { value: 'curly' as const, label: '卷发', icon: '👨‍🦱' },
    { value: 'ponytail' as const, label: '马尾', icon: '👧' },
    { value: 'bald' as const, label: '光头', icon: '🧑‍🦲' },
    { value: 'other' as const, label: '其他', icon: '❓' },
  ];

  // 表情选项
  const expressions = [
    { value: 'friendly' as const, label: '友好', icon: '😊' },
    { value: 'confident' as const, label: '自信', icon: '😎' },
    { value: 'shy' as const, label: '害羞', icon: '😳' },
    { value: 'energetic' as const, label: '活力', icon: '🤩' },
    { value: 'calm' as const, label: '冷静', icon: '😌' },
  ];

  /**
   * 更新特征
   */
  const handleUpdate = (key: keyof ZootopiaFeatures, value: any) => {
    const updated = { ...localFeatures, [key]: value };
    setLocalFeatures(updated);
  };

  /**
   * 下一步
   */
  const handleNext = () => {
    onUpdate(localFeatures);
    onNext();
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-2xl w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-2xl p-8"
        >
          {/* 标题 */}
          <h2 className="mb-2 text-3xl font-bold text-center text-gray-800">
            选择你的特征 🎨
          </h2>
          <p className="mb-6 text-center text-gray-600">
            我们会根据这些特征生成你的疯狂动物城风格头像
          </p>

          <div className="space-y-6">
            {/* 发色 */}
            <div>
              <label className="mb-3 block text-lg font-semibold text-gray-700">
                头发颜色 💇
              </label>
              <div className="grid grid-cols-6 gap-2">
                {hairColors.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => handleUpdate('hairColor', color.value)}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      localFeatures.hairColor === color.value
                        ? 'border-blue-500 ring-2 ring-blue-300'
                        : 'border-gray-300 hover:border-blue-300'
                    }`}
                  >
                    <div className={`w-8 h-8 mx-auto mb-1 rounded-full ${color.color}`} />
                    <div className="text-xs text-gray-700">{color.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 发型 */}
            <div>
              <label className="mb-3 block text-lg font-semibold text-gray-700">
                发型 💇‍♂️
              </label>
              <div className="grid grid-cols-6 gap-2">
                {hairStyles.map((style) => (
                  <button
                    key={style.value}
                    type="button"
                    onClick={() => handleUpdate('hairStyle', style.value)}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      localFeatures.hairStyle === style.value
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-300'
                        : 'border-gray-300 hover:border-blue-300'
                    }`}
                  >
                    <div className="text-3xl mb-1">{style.icon}</div>
                    <div className="text-xs text-gray-700">{style.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 配饰 */}
            <div>
              <label className="mb-3 block text-lg font-semibold text-gray-700">
                配饰 👓
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleUpdate('hasGlasses', !localFeatures.hasGlasses)}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    localFeatures.hasGlasses
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-300 hover:border-blue-300'
                  }`}
                >
                  <div className="text-3xl mb-2">👓</div>
                  <div className="text-sm font-semibold text-gray-700">戴眼镜</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdate('hasHat', !localFeatures.hasHat)}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    localFeatures.hasHat
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-300 hover:border-blue-300'
                  }`}
                >
                  <div className="text-3xl mb-2">🎩</div>
                  <div className="text-sm font-semibold text-gray-700">戴帽子</div>
                </button>
              </div>
            </div>

            {/* 表情 */}
            <div>
              <label className="mb-3 block text-lg font-semibold text-gray-700">
                表情风格 😊
              </label>
              <div className="grid grid-cols-5 gap-2">
                {expressions.map((expr) => (
                  <button
                    key={expr.value}
                    type="button"
                    onClick={() => handleUpdate('expression', expr.value)}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      localFeatures.expression === expr.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-300 hover:border-blue-300'
                    }`}
                  >
                    <div className="text-3xl mb-1">{expr.icon}</div>
                    <div className="text-xs text-gray-700">{expr.label}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 按钮 */}
          <div className="mt-8 flex space-x-3">
            <button
              type="button"
              onClick={onPrevious}
              className="flex-1 py-3 text-lg font-semibold text-gray-700 bg-gray-200 rounded-xl hover:bg-gray-300 transition-colors"
            >
              上一步
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 py-3 text-lg font-semibold text-white bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all"
            >
              下一步 →
            </button>
          </div>

          {/* 提示 */}
          <p className="mt-4 text-center text-sm text-gray-700">
            💡 如果不确定，可以选择最像你的选项
          </p>
        </motion.div>
      </div>
    </div>
  );
}
