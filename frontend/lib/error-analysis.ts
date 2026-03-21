/**
 * 错误模式分析工具
 * 用于分析用户的打字错误模式，提供针对性的改进建议
 */

import type {
  ErrorDetail,
  ErrorType,
  TypingError,
  ErrorPatternStats,
} from '@/types/extended-data'

// ============================================================================
// 错误类型分类
// ============================================================================

/**
 * 分类错误类型
 */
function classifyErrorType(
  expected: string,
  actual: string,
  position: number,
  fullWord: string
): ErrorType {
  // 遗漏错误：用户没有输入这个字符
  if (actual === '' || actual === undefined) {
    return 'omission'
  }

  // 插入错误：用户多输入了字符
  if (expected === '' || expected === undefined) {
    return 'insertion'
  }

  // 换位错误：相邻字符位置颠倒
  if (
    position > 0 &&
    position < fullWord.length - 1 &&
    expected === fullWord[position + 1] &&
    actual === fullWord[position - 1]
  ) {
    return 'transposition'
  }

  // 替换错误：输入了错误的字符
  if (expected !== actual) {
    return 'substitution'
  }

  return 'substitution' // 默认
}

/**
 * 从用户输入中提取错误详情
 */
function extractErrors(
  userInput: string,
  correctWord: string,
  startTime: number
): ErrorDetail[] {
  const errors: ErrorDetail[] = []
  const maxLength = Math.max(userInput.length, correctWord.length)

  for (let i = 0; i < maxLength; i++) {
    const expected = correctWord[i] || ''
    const actual = userInput[i] || ''

    if (expected !== actual) {
      const errorType = classifyErrorType(expected, actual, i, correctWord)

      errors.push({
        position: i,
        expectedChar: expected,
        actualChar: actual,
        errorType,
        timeSinceStart: (Date.now() - startTime) / 1000,
      })
    }
  }

  return errors
}

// ============================================================================
// 错误模式统计
// ============================================================================

/**
 * 分析错误模式
 */
