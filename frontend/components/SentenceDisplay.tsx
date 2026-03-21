'use client';

import { useState } from 'react';
import type { MaskedWord } from '@/types/word';

interface SentenceDisplayProps {
  /** 例句 */
  sentence: string;
  /** 完整单词 */
  fullWord: string;
  /** 挖空单词对象 */
  maskedWord: MaskedWord;
  /** 中文释义 */
  chineseMeaning: string;
  /** 音标 */
  ipa: string;
  /** 是否播放声音 */
  soundEnabled?: boolean;
}

export function SentenceDisplay({
  sentence,
  fullWord,
  maskedWord,
  chineseMeaning,
  ipa,
  soundEnabled = true,
}: SentenceDisplayProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  // 将例句中的单词替换为挖空版本
  const displaySentence = sentence.replace(
    new RegExp(fullWord, 'gi'),
    `<span class="inline-block mx-1 px-3 py-2 bg-yellow-200 text-gray-800 rounded-xl font-bold text-4xl tracking-wider">${maskedWord.masked}</span>`
  );

  // 播放单词发音
  const playAudio = () => {
    if (!soundEnabled || !window.speechSynthesis) {
      console.log('语音未启用或不支持');
      return;
    }

    setIsPlaying(true);

    const utterance = new SpeechSynthesisUtterance(fullWord);
    utterance.lang = 'en-US';
    utterance.rate = 0.8; // 稍慢一点，适合儿童
    utterance.pitch = 1.1; // 稍高一点，更亲切
    utterance.volume = 1.0; // 最大音量

    utterance.onend = () => {
      setIsPlaying(false);
    };

    utterance.onerror = (event) => {
      setIsPlaying(false);
      console.error('语音播放失败:', event);
    };

    // 取消之前的播放
    window.speechSynthesis.cancel();

    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="flex w-full max-w-3xl flex-col items-center space-y-6 px-6">
      {/* 例句展示 */}
      <div className="w-full text-center">
        <div
          className="text-2xl font-semibold leading-relaxed text-gray-800 sm:text-3xl"
          dangerouslySetInnerHTML={{ __html: displaySentence }}
        />
      </div>

      {/* 单词信息 */}
      <div className="flex flex-col items-center space-y-3">
        {/* 音标和发音按钮 */}
        <div className="flex items-center space-x-3">
          <span className="text-2xl text-gray-600">{ipa}</span>

          {soundEnabled && (
            <button
              onClick={playAudio}
              disabled={isPlaying}
              className={`
                group relative flex h-16 w-16 items-center justify-center rounded-xl
                transition-all duration-300
                ${isPlaying ? 'bg-green-500 scale-110' : 'bg-blue-500 hover:bg-blue-600 hover:scale-105'}
                shadow-lg hover:shadow-xl
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
              aria-label="播放发音"
            >
              <span
                className={`text-4xl ${isPlaying ? 'animate-pulse' : 'group-hover:animate-bounce-subtle'}`}
              >
                {isPlaying ? '🔊' : '🔈'}
              </span>

              {/* 波纹动画 */}
              {isPlaying && (
                <span className="absolute inset-0 animate-ping rounded-xl bg-green-400 opacity-75" />
              )}
            </button>
          )}
        </div>

        {/* 中文释义 */}
        <div className="rounded-xl bg-purple-100 px-5 py-2">
          <span className="text-2xl font-medium text-purple-800">{chineseMeaning}</span>
        </div>

        {/* 难度指示器 */}
        <div className="flex items-center space-x-2">
          <span className="text-lg text-gray-500">难度等级:</span>
          {[1, 2, 3].map((level) => (
            <div
              key={level}
              className={`h-2 w-6 rounded-full transition-all duration-300 ${
                level <= maskedWord.level
                  ? level === 1
                    ? 'bg-green-500'
                    : level === 2
                    ? 'bg-yellow-500'
                    : 'bg-red-500'
                  : 'bg-gray-300'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
