'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSettings, useProgressStore } from '@/stores/progress-store';

export default function SettingsPage() {
  const settings = useSettings();
  const updateSettings = useProgressStore((state) => state.updateSettings);
  const resetProgress = useProgressStore((state) => state.resetProgress);
  const [isTesting, setIsTesting] = useState(false);

  const handleResetProgress = () => {
    if (confirm('确定要重置所有学习进度吗？此操作不可撤销！')) {
      resetProgress();
      alert('✅ 进度已重置');
    }
  };

  const handleTestSpeech = () => {
    if (!window.speechSynthesis) {
      alert('❌ 您的浏览器不支持语音合成功能');
      return;
    }

    setIsTesting(true);

    const testWords = ['Hello', 'World', 'Beautiful'];
    let index = 0;

    const speakNext = () => {
      if (index >= testWords.length) {
        setIsTesting(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(testWords[index]);
      utterance.lang = 'en-US';
      utterance.rate = 0.8;
      utterance.pitch = 1.1;
      utterance.volume = 1.0;

      utterance.onend = () => {
        index++;
        setTimeout(speakNext, 500);
      };

      utterance.onerror = () => {
        setIsTesting(false);
        alert('❌ 语音播放出错');
      };

      window.speechSynthesis.speak(utterance);
    };

    speakNext();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-6">
      {/* 头部 */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="rounded-xl bg-white px-4 py-2 text-lg font-semibold text-gray-700 shadow-lg transition-colors hover:bg-gray-50"
        >
          ← 返回
        </Link>
        <h1 className="text-4xl font-bold text-gray-800">⚙️ 设置</h1>
        <div className="w-20" />
      </div>

      {/* 设置选项 */}
      <div className="mx-auto max-w-2xl space-y-4">
        {/* 声音设置 */}
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-4 text-2xl font-bold text-gray-800">🔊 声音设置</h2>

          <div className="space-y-3">
            <label className="flex items-center justify-between rounded-xl bg-gray-50 p-4 transition-colors hover:bg-gray-100">
              <div>
                <div className="text-lg font-semibold text-gray-800">启用声音</div>
                <div className="text-base text-gray-600">播放单词发音和音效</div>
              </div>
              <button
                onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                className={`relative h-12 w-24 rounded-full transition-colors duration-300 ${
                  settings.soundEnabled ? 'bg-green-500' : 'bg-gray-300'
                }`}
              >
                <div
                  className={`absolute top-1 h-10 w-10 rounded-full bg-white shadow-lg transition-transform duration-300 ${
                    settings.soundEnabled ? 'translate-x-14' : 'translate-x-1'
                  }`}
                />
              </button>
            </label>

            <label className="flex items-center justify-between rounded-xl bg-gray-50 p-4 transition-colors hover:bg-gray-100">
              <div>
                <div className="text-lg font-semibold text-gray-800">自动播放发音</div>
                <div className="text-base text-gray-600">完成单词时自动播放发音</div>
              </div>
              <button
                onClick={() => updateSettings({ autoPlayAudio: !settings.autoPlayAudio })}
                className={`relative h-12 w-24 rounded-full transition-colors duration-300 ${
                  settings.autoPlayAudio ? 'bg-blue-500' : 'bg-gray-300'
                }`}
              >
                <div
                  className={`absolute top-1 h-10 w-10 rounded-full bg-white shadow-lg transition-transform duration-300 ${
                    settings.autoPlayAudio ? 'translate-x-14' : 'translate-x-1'
                  }`}
                />
              </button>
            </label>

            {/* 语音测试按钮 */}
            <div className="rounded-xl bg-blue-50 p-4">
              <div className="mb-2 text-lg font-semibold text-gray-800">测试语音效果</div>
              <div className="mb-3 text-base text-gray-600">点击按钮测试浏览器语音合成功能</div>
              <button
                onClick={handleTestSpeech}
                disabled={isTesting}
                className={`flex items-center space-x-2 rounded-lg bg-blue-500 px-5 py-2 text-base font-semibold text-white transition-all hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed ${
                  isTesting ? 'animate-pulse' : ''
                }`}
              >
                <span className="text-xl">{isTesting ? '🔊' : '🎵'}</span>
                <span>{isTesting ? '播放中...' : '测试语音'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 学习目标 */}
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-4 text-2xl font-bold text-gray-800">🎯 学习目标</h2>

          <label className="block rounded-xl bg-gray-50 p-4 transition-colors hover:bg-gray-100">
            <div className="mb-2 text-lg font-semibold text-gray-800">每日练习目标</div>
            <div className="text-base text-gray-600 mb-3">设置每天想要练习的单词数量</div>
            <input
              type="range"
              min="5"
              max="50"
              step="5"
              value={settings.dailyGoal}
              onChange={(e) => updateSettings({ dailyGoal: parseInt(e.target.value) })}
              className="w-full"
            />
            <div className="mt-2 text-center text-2xl font-bold text-blue-600">
              {settings.dailyGoal} 个单词/天
            </div>
          </label>
        </div>

        {/* 数据管理 */}
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-4 text-2xl font-bold text-gray-800">💾 数据管理</h2>

          <div className="space-y-3">
            <div className="rounded-xl bg-red-50 p-4">
              <div className="mb-2 text-lg font-semibold text-red-800">重置学习进度</div>
              <div className="mb-3 text-base text-red-600">
                此操作将清除所有学习记录，无法撤销！
              </div>
              <button
                onClick={handleResetProgress}
                className="rounded-xl bg-red-500 px-6 py-2 text-lg font-semibold text-white transition-colors hover:bg-red-600"
              >
                🗑️ 重置进度
              </button>
            </div>
          </div>
        </div>

        {/* 应用信息 */}
        <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-purple-50 p-6 text-center">
          <div className="mb-3 text-5xl">📚</div>
          <h3 className="mb-2 text-xl font-bold text-gray-800">英语单词打字练习</h3>
          <p className="text-base text-gray-600">适合 5-7 岁儿童的科学学习系统</p>
          <p className="mt-3 text-sm text-gray-500">版本 1.0.0</p>
        </div>
      </div>
    </div>
  );
}
