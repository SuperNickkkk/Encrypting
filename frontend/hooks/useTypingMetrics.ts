/**
 * React Hook: 键入熟练度追踪
 *
 * 使用示例：
 * ```tsx
 * const typingMetrics = useTypingMetrics();
 *
 * // 在输入框中使用
 * <input
 *   onKeyDown={(e) => typingMetrics.handleKeyDown(e, word)}
 *   onChange={(e) => typingMetrics.handleChange(e, correctWord)}
 * />
 *
 * // 获取详细指标
 * const metrics = typingMetrics.getMetrics();
 * const score = calculateProficiencyScore(metrics, wordLength, baseline);
 * ```
 */

import { useRef, useCallback, useEffect } from 'react';
import {
  createInitialTypingState,
  handleKeyPress,
  calculateDetailedMetrics,
  RealtimeTypingState,
  DetailedTypingMetrics,
} from '@/lib/typing-metrics';

export function useTypingMetrics() {
  const typingStateRef = useRef<RealtimeTypingState>(
    createInitialTypingState()
  );

  /**
   * 重置打字状态（开始新单词时调用）
   */
  const reset = useCallback(() => {
    typingStateRef.current = createInitialTypingState();
  }, []);

  /**
   * 处理按键事件
   */
  const handleKeyDown = useCallback((
    e: KeyboardEvent,
    userInput: string,
    correctWord: string
  ) => {
    typingStateRef.current = handleKeyPress(
      typingStateRef.current,
      e.key,
      userInput,
      correctWord
    );
  }, []);

  /**
   * 获取详细指标
   */
  const getMetrics = useCallback((): DetailedTypingMetrics => {
    return calculateDetailedMetrics(typingStateRef.current);
  }, []);

  /**
   * 获取实时状态（调试用）
   */
  const getState = useCallback(() => {
    return typingStateRef.current;
  }, []);

  return {
    reset,
    handleKeyDown,
    getMetrics,
    getState,
  };
}

/**
 * React Hook: 自动绑定到输入框
 *
 * 使用示例：
 * ```tsx
 * const typingInput = useTypingInput({
 *   correctWord: currentWord.word,
 *   onComplete: handleComplete,
 * });
 *
 * <input
 *   {...typingInput.getInputProps()}
 *   value={typingInput.value}
 * />
 * ```
 */

interface UseTypingInputOptions {
  correctWord: string;
  onComplete?: (metrics: DetailedTypingMetrics) => void;
  onMetricsUpdate?: (metrics: Partial<DetailedTypingMetrics>) => void;
  disabled?: boolean;
}

export function useTypingInput(options: UseTypingInputOptions) {
  const { correctWord, onComplete, onMetricsUpdate, disabled } = options;

  const typingMetrics = useTypingMetrics();
  const valueRef = useRef('');

  /**
   * 重置输入
   */
  const reset = useCallback(() => {
    typingMetrics.reset();
    valueRef.current = '';
  }, [typingMetrics]);

  /**
   * 处理输入变化
   */
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;

    const newValue = e.target.value;
    valueRef.current = newValue;

    // 实时检测错误
    const state = typingMetrics.getState();
    const errorCount = detectErrors(newValue, correctWord);

    onMetricsUpdate?.({
      errorCount,
      timestamp: Date.now(),
    } as Partial<DetailedTypingMetrics>);

    // 检查是否完成
    if (newValue.toLowerCase().trim() === correctWord.toLowerCase()) {
      const metrics = typingMetrics.getMetrics();
      onComplete?.(metrics);
      typingMetrics.reset();
    }
  }, [correctWord, disabled, typingMetrics, onComplete, onMetricsUpdate]);

  /**
   * 处理按键事件
   */
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    typingMetrics.handleKeyDown(
      e.nativeEvent,
      valueRef.current,
      correctWord
    );
  }, [correctWord, disabled, typingMetrics]);

  /**
   * 获取输入框的props
   */
  const getInputProps = useCallback(() => ({
    type: 'text',
    value: valueRef.current,
    onChange: handleChange,
    onKeyDown: handleKeyDown,
    disabled,
  }), [handleChange, handleKeyDown, disabled]);

  return {
    value: valueRef.current,
    reset,
    getInputProps,
    getMetrics: typingMetrics.getMetrics,
  };
}

/**
 * 检测输入错误
 */
function detectErrors(input: string, correct: string): number {
  let errorCount = 0;
  const minLength = Math.min(input.length, correct.length);

  for (let i = 0; i < minLength; i++) {
    if (input[i].toLowerCase() !== correct[i].toLowerCase()) {
      errorCount++;
    }
  }

  // 遗漏的错误
  if (input.length < correct.length) {
    errorCount += correct.length - input.length;
  }

  return errorCount;
}
