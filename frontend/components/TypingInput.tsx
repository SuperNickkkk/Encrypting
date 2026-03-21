'use client';

import { useEffect, useRef } from 'react';
import { getInputValidation } from '@/lib/difficulty-system';

interface TypingInputProps {
  /** 用户输入的值 */
  value: string;
  /** 输入变化回调 */
  onChange: (value: string) => void;
  /** 正确单词 */
  correctWord: string;
  /** 是否完成 */
  isComplete?: boolean;
  /** 是否自动聚焦 */
  autoFocus?: boolean;
  /** 是否禁用 */
  disabled?: boolean;
  /** 反馈状态 */
  feedback?: 'correct' | 'incorrect' | null;
}

export function TypingInput({
  value,
  onChange,
  correctWord,
  isComplete = false,
  autoFocus = true,
  disabled = false,
  feedback,
}: TypingInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // 自动聚焦（包括feedback变化后）
  useEffect(() => {
    if (autoFocus && inputRef.current && !disabled && !feedback) {
      // 延迟聚焦，确保DOM已更新
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [autoFocus, disabled, feedback]);

  // 获取输入验证状态
  const validation = getInputValidation(value, correctWord);

  // 处理输入变化
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    // 允许字母、空格和点号（用于短语如 "fire truck" 和缩写如 "a.m."）
    const filteredValue = newValue.replace(/[^a-zA-Z.\s]/g, '');
    onChange(filteredValue);
  };

  // 根据反馈状态确定边框颜色（柔和色调）
  const getBorderColor = () => {
    if (feedback === 'correct') return 'border-emerald-400'; // 柔和绿色
    if (feedback === 'incorrect') return 'border-sky-400'; // 柔和蓝色
    return 'border-blue-300'; // 默认淡蓝色
  };

  // 构建显示的字符（带柔和颜色）
  const displayChars = correctWord.split('').map((char, index) => {
    if (index < value.length) {
      const status = validation[index];
      const colorClass = status === 'correct'
        ? 'text-emerald-600'  // 柔和的深绿色
        : 'text-sky-600';     // 柔和的深蓝色（不刺眼）
      return (
        <span key={index} className={`${colorClass} font-bold`}>
          {value[index]}
        </span>
      );
    } else {
      // 显示下划线
      return <span key={index} className="text-gray-400">_</span>;
    }
  });

  return (
    <div className="flex w-full max-w-4xl flex-col items-center space-y-3 px-4">
      {/* 字符显示区 */}
      <div className={`w-full min-h-[90px] items-center justify-center rounded-xl bg-white px-4 py-3 shadow-xl border-3 transition-all duration-300 ${getBorderColor()}`}>
        <div className="flex flex-wrap justify-center gap-2 text-3xl font-mono tracking-wider py-2">
          {displayChars}
        </div>
      </div>

      {/* 实际输入框 - 让用户直接在上面输入 */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleChange}
        disabled={disabled || isComplete || feedback !== null}
        className={`w-full h-12 bg-white border-3 rounded-lg text-center text-2xl font-bold outline-none focus:shadow-2xl transition-all placeholder:text-gray-700 ${getBorderColor()}`}
        placeholder="输入单词（可包含空格和点号）"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />

      {/* 进度提示 */}
      <div className="flex items-center space-x-2">
        {/* 进度条 - 柔和色调 */}
        <div className="h-2 w-32 overflow-hidden rounded-full bg-gray-200">
          <div
            className={`h-full transition-all duration-300 ${
              feedback === 'correct'
                ? 'bg-gradient-to-r from-emerald-300 to-emerald-500'  // 柔和绿色
                : feedback === 'incorrect'
                ? 'bg-gradient-to-r from-sky-300 to-sky-500'      // 柔和蓝色
                : 'bg-gradient-to-r from-blue-300 to-blue-500'    // 默认蓝色
            }`}
            style={{ width: `${Math.min((value.length / correctWord.length) * 100, 100)}%` }}
          />
        </div>

        {/* 进度文字 */}
        <span className="text-base font-semibold text-gray-700">
          {value.length} / {correctWord.length}
        </span>
      </div>
    </div>
  );
}
