/**
 * 头像预览和确认
 */

'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { AvatarStyle, ZootopiaFeatures } from '@/types/user';

interface AvatarPreviewStepProps {
  avatar: string;
  features: ZootopiaFeatures;
  style: AvatarStyle;
  onConfirm: (selectedAvatar: string) => void; // 传递选中的头像
  onRegenerate: () => void;
  avatarCount?: number; // 当前已生成的头像数量
  allAvatars?: string[]; // 所有生成的头像
}

export function AvatarPreviewStep({
  avatar,
  features,
  style,
  onConfirm,
  onRegenerate,
  avatarCount = 0,
  allAvatars = [],
}: AvatarPreviewStepProps) {
  // 使用受控的 selectedIndex，初始值选中最新的头像
  const [selectedIndex, setSelectedIndex] = useState(0);

  // 当 allAvatars 更新时，自动选中新头像
  useEffect(() => {
    if (allAvatars.length > 0) {
      const newIndex = allAvatars.length - 1;
      setSelectedIndex(newIndex);
      console.log(`🔄 头像列表更新，自动选中第 ${newIndex + 1} 个头像`);
    }
  }, [allAvatars]);

  // 使用选中的头像
  const displayAvatar = allAvatars.length > 0 ? allAvatars[selectedIndex] : avatar;

  console.log('📸 AvatarPreview 渲染:', {
    allAvatarsCount: allAvatars.length,
    selectedIndex,
    displayAvatarType: displayAvatar?.startsWith('<svg') ? 'SVG' :
                      displayAvatar?.startsWith('data:') ? 'base64' :
                      displayAvatar === '🎨' ? 'placeholder' : 'unknown',
    avatarCount,
  });

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md w-full">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl shadow-2xl p-8 text-center"
        >
          {/* 成功图标 */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="mb-6 text-6xl"
          >
            ✨
          </motion.div>

          {/* 标题 */}
          <h2 className="mb-4 text-3xl font-bold text-gray-800">
            头像生成完成！
          </h2>

          {/* 头像预览 */}
          <div className="mb-6 flex justify-center">
            <div className="relative w-48 h-48 overflow-hidden rounded-full border-8 border-gradient-to-r from-blue-400 to-purple-500 shadow-2xl">
              {displayAvatar?.startsWith('<svg') ? (
                <div
                  className="w-full h-full flex items-center justify-center bg-blue-50"
                  dangerouslySetInnerHTML={{ __html: displayAvatar }}
                />
              ) : displayAvatar?.startsWith('data:') ? (
                <img
                  src={displayAvatar}
                  alt="Your avatar"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    console.error('❌ 主头像加载失败:', displayAvatar?.substring(0, 50));
                    (e.target as HTMLImageElement).style.display = 'none';
                    (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-blue-100">
                  <span className="text-6xl">
                    {features.gender === 'male' ? '👦' : '👧'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 特征说明和生成提示 */}
          <div className="mb-6 space-y-3">
            <div className="p-4 bg-gray-50 rounded-xl">
              <p className="text-sm text-gray-600">
                {features.gender === 'male' ? '男孩' : '女孩'} · {features.age}岁
                {features.hairColor && ` · ${features.hairColor === 'black' ? '黑' : features.hairColor === 'brown' ? '棕' : features.hairColor === 'blonde' ? '金' : features.hairColor === 'red' ? '红' : '灰'}发`}
                {features.hasGlasses && ' · 戴眼镜'}
                {features.hasHat && ' · 戴帽子'}
              </p>
            </div>

            {/* 生成次数提示 */}
            <div className="text-center">
              <p className="text-sm text-blue-600 font-semibold">
                💡 这是第 {avatarCount}/3 个头像
                {avatarCount < 3 && ` (还可以再生成 ${3 - avatarCount} 个)`}
              </p>
            </div>
          </div>

          {/* 头像选择缩略图 */}
          {allAvatars.length > 1 && (
            <div className="mb-8">
              <p className="mb-3 text-sm text-gray-600">点击选择其他头像：</p>
              <div className="flex justify-center gap-3">
                {allAvatars.map((avatarOption, index) => (
                  <motion.button
                    key={index}
                    onClick={() => setSelectedIndex(index)}
                    className={`relative w-16 h-16 rounded-full border-4 overflow-hidden transition-all ${
                      selectedIndex === index
                        ? 'border-blue-500 scale-110 shadow-lg'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    whileHover={{ scale: selectedIndex === index ? 1.1 : 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {avatarOption?.startsWith('<svg') ? (
                      <div
                        className="w-full h-full flex items-center justify-center bg-blue-50"
                        dangerouslySetInnerHTML={{ __html: avatarOption }}
                      />
                    ) : avatarOption?.startsWith('data:') ? (
                      <img
                        src={avatarOption}
                        alt={`Avatar ${index + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          console.error(`❌ 缩略图 ${index + 1} 加载失败`);
                          (e.target as HTMLImageElement).style.display = 'none';
                          const fallback = (e.target as HTMLImageElement).nextElementSibling as HTMLElement;
                          if (fallback) fallback.classList.remove('hidden');
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-blue-100">
                        <span className="text-2xl">
                          {features.gender === 'male' ? '👦' : '👧'}
                        </span>
                      </div>
                    )}
                    {selectedIndex === index && (
                      <div className="absolute top-0 right-0 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center z-10">
                        <span className="text-white text-xs">✓</span>
                      </div>
                    )}
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* 按钮 */}
          <div className="flex flex-col space-y-3">
            <button
              onClick={() => onConfirm(displayAvatar || '')}
              className="w-full py-4 text-xl font-bold text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl hover:from-green-600 hover:to-emerald-700 transition-all hover:shadow-xl"
            >
              ✅ 太棒了，使用这个头像！
            </button>

            <button
              onClick={onRegenerate}
              disabled={avatarCount >= 3}
              className={`w-full py-3 text-lg font-semibold rounded-xl transition-colors ${
                avatarCount >= 3
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'text-gray-700 bg-gray-200 hover:bg-gray-300'
              }`}
            >
              {avatarCount >= 3 ? '✅ 已生成3个头像' : '🔄 重新生成'}
            </button>
          </div>

          {/* 提示 */}
          <p className="mt-4 text-sm text-gray-700">
            💡 以后也可以在设置中更换头像
          </p>
        </motion.div>
      </div>
    </div>
  );
}