function analyzeErrorPatterns(errors: TypingError[]): ErrorPatternStats {
  if (errors.length === 0) {
    return {
      byType: {
        substitution: 0,
        omission: 0,
        insertion: 0,
        transposition: 0,
      },
      byCharacter: [],
      byPosition: [],
      commonMistakes: [],
      totalErrors: 0,
      errorRate: 0,
      mostCommonErrorType: 'substitution',
    }
  }

  // 按错误类型统计
  const byType = {
    substitution: 0,
    omission: 0,
    insertion: 0,
    transposition: 0,
  }

  errors.forEach((err) => {
    byType[err.errorType]++
  })

  // 按字符统计
  const charCounts = new Map<string, number>()
  const charTotal = new Map<string, number>()

  errors.forEach((err) => {
    const char = err.expectedChar
    charCounts.set(char, (charCounts.get(char) || 0) + 1)
    charTotal.set(char, (charTotal.get(char) || 0) + 1)
  })

  const byCharacter = Array.from(charCounts.entries())
    .map(([char, count]) => ({
      char,
      count,
      errorRate: count / (charTotal.get(char) || 1),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10) // 前10个最常错的字符

  // 按位置统计
  const positionCounts = new Map<number, number>()
  const positionTotal = new Map<number, number>()

  errors.forEach((err) => {
    const pos = err.errorPosition
    positionCounts.set(pos, (positionCounts.get(pos) || 0) + 1)
    positionTotal.set(pos, (positionTotal.get(pos) || 0) + 1)
  })

  const byPosition = Array.from(positionCounts.entries())
    .map(([position, count]) => ({
      position,
      count,
      errorRate: count / (positionTotal.get(position) || 1),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10) // 前10个最容易出错的位置

  // 常见错误对
  const mistakeCounts = new Map<string, number>()

  errors.forEach((err) => {
    const key = `${err.expectedChar}->${err.actualChar}`
    mistakeCounts.set(key, (mistakeCounts.get(key) || 0) + 1)
  })

  const commonMistakes = Array.from(mistakeCounts.entries())
    .map(([key, count]) => {
      const [expected, actual] = key.split('->')
      return { expected, actual, count }
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 10) // 前10个最常见的错误对

  // 找出最常见的错误类型
  const mostCommonErrorType = (Object.entries(byType) as [ErrorType, number][])
    .sort((a, b) => b[1] - a[1])[0][0]

  return {
    byType,
    byCharacter,
    byPosition,
    commonMistakes,
    totalErrors: errors.length,
    errorRate: errors.length / (errors.length + 1), // 简化计算
    mostCommonErrorType,
  }
}

// ============================================================================
// 错误改进建议
// ============================================================================

/**
 * 生成错误改进建议
 */
function generateErrorSuggestions(stats: ErrorPatternStats): string[] {
  const suggestions: string[] = []

  // 基于错误类型的建议
  if (stats.byType.substitution > stats.totalErrors * 0.4) {
    suggestions.push('你经常输入错误的字符。建议：放慢速度，确认每个字母后再按下一个键。')
  }

  if (stats.byType.omission > stats.totalErrors * 0.3) {
    suggestions.push('你经常漏输字符。建议：完整地看完单词再开始输入，避免跳过字母。')
  }

  if (stats.byType.insertion > stats.totalErrors * 0.2) {
    suggestions.push('你经常多输字符。建议：输入前先在脑海中拼写单词，避免重复按键。')
  }

  if (stats.byType.transposition > stats.totalErrors * 0.2) {
    suggestions.push('你经常把字母顺序搞混。建议：注意字母的顺序，可以尝试分段记忆。')
  }

  // 基于常错字符的建议
  if (stats.byCharacter.length > 0) {
    const topChar = stats.byCharacter[0]
    suggestions.push(
      `你在输入字母 "${topChar.char}" 时最容易出错（${topChar.count}次）。建议：特别注意这个字母的位置。`
    )
  }

  // 基于错误位置的建议
  if (stats.byPosition.length > 0) {
    const topPos = stats.byPosition[0]
    if (topPos.position === 0) {
      suggestions.push('你在单词开头最容易出错。建议：开始输入前先看清第一个字母。')
    } else if (topPos.position > 5) {
      suggestions.push('你在单词后半部分容易出错。建议：保持专注，不要在快结束时放松警惕。')
    }
  }

  // 基于常见错误对的建议
  if (stats.commonMistakes.length > 0) {
    const topMistake = stats.commonMistakes[0]
    suggestions.push(
      `你经常把 "${topMistake.expected}" 输成 "${topMistake.actual}"（${topMistake.count}次）。建议：特别注意区分这两个字母。`
    )
  }

  // 如果没有明显的错误模式
  if (suggestions.length === 0) {
    suggestions.push('你的错误分布比较均匀，继续保持练习，注意每个字母的准确性。')
  }

  return suggestions
}

// ============================================================================
// 错误趋势分析
// ============================================================================

/**
 * 分析错误趋势（是否在改善）
 */
function analyzeErrorTrend(
  errors: TypingError[],
  windowSize: number = 10
): {
  isImproving: boolean
  recentErrorRate: number
  previousErrorRate: number
  change: number
} {
  if (errors.length < windowSize * 2) {
    return {
      isImproving: false,
      recentErrorRate: 0,
      previousErrorRate: 0,
      change: 0,
    }
  }

  // 按时间排序
  const sortedErrors = [...errors].sort(
    (a, b) =>
      new Date(a.errorTimestamp).getTime() - new Date(b.errorTimestamp).getTime()
  )

  // 计算最近的错误率
  const recentErrors = sortedErrors.slice(-windowSize)
  const recentErrorRate = recentErrors.length / windowSize

  // 计算之前的错误率
  const previousErrors = sortedErrors.slice(-windowSize * 2, -windowSize)
  const previousErrorRate = previousErrors.length / windowSize

  // 计算变化
  const change = previousErrorRate - recentErrorRate

  return {
    isImproving: change > 0,
    recentErrorRate,
    previousErrorRate,
    change,
  }
}

// ============================================================================
// 导出
// ============================================================================

export {
  classifyErrorType,
  extractErrors,
  analyzeErrorPatterns,
  generateErrorSuggestions,
  analyzeErrorTrend,
}
