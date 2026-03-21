/**
 * 用户信息填写步骤
 *
 * 功能：
 * - 输入用户名
 * - 选择性别
 * - 选择年龄
 * - 填写喜好（可选）
 */

'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { UserProfile, Gender } from '@/types/user';

interface ProfileFormStepProps {
  initialData: Partial<UserProfile>;
  onUpdate: (data: Partial<UserProfile>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export function ProfileFormStep({
  initialData,
  onUpdate,
  onNext,
  onPrevious,
}: ProfileFormStepProps) {
  const [username, setUsername] = useState(initialData.username || '');
  const [gender, setGender] = useState<Gender>(initialData.gender || 'male');
  const [age, setAge] = useState(initialData.age || 6);
  const [preferences, setPreferences] = useState<string[]>(
    initialData.preferences || []
  );
  const [customPreference, setCustomPreference] = useState('');

  // 预设喜好选项
  const presetPreferences = [
    '🦖 恐龙',
    '🚀 太空',
    '🎨 艺术',
    '⚽ 运动',
    '🐾 动物',
    '🎵 音乐',
    '📖 阅读',
    '🎮 游戏',
  ];

  /**
   * 切换喜好
   */
  const togglePreference = (pref: string) => {
    if (preferences.includes(pref)) {
      setPreferences(preferences.filter((p) => p !== pref));
    } else {
      if (preferences.length < 5) {
        setPreferences([...preferences, pref]);
      } else {
        alert('最多选择5个喜好哦');
      }
    }
  };

  /**
   * 添加自定义喜好
   */
  const addCustomPreference = () => {
    if (customPreference.trim() && preferences.length < 5) {
      setPreferences([...preferences, customPreference.trim()]);
      setCustomPreference('');
    }
  };

  /**
   * 下一步（验证）
   */
  const handleNext = () => {
    // 验证用户名
    if (!username || username.trim().length < 2) {
      alert('请输入至少2个字符的用户名');
      return;
    }

    if (username.length > 20) {
      alert('用户名不能超过20个字符');
      return;
    }

    // 验证年龄
    if (age < 3 || age > 12) {
      alert('年龄需要在3-12岁之间');
      return;
    }

    // 更新数据
    onUpdate({
      username: username.trim(),
      gender,
      age,
      preferences,
    });

    onNext();
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-xl w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-2xl p-8"
        >
          {/* 标题 */}
          <h2 className="mb-6 text-3xl font-bold text-center text-gray-800">
            告诉我们关于你的信息 🌟
          </h2>

          {/* 用户名 */}
          <div className="mb-6">
            <label className="mb-2 block text-lg font-semibold text-gray-700">
              你的名字 *
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="输入你的名字"
              maxLength={20}
              className="w-full px-4 py-3 text-xl text-gray-800 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:outline-none transition-colors placeholder:text-gray-700"
              autoFocus
            />
            <p className="mt-1 text-sm text-gray-700">
              {username.length}/20 字符
            </p>
          </div>

          {/* 性别 */}
          <div className="mb-6">
            <label className="mb-3 block text-lg font-semibold text-gray-700">
              你是 * ♂/♀
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setGender('male')}
                className={`p-4 text-4xl rounded-xl border-2 transition-all ${
                  gender === 'male'
                    ? 'border-blue-500 bg-blue-50 scale-105'
                    : 'border-gray-300 hover:border-blue-300'
                }`}
              >
                👦
              </button>
              <button
                type="button"
                onClick={() => setGender('female')}
                className={`p-4 text-4xl rounded-xl border-2 transition-all ${
                  gender === 'female'
                    ? 'border-pink-500 bg-pink-50 scale-105'
                    : 'border-gray-300 hover:border-pink-300'
                }`}
              >
                👧
              </button>
            </div>
            <div className="mt-2 text-center text-sm text-gray-700">
              {gender === 'male' ? '男孩' : '女孩'}
            </div>
          </div>

          {/* 年龄 */}
          <div className="mb-6">
            <label className="mb-3 block text-lg font-semibold text-gray-700">
              你几岁啦？ *
            </label>
            <div className="flex items-center justify-center space-x-4">
              <button
                type="button"
                onClick={() => setAge(Math.max(3, age - 1))}
                className="w-12 h-12 text-2xl font-bold text-blue-600 bg-blue-100 rounded-xl hover:bg-blue-200 transition-colors"
              >
                -
              </button>
              <div className="w-24 py-3 text-4xl font-bold text-center text-gray-800 bg-gray-100 rounded-xl">
                {age}
              </div>
              <button
                type="button"
                onClick={() => setAge(Math.min(12, age + 1))}
                className="w-12 h-12 text-2xl font-bold text-blue-600 bg-blue-100 rounded-xl hover:bg-blue-200 transition-colors"
              >
                +
              </button>
            </div>
            <p className="mt-2 text-center text-sm text-gray-700">
              岁（3-12岁）
            </p>
          </div>

          {/* 喜好 */}
          <div className="mb-8">
            <label className="mb-3 block text-lg font-semibold text-gray-700">
              你喜欢什么？（最多选5个）
            </label>
            <div className="grid grid-cols-4 gap-2 mb-3">
              {presetPreferences.map((pref) => (
                <button
                  key={pref}
                  type="button"
                  onClick={() => togglePreference(pref)}
                  className={`p-3 text-sm rounded-lg border-2 transition-all ${
                    preferences.includes(pref)
                      ? 'border-green-500 bg-green-50 text-green-800'
                      : 'border-gray-300 hover:border-green-300 text-gray-800'
                  }`}
                >
                  {pref}
                </button>
              ))}
            </div>

            {/* 自定义喜好 */}
            <div className="flex space-x-2">
              <input
                type="text"
                value={customPreference}
                onChange={(e) => setCustomPreference(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomPreference();
                  }
                }}
                placeholder="或者输入你喜欢的..."
                className="flex-1 px-3 py-2 text-sm text-gray-800 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none placeholder:text-gray-700"
              />
              <button
                type="button"
                onClick={addCustomPreference}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors"
              >
                添加
              </button>
            </div>

            {/* 已选择的喜好 */}
            {preferences.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {preferences.map((pref) => (
                  <span
                    key={pref}
                    className="inline-flex items-center px-3 py-1 text-sm bg-green-100 text-green-800 rounded-full"
                  >
                    {pref}
                    <button
                      type="button"
                      onClick={() => togglePreference(pref)}
                      className="ml-2 text-green-600 hover:text-green-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 按钮 */}
          <div className="flex space-x-3">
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
        </motion.div>
      </div>
    </div>
  );
}
