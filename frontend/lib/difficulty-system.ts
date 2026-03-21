import type { MaskedWord, DifficultyLevel } from '@/types/word';
import type { WordMastery } from '@/types/word';

/**
 * 基于答对次数计算提示百分比（渐进式难度）
 * 答对次数越少，显示的字母越多（越简单）
 * 答对次数越多，显示的字母越少（越困难）
 *
 * @param correctCount - 答对次数
 * @param wordLength - 单词长度
 * @returns 提示百分比（0-1）
 */
export function calculateHintPercentage(correctCount: number, wordLength: number): number {
  // 对于非常短的单词（3-4个字母），始终显示至少1-2个字母
  if (wordLength <= 4) {
    if (correctCount === 0) return 0.75; // 显示75%（挖空25%）
    if (correctCount <= 2) return 0.5;  // 显示50%（挖空50%）
    if (correctCount <= 5) return 0.25; // 显示25%（挖空75%）
    return 0.0;                          // 完全挖空（需要完全回忆）
  }

  // 对于中等长度单词（5-8个字母）
  if (wordLength <= 8) {
    if (correctCount === 0) return 0.8;  // 显示80%（挖空20%）- 非常简单
    if (correctCount <= 2) return 0.6;  // 显示60%（挖空40%）- 简单
    if (correctCount <= 5) return 0.4;  // 显示40%（挖空60%）- 中等
    if (correctCount <= 8) return 0.2;  // 显示20%（挖空80%）- 困难
    return 0.0;                          // 完全挖空 - 挑战
  }

  // 对于长单词（9+个字母）
  if (correctCount === 0) return 0.85; // 显示85%（挖空15%）- 非常简单
  if (correctCount <= 2) return 0.7;  // 显示70%（挖空30%）- 简单
  if (correctCount <= 5) return 0.5;  // 显示50%（挖空50%）- 中等
  if (correctCount <= 8) return 0.3;  // 显示30%（挖空70%）- 困难
  if (correctCount <= 11) return 0.15; // 显示15%（挖空85%）- 非常困难
  return 0.0;                          // 完全挖空 - 挑战
}

/**
 * 获取提示索引（均匀分布）
 *
 * @param wordLength - 单词长度
 * @param percentage - 提示百分比
 * @returns 提示字母的索引数组
 */
export function getHintIndices(wordLength: number, percentage: number): number[] {
  const hintCount = Math.max(1, Math.floor(wordLength * percentage)); // 至少显示1个字母
  const indices: number[] = [];

  // 对于任何单词，优先显示首字母
  indices.push(0);

  // 如果还有剩余提示名额，均匀分布
  const remaining = hintCount - 1;
  if (remaining > 0) {
    const step = Math.floor((wordLength - 1) / (remaining + 1));
    for (let i = 1; i <= remaining; i++) {
      const idx = Math.min(i * step + step, wordLength - 1);
      if (!indices.includes(idx)) {
        indices.push(idx);
      }
    }
  }

  return indices.sort((a, b) => a - b);
}

/**
 * 基于掌握度数据挖空单词（新版本 - 基于答对次数）
 *
 * @param word - 完整单词
 * @param mastery - 单词掌握度数据
 * @returns 挖空后的单词对象
 */
export function maskWordByMastery(word: string, mastery: WordMastery): MaskedWord {
  const percentage = calculateHintPercentage(mastery.correctCount, word.length);
  const hintIndices = getHintIndices(word.length, percentage);

  // 生成挖空后的显示
  let masked = '';
  for (let i = 0; i < word.length; i++) {
    if (hintIndices.includes(i)) {
      masked += word[i];
    } else {
      masked += '_';
    }
  }

  return {
    full: word,
    masked,
    hints: hintIndices,
    level: mastery.difficultyLevel,
  };
}

/**
 * 根据用户输入更新挖空显示
 *
 * @param masked - 挖空单词对象
 * @param userInput - 用户输入的文本
 * @returns 更新后的挖空显示
 */
export function updateMaskedWord(masked: MaskedWord, userInput: string): string {
  let result = '';

  for (let i = 0; i < masked.full.length; i++) {
    if (i < userInput.length) {
      // 显示用户输入的字母
      result += userInput[i];
    } else if (masked.hints.includes(i)) {
      // 显示提示字母
      result += masked.full[i];
    } else {
      // 显示挖空
      result += '_';
    }
  }

  return result;
}

/**
 * 验证用户输入
 *
 * @param userInput - 用户输入
 * @param correctWord - 正确单词
 * @returns 是否完全正确
 */
export function validateInput(userInput: string, correctWord: string): boolean {
  return userInput.toLowerCase().trim() === correctWord.toLowerCase();
}

/**
 * 获取输入验证状态
 *
 * @param userInput - 用户输入
 * @param correctWord - 正确单词
 * @returns 每个字符的状态数组
 */
export function getInputValidation(userInput: string, correctWord: string): Array<'correct' | 'incorrect' | 'pending'> {
  const validation: Array<'correct' | 'incorrect' | 'pending'> = [];

  for (let i = 0; i < correctWord.length; i++) {
    if (i < userInput.length) {
      validation.push(userInput[i].toLowerCase() === correctWord[i].toLowerCase() ? 'correct' : 'incorrect');
    } else {
      validation.push('pending');
    }
  }

  return validation;
}

/**
 * 根据单词长度计算初始难度等级
 *
 * @param word - 单词
 * @returns 初始难度等级（1-3）
 */
export function calculateInitialDifficulty(word: string): DifficultyLevel {
  const length = word.length;

  if (length <= 4) {
    return 1; // 短单词：Level 1
  } else if (length <= 8) {
    return 2; // 中等单词：Level 2
  } else {
    return 3; // 长单词：Level 3
  }
}
