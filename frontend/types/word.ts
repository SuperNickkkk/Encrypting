/**
 * 单词掌握度数据（用于间隔重复算法）
 */
export interface WordMastery {
  /** 尝试次数 */
  attempts: number;
  /** 正确次数 */
  correctCount: number;
  /** 平均完成时间（秒） */
  averageTime: number | null;
  /** 最后练习时间（ISO 8601 字符串） */
  lastAttempt: string | null;
  /** 当前难度等级（1-3） */
  difficultyLevel: 1 | 2 | 3;
  /** 下次复习时间（ISO 8601 字符串） */
  nextReview: string | null;
  /** SM-2 算法难度系数 */
  easeFactor: number;
  /** 当前间隔天数 */
  interval: number;
  /** 最后一次练习的详细指标（可选） */
  lastDetailedMetrics?: DetailedMetrics | null;
  /** 历史一致性分数（用于分析进步） */
  consistencyHistory?: number[];
  /** 历史首次按键延迟（用于分析进步） */
  firstKeyLatencyHistory?: number[];
}

/**
 * 详细打字指标
 */
export interface DetailedMetrics {
  /** 总时长（秒） */
  totalDuration: number;
  /** 首次按键延迟（秒） */
  firstKeyLatency: number;
  /** 按键间隔数组（毫秒） */
  interKeyIntervals: number[];
  /** 一致性分数（0-1） */
  consistency: number;
  /** 回删次数 */
  backspaceCount: number;
  /** 错误次数 */
  errorCount: number;
  /** 时间戳 */
  timestamp: number;
}

/**
 * 记忆状态等级
 */
export type MemoryLevel =
  | 'automatic'    // L6: 自动化提取
  | 'fluent'       // L5: 流畅回忆
  | 'skilled'      // L4: 熟练回忆
  | 'conscious'    // L3: 意识回忆
  | 'struggling'   // L2: 检索困难
  | 'forgotten';   // L1: 遗忘状态

/**
 * 键入熟练度评分
 */
export interface TypingProficiencyScore {
  /** 时间评分（0-100） */
  timeScore: number;
  /** 流畅度评分（0-100） */
  fluencyScore: number;
  /** 准确性评分（0-100） */
  accuracyScore: number;
  /** 总分（0-100） */
  totalScore: number;
  /** 记忆状态 */
  memoryLevel: MemoryLevel;
}

/**
 * 用户打字基线
 */
export interface UserBaseline {
  /** 平均每字母时间（毫秒） */
  averageTypingSpeed: number;
  /** 熟练单词的平均速度 */
  skilledWordSpeed: number;
  /** 新单词的平均速度 */
  newWordSpeed: number;
  /** 年龄组 */
  ageGroup: '5-6' | '6-7';
}

/**
 * 单词数据
 */
export interface Word {
  /** 唯一标识符 */
  id: string;
  /** 分类名称（中文） */
  category: string;
  /** 分类 ID（英文） */
  categoryId: string;
  /** 在分类中的序号 */
  order: number;
  /** 单词文本 */
  word: string;
  /** 音标 */
  ipa: string;
  /** 中文释义 */
  chinese: string;
  /** 例句 */
  example: string;
  /** 初始难度等级 */
  difficultyLevel: 1 | 2 | 3;
  /** 掌握度数据 */
  mastery: WordMastery;
}

/**
 * 分类元数据
 */
export interface Category {
  /** 图标（emoji） */
  icon: string;
  /** Tailwind CSS 颜色类名 */
  color: string;
  /** 唯一标识符 */
  id: string;
  /** 分类名称（中文） */
  name: string;
  /** 该分类下的单词数量 */
  wordCount: number;
}

/**
 * 间隔重复配置
 */
export interface SpacedRepetitionConfig {
  /** 初始间隔序列（天数） */
  initialIntervals: number[];
  /** 最小难度系数 */
  minEaseFactor: number;
  /** 最大难度系数 */
  maxEaseFactor: number;
  /** 每天最多新单词数 */
  maxDailyNewWords: number;
  /** 每天最多复习单词数 */
  maxDailyReviews: number;
}

/**
 * 难度等级
 */
export type DifficultyLevel = 1 | 2 | 3;

/**
 * 挖空单词显示
 */
export interface MaskedWord {
  /** 完整单词 */
  full: string;
  /** 挖空后的显示（用 _ 代替） */
  masked: string;
  /** 提示的字母索引 */
  hints: number[];
  /** 难度等级 */
  level: DifficultyLevel;
}

/**
 * 练习模式
 */
export type PracticeMode = 'review' | 'category' | 'challenge';

/**
 * 用户统计数据
 */
export interface UserStats {
  /** 总单词数 */
  totalWords: number;
  /** 已掌握的单词数（Level 3） */
  masteredWords: number;
  /** 今日练习数 */
  practicedToday: number;
  /** 连续学习天数 */
  streakDays: number;
  /** 总获得星星数 */
  totalStars: number;
  /** 最后学习日期（ISO 8601） */
  lastStudyDate: string | null;
}

/**
 * 应用设置
 */
export interface AppSettings {
  /** 是否启用语音 */
  soundEnabled: boolean;
  /** 是否自动播放发音 */
  autoPlayAudio: boolean;
  /** 每日练习目标 */
  dailyGoal: number;
  /** 界面语言 */
  language: 'zh' | 'en';
}
