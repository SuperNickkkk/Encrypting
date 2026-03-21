/**
 * 扩展的数据类型定义
 * 支持会话记录、错误分析和完整历史数据
 */

import type { Word, WordMastery, DetailedMetrics, TypingProficiencyScore } from './word';

// ============================================================================
// 练习会话类型
// ============================================================================

/**
 * 练习模式
 */
export type PracticeMode = 'review' | 'category' | 'challenge';

/**
 * 单个单词的会话记录
 */
export interface WordSessionRecord {
  wordId: string;
  word: string;
  attempts: number;
  isCorrect: boolean;
  responseTime: number; // 秒
  detailedMetrics: DetailedMetrics;
  proficiencyScore: TypingProficiencyScore;
  errors: ErrorDetail[];
}

/**
 * 完整的练习会话
 */
export interface PracticeSession {
  id: string;
  userId: string;

  // 会话基本信息
  startTime: string; // ISO 8601
  endTime?: string; // ISO 8601
  durationSeconds?: number;

  // 会话统计
  wordsPracticed: number;
  wordsCorrect: number;
  wordsIncorrect: number;
  totalAttempts: number;

  // 会话表现指标
  averageTime: number;
  accuracyRate: number;
  consistencyScore: number;

  // 会话类型和上下文
  practiceMode: PracticeMode;
  categoryId?: string;

  // 会话详细数据
  sessionSummary: {
    words: WordSessionRecord[];
    overallStats: {
      totalDuration: number;
      avgFirstKeyLatency: number;
      avgConsistency: number;
      totalErrors: number;
      totalBackspaces: number;
    };
  };

  createdAt: string;
}

// ============================================================================
// 错误详情类型
// ============================================================================

/**
 * 错误类型
 */
export type ErrorType =
  | 'substitution'    // 替换错误（输入了错误的字符）
  | 'omission'        // 遗漏错误（漏输了字符）
  | 'insertion'       // 插入错误（多输了字符）
  | 'transposition';  // 换位错误（字符顺序错误）

/**
 * 错误详情
 */
export interface ErrorDetail {
  position: number;           // 错误位置（字符索引）
  expectedChar: string;       // 期望的字符
  actualChar: string;         // 实际输入的字符
  errorType: ErrorType;       // 错误类型
  timeSinceStart: number;     // 从开始输入到发生错误的时间（秒）
}

/**
 * 完整的错误记录（用于数据库存储）
 */
export interface TypingError {
  id: string;
  userId: string;
  wordId: string;
  sessionId?: string;

  // 错误基本信息
  errorPosition: number;
  expectedChar: string;
  actualChar: string;

  // 错误上下文
  wordText: string;
  userInput: string;

  // 错误类型
  errorType: ErrorType;

  // 时间信息
  errorTimestamp: string; // ISO 8601
  timeSinceStart: number;

  createdAt: string;
}

// ============================================================================
// 完整历史记录类型
// ============================================================================

/**
 * 单次练习记录
 */
export interface PracticeRecord {
  timestamp: string; // ISO 8601
  attempts: number;
  isCorrect: boolean;
  responseTime: number;
  detailedMetrics: DetailedMetrics;
  proficiencyScore: TypingProficiencyScore;
  errors: ErrorDetail[];
}

/**
 * 完整的单词历史记录
 */
export interface WordFullHistory {
  wordId: string;
  records: PracticeRecord[];

  // 聚合统计
  totalPractices: number;
  totalCorrect: number;
  totalIncorrect: number;
  averageAccuracy: number;

  // 趋势数据
  accuracyTrend: number[]; // 最近的准确率趋势
  speedTrend: number[]; // 最近的速度趋势
  consistencyTrend: number[]; // 最近的一致性趋势

  // 首次和最近练习
  firstPractice: string; // ISO 8601
  lastPractice: string; // ISO 8601
}

// ============================================================================
// 每日统计类型
// ============================================================================

/**
 * 每日学习统计
 */
export interface DailyLearningStats {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD

  // 每日统计
  sessionsCount: number;
  wordsPracticed: number;
  wordsCorrect: number;
  totalPracticeTime: number; // 秒

  // 每日平均指标
  avgAccuracy: number;
  avgConsistency: number;
  avgResponseTime: number;

  // 每日进步指标
  newWordsLearned: number;
  wordsMastered: number;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 错误模式分析类型
// ============================================================================

/**
 * 错误模式统计
 */
export interface ErrorPatternStats {
  // 按错误类型统计
  byType: {
    substitution: number;
    omission: number;
    insertion: number;
    transposition: number;
  };

  // 按字符统计（最常错的字符）
  byCharacter: Array<{
    char: string;
    count: number;
    errorRate: number;
  }>;

  // 按位置统计（容易出错的位置）
  byPosition: Array<{
    position: number;
    count: number;
    errorRate: number;
  }>;

  // 常见错误对（expected -> actual）
  commonMistakes: Array<{
    expected: string;
    actual: string;
    count: number;
  }>;

  // 总体统计
  totalErrors: number;
  errorRate: number;
  mostCommonErrorType: ErrorType;
}

// ============================================================================
// 学习趋势分析类型
// ============================================================================

/**
 * 学习趋势数据点
 */
export interface TrendDataPoint {
  date: string; // YYYY-MM-DD
  value: number;
}

/**
 * 学习趋势分析
 */
export interface LearningTrends {
  // 准确率趋势
  accuracyTrend: TrendDataPoint[];

  // 速度趋势
  speedTrend: TrendDataPoint[];

  // 一致性趋势
  consistencyTrend: TrendDataPoint[];

  // 练习量趋势
  volumeTrend: TrendDataPoint[];

  // 掌握单词数趋势
  masteryTrend: TrendDataPoint[];

  // 趋势分析
  analysis: {
    accuracyChange: number; // 准确率变化（百分比）
    speedChange: number; // 速度变化（百分比）
    consistencyChange: number; // 一致性变化（百分比）
    overallProgress: 'improving' | 'stable' | 'declining';
  };
}

// ============================================================================
// 扩展的 WordMastery 类型
// ============================================================================

/**
 * 扩展的单词掌握度数据
 */
export interface ExtendedWordMastery extends WordMastery {
  // 完整历史记录（所有练习）
  fullHistory?: PracticeRecord[];

  // 错误模式统计
  errorPatterns?: ErrorPatternStats;

  // 学习曲线数据
  learningCurve?: {
    accuracyOverTime: number[];
    speedOverTime: number[];
    consistencyOverTime: number[];
  };
}

// ============================================================================
// 数据库同步类型
// ============================================================================

/**
 * 会话同步请求
 */
export interface SessionSyncRequest {
  session: PracticeSession;
  errors: TypingError[];
}

/**
 * 会话同步响应
 */
export interface SessionSyncResponse {
  success: boolean;
  sessionId?: string;
  errorCount?: number;
  error?: string;
}
