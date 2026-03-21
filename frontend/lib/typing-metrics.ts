/**
 * 键入熟练度分析工具 - 快速实施版本
 *
 * 核心功能：
 * 1. 收集详细打字指标
 * 2. 计算多维度评分
 * 3. 判断记忆状态
 */

// ============================================================================
// 类型定义
// ============================================================================

export interface DetailedTypingMetrics {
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

export interface RealtimeTypingState {
  /** 单词开始时间 */
  wordStartTime: number;
  /** 首次按键时间 */
  firstKeyPressTime: number | null;
  /** 按键时间戳记录 */
  keyTimestamps: number[];
  /** 回删次数 */
  backspaceCount: number;
  /** 错误位置 */
  errorPositions: Set<number>;
}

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

export type MemoryLevel =
  | 'automatic'    // L6: 自动化提取
  | 'fluent'       // L5: 流畅回忆
  | 'skilled'      // L4: 熟练回忆
  | 'conscious'    // L3: 意识回忆
  | 'struggling'   // L2: 检索困难
  | 'forgotten';   // L1: 遗忘状态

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

// ============================================================================
// 实时状态管理
// ============================================================================

/**
 * 创建初始实时状态
 */
export function createInitialTypingState(): RealtimeTypingState {
  return {
    wordStartTime: Date.now(),
    firstKeyPressTime: null,
    keyTimestamps: [],
    backspaceCount: 0,
    errorPositions: new Set(),
  };
}

/**
 * 处理按键事件
 */
export function handleKeyPress(
  state: RealtimeTypingState,
  key: string,
  userInput: string,
  correctWord: string
): RealtimeTypingState {
  const newState = { ...state };

  // 记录首次按键
  if (!state.firstKeyPressTime && key.length === 1) {
    newState.firstKeyPressTime = Date.now();
  }

  // 记录字母按键时间戳
  if (key.length === 1) {
    newState.keyTimestamps = [...state.keyTimestamps, Date.now()];
  }

  // 记录回删
  if (key === 'Backspace') {
    newState.backspaceCount = state.backspaceCount + 1;
  }

  // 检测错误位置
  if (key.length === 1 && userInput.length < correctWord.length) {
    const currentIndex = userInput.length;
    if (key !== correctWord[currentIndex]) {
      newState.errorPositions = new Set([
        ...state.errorPositions,
        currentIndex,
      ]);
    }
  }

  return newState;
}

// ============================================================================
// 详细指标计算
// ============================================================================

/**
 * 计算详细打字指标
 */
export function calculateDetailedMetrics(
  state: RealtimeTypingState
): DetailedTypingMetrics {
  const now = Date.now();
  const totalDuration = (now - state.wordStartTime) / 1000;  // 转换为秒

  const firstKeyLatency = state.firstKeyPressTime
    ? (state.firstKeyPressTime - state.wordStartTime) / 1000
    : totalDuration;

  // 计算按键间隔
  const intervals: number[] = [];
  for (let i = 1; i < state.keyTimestamps.length; i++) {
    intervals.push(
      state.keyTimestamps[i] - state.keyTimestamps[i - 1]
    );
  }

  // 计算一致性分数
  const consistency = calculateConsistency(intervals);

  return {
    totalDuration,
    firstKeyLatency,
    interKeyIntervals: intervals,
    consistency,
    backspaceCount: state.backspaceCount,
    errorCount: state.errorPositions.size,
    timestamp: now,
  };
}

/**
 * 计算按键一致性（0-1）
 *
 * 基于标准差：标准差越小，一致性越高
 */
function calculateConsistency(intervals: number[]): number {
  if (intervals.length === 0) return 0;

  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;

  if (mean === 0) return 1;

  const variance = intervals.reduce((sum, interval) =>
    sum + Math.pow(interval - mean, 2), 0
  ) / intervals.length;

  const stdDev = Math.sqrt(variance);

  // 转换为0-1分数（标准差越小，分数越高）
  // 使用sigmoid函数平滑转换
  return 1 / (1 + stdDev / 200);
}

// ============================================================================
// 评分系统
// ============================================================================

/**
 * 计算键入熟练度综合评分
 */
export function calculateProficiencyScore(
  metrics: DetailedTypingMetrics,
  wordLength: number,
  baseline: UserBaseline
): TypingProficiencyScore {
  // 1. 时间评分（40%权重）
  const timeScore = calculateTimeScore(metrics, wordLength, baseline);

  // 2. 流畅度评分（30%权重）
  const fluencyScore = metrics.consistency * 100;

  // 3. 准确性评分（30%权重）
  const accuracyScore = calculateAccuracyScore(metrics);

  // 总分（加权平均）
  const totalScore =
    timeScore * 0.4 +
    fluencyScore * 0.3 +
    accuracyScore * 0.3;

  // 判断记忆状态
  const memoryLevel = determineMemoryLevel(
    totalScore,
    timeScore,
    fluencyScore,
    metrics.firstKeyLatency
  );

  return {
    timeScore,
    fluencyScore,
    accuracyScore,
    totalScore,
    memoryLevel,
  };
}

/**
 * 计算时间评分（0-100）
 */
function calculateTimeScore(
  metrics: DetailedTypingMetrics,
  wordLength: number,
  baseline: UserBaseline
): number {
  // 计算预期时间
  const expectedTime = calculateExpectedTime(wordLength, baseline);

  // 实际时间与预期时间的比率
  const ratio = metrics.totalDuration / expectedTime;

  // 转换为评分（使用分段函数）
  if (ratio < 0.8) return 100;  // 快20%+: 满分
  if (ratio < 1.0) return 90;   // 快0-20%: 优秀
  if (ratio < 1.2) return 75;   // 接近预期: 良好
  if (ratio < 1.5) return 60;   // 慢50%: 一般
  if (ratio < 2.0) return 40;   // 慢100%: 较差
  if (ratio < 3.0) return 20;   // 慢200%: 很差
  return 10;                     // 极慢: 最低分
}

/**
 * 计算预期时间（秒）
 */
function calculateExpectedTime(
  wordLength: number,
  baseline: UserBaseline
): number {
  const baseTime = 1000;  // 基础认知时间（1秒）
  const perLetterTime = baseline.averageTypingSpeed;

  return (baseTime + wordLength * perLetterTime) / 1000;
}

/**
 * 计算准确性评分（0-100）
 */
function calculateAccuracyScore(metrics: DetailedTypingMetrics): number {
  // 回删惩罚：每次回删扣5分
  const backspacePenalty = Math.min(50, metrics.backspaceCount * 5);

  // 错误惩罚：每个错误扣10分
  const errorPenalty = Math.min(50, metrics.errorCount * 10);

  return Math.max(0, 100 - backspacePenalty - errorPenalty);
}

/**
 * 判断记忆状态
 */
function determineMemoryLevel(
  totalScore: number,
  timeScore: number,
  fluencyScore: number,
  firstKeyLatency: number
): MemoryLevel {
  // L6: 自动化提取
  if (totalScore >= 90 &&
      timeScore >= 90 &&
      fluencyScore >= 85 &&
      firstKeyLatency < 0.5) {
    return 'automatic';
  }

  // L5: 流畅回忆
  if (totalScore >= 75 &&
      timeScore >= 75 &&
      fluencyScore >= 70 &&
      firstKeyLatency < 1.0) {
    return 'fluent';
  }

  // L4: 熟练回忆
  if (totalScore >= 60 &&
      timeScore >= 60 &&
      fluencyScore >= 50 &&
      firstKeyLatency < 2.0) {
    return 'skilled';
  }

  // L3: 意识回忆
  if (totalScore >= 40 &&
      timeScore >= 40 &&
      fluencyScore >= 30 &&
      firstKeyLatency < 3.0) {
    return 'conscious';
  }

  // L2: 检索困难
  if (totalScore >= 20) {
    return 'struggling';
  }

  // L1: 遗忘状态
  return 'forgotten';
}

// ============================================================================
// 用户基线管理
// ============================================================================

/**
 * 初始化用户基线
 */
export function initializeBaseline(
  ageGroup: '5-6' | '6-7'
): UserBaseline {
  const defaults = {
    '5-6': {
      averageTypingSpeed: 400,    // 5-6岁: 400ms/字母
      skilledWordSpeed: 350,
      newWordSpeed: 600,
    },
    '6-7': {
      averageTypingSpeed: 300,    // 6-7岁: 300ms/字母
      skilledWordSpeed: 250,
      newWordSpeed: 500,
    },
  };

  return {
    ageGroup,
    ...defaults[ageGroup],
  };
}

/**
 * 更新用户基线（滑动平均）
 */
export function updateBaseline(
  baseline: UserBaseline,
  newTypingSpeed: number,  // 毫秒/字母
  isNewWord: boolean
): UserBaseline {
  const alpha = 0.1;  // 学习率（可调整）

  return {
    ...baseline,
    averageTypingSpeed:
      baseline.averageTypingSpeed * (1 - alpha) +
      newTypingSpeed * alpha,
    skilledWordSpeed: isNewWord
      ? baseline.skilledWordSpeed
      : baseline.skilledWordSpeed * (1 - alpha) +
        newTypingSpeed * alpha,
    newWordSpeed: isNewWord
      ? baseline.newWordSpeed * (1 - alpha) +
        newTypingSpeed * alpha
      : baseline.newWordSpeed,
  };
}

// ============================================================================
// 工具函数
// ============================================================================

/**
 * 获取记忆状态的显示信息
 */
export function getMemoryLevelInfo(level: MemoryLevel): {
  label: string;
  description: string;
  color: string;
  icon: string;
} {
  const levelMap = {
    automatic: {
      label: '自动化提取',
      description: '无需思考，自然流畅',
      color: 'text-green-600',
      icon: '⚡',
    },
    fluent: {
      label: '流畅回忆',
      description: '反应迅速，节奏稳定',
      color: 'text-blue-600',
      icon: '💨',
    },
    skilled: {
      label: '熟练回忆',
      description: '需要短暂思考',
      color: 'text-purple-600',
      icon: '🎯',
    },
    conscious: {
      label: '意识回忆',
      description: '需要主动回忆',
      color: 'text-orange-600',
      icon: '🤔',
    },
    struggling: {
      label: '检索困难',
      description: '需要提示或多次尝试',
      color: 'text-red-600',
      icon: '😰',
    },
    forgotten: {
      label: '遗忘状态',
      description: '需要重新学习',
      color: 'text-gray-600',
      icon: '🔄',
    },
  };

  return levelMap[level];
}

/**
 * 格式化时间显示
 */
export function formatDuration(seconds: number): string {
  if (seconds < 1) {
    return `${Math.round(seconds * 1000)}ms`;
  }
  return `${seconds.toFixed(1)}s`;
}

/**
 * 格式化一致性分数
 */
export function formatConsistencyScore(score: number): string {
  const percentage = Math.round(score * 100);
  return `${percentage}%`;
}
