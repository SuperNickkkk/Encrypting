/**
 * AI分析服务 - 使用GPT-4o生成个性化练习洞察
 *
 * 功能：
 * 1. 分析用户的练习表现
 * 2. 提供个性化学习建议
 * 3. 识别弱项单词
 * 4. 生成鼓励性反馈
 */

import type { UserBaseline } from '@/types/word';

// ============================================================================
// 类型定义
// ============================================================================

export interface PracticeSessionSummary {
  /** 练习的单词列表 */
  words: Array<{
    word: string;
    chinese: string;
    attempts: number;
    correctCount: number;
    accuracy: number;
    averageTime: number;
    isCorrect: boolean; // 🔥 新增：标记本次练习是否正确
    lastDetailedMetrics?: {
      totalDuration: number;
      firstKeyLatency: number;
      consistency: number;
      backspaceCount: number;
      errorCount: number;
    } | null;
    memoryLevel?: string;
  }>;
  /** 总体统计 */
  totalStats: {
    totalWords: number;
    correctCount: number;
    wrongCount: number; // 🔥 新增：错误数量
    skippedCount: number; // 🔥 新增：跳过数量
    totalTime: number;
    starsEarned: number;
    averageAccuracy: number;
  };
  /** 用户信息 */
  userInfo: {
    ageGroup: '5-6' | '6-7';
    totalStars: number;
    streakDays: number;
    masteredWords: number;
  };
}

export interface AIAnalysisResult {
  /** 总体评价 */
  overallFeedback: string;
  /** 亮点 */
  highlights: string[];
  /** 需要改进的方面 */
  improvements: string[];
  /** 学习建议 */
  suggestions: string[];
  /** 鼓励性话语 */
  encouragement: string;
}

// ============================================================================
// AI分析服务
// ============================================================================

const API_BASE_URL = 'https://api.chatanywhere.tech/v1';
const API_KEY = 'sk-fBg4CaWMVkd1pLQnKbvoBIfkQlVVBOMV6TEzZ27Rk6YgBcSL';
const MODEL = 'gpt-4o';

/**
 * 生成AI分析
 */
export async function generateAIAnalysis(
  summary: PracticeSessionSummary
): Promise<AIAnalysisResult> {
  try {
    const prompt = buildPrompt(summary);
    const result = await callOpenAI(prompt);
    return parseAIResult(result);
  } catch (error) {
    console.error('AI分析失败:', error);
    // 返回默认分析
    return generateDefaultAnalysis(summary);
  }
}

/**
 * 构建提示词
 */
function buildPrompt(summary: PracticeSessionSummary): string {
  const { words, totalStats, userInfo } = summary;

  // 🔥 分类单词：正确、错误、跳过
  const correctWords = words.filter(w => w.isCorrect);
  const wrongWords = words.filter(w => !w.isCorrect && w.attempts > 0);
  const skippedWords = words.filter(w => w.attempts === 0);

  return `你是一个专业的儿童英语学习顾问，专门为5-7岁儿童提供学习反馈。

## 用户信息
- 年龄组：${userInfo.ageGroup}岁
- 总星星数：${userInfo.totalStars}
- 连续学习天数：${userInfo.streakDays}天
- 已掌握单词：${userInfo.masteredWords}个

## 本次练习统计
- 练习单词总数：${totalStats.totalWords}个
- ✅ 正确单词：${totalStats.correctCount}个
- ❌ 错误单词：${totalStats.wrongCount}个
- ⏭️ 跳过单词：${totalStats.skippedCount}个
- 平均准确率：${(totalStats.averageAccuracy * 100).toFixed(1)}%
- 获得星星：${totalStats.starsEarned}颗

## 详细单词表现
${words.map((w, i) => {
  const metrics = w.lastDetailedMetrics;
  const statusIcon = w.isCorrect ? '✅' : (w.attempts === 0 ? '⏭️' : '❌');
  const statusText = w.isCorrect ? '正确' : (w.attempts === 0 ? '跳过' : '错误');
  return `${statusIcon} ${i + 1}. ${w.word} (${w.chinese}) - ${statusText}
   - 准确率：${(w.accuracy * 100).toFixed(0)}%
   - 尝试次数：${w.attempts}次
   - 平均时间：${w.averageTime.toFixed(1)}秒
   ${metrics ? `
   - 首键延迟：${metrics.firstKeyLatency.toFixed(2)}秒
   - 流畅度：${(metrics.consistency * 100).toFixed(0)}%
   - 回删次数：${metrics.backspaceCount}次
   - 记忆状态：${w.memoryLevel || '未知'}
   ` : ''}`;
}).join('\n')}

${wrongWords.length > 0 ? `
## ⚠️ 需要重点关注的单词
以下单词在本次练习中出现了错误，建议加强练习：
${wrongWords.map(w => `• ${w.word} (${w.chinese}) - 准确率仅 ${(w.accuracy * 100).toFixed(0)}%`).join('\n')}
` : ''}

${skippedWords.length > 0 ? `
## ⏭️ 跳过的单词
以下单词被跳过，下次可以尝试：
${skippedWords.map(w => `• ${w.word} (${w.chinese})`).join('\n')}
` : ''}

## 任务要求
请基于以上数据，生成一个温暖、鼓励性的分析报告，包含：

1. **总体评价**（2-3句话）：
   - 表扬孩子的努力和进步
   - 提到总共练习了多少个单词（必须准确数字）
   - 使用emoji和温暖的语言

2. **亮点**（2-3个）：
   - 孩子做得好的地方
   - 特别表扬正确率高的单词
   - 如果有连续答对的情况，也要提到

3. **需要改进**（1-2个）：
   - 温和地指出需要加强的地方
   - 特别提到错误或跳过的单词
   - 使用"可以更好"而非"不好"

4. **学习建议**（2-3个）：
   - 具体的、可操作的建议
   - 针对错误/跳过单词的练习方法
   - 保持连贯性的建议

5. **鼓励话语**（1句话）：
   - 激励孩子继续学习的话语
   - 强调坚持和进步的重要性

## 语言风格
- 温暖、友好、鼓励性
- 使用简单的语言，适合5-7岁儿童理解
- 适度使用emoji增加趣味性
- 避免批评性语言，使用"可以更好"而非"不好"
- **必须准确提到单词数量**

## 输出格式
请严格按照以下JSON格式输出（不要有其他文字）：
\`\`\`json
{
  "overallFeedback": "...",
  "highlights": ["...", "..."],
  "improvements": ["..."],
  "suggestions": ["...", "..."],
  "encouragement": "..."
}
\`\`\``;
}

/**
 * 调用OpenAI API
 */
async function callOpenAI(prompt: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: '你是一个专业的儿童英语学习顾问，专门为5-7岁儿童提供温暖、鼓励性的学习反馈。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API调用失败: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * 解析AI返回结果
 */
function parseAIResult(result: string): AIAnalysisResult {
  try {
    // 提取JSON部分
    const jsonMatch = result.match(/```json\n([\s\S]*?)\n```/);
    if (!jsonMatch) {
      throw new Error('无法找到JSON格式');
    }

    const parsed = JSON.parse(jsonMatch[1]);

    return {
      overallFeedback: parsed.overallFeedback || '',
      highlights: parsed.highlights || [],
      improvements: parsed.improvements || [],
      suggestions: parsed.suggestions || [],
      encouragement: parsed.encouragement || '',
    };
  } catch (error) {
    console.error('解析AI结果失败:', error);
    throw error;
  }
}

/**
 * 生成默认分析（AI调用失败时使用）
 */
function generateDefaultAnalysis(summary: PracticeSessionSummary): AIAnalysisResult {
  const { totalStats, userInfo, words } = summary;
  const accuracy = totalStats.averageAccuracy * 100;

  // 🔥 获取错误和跳过的单词
  const wrongWords = words.filter(w => !w.isCorrect && w.attempts > 0);
  const skippedWords = words.filter(w => w.attempts === 0);

  // 根据准确率和完成情况生成不同的反馈
  let overallFeedback = '';
  let highlights: string[] = [];
  let improvements: string[] = [];
  let suggestions: string[] = [];
  let encouragement = '';

  if (accuracy >= 90 && totalStats.wrongCount === 0 && totalStats.skippedCount === 0) {
    overallFeedback = `哇，你今天的表现真是太棒了！✨ ${totalStats.totalWords}个单词一次就全部答对了，真是一个超级厉害的小朋友！🌟`;
    highlights = [
      '所有单词都在第一次尝试中正确完成',
      '表现出色，正确率是满分哦！',
    ];
    improvements = wrongWords.length > 0
      ? [`有些单词多练习会更流畅，例如'${wrongWords[0].word}'哦~`]
      : ['继续保持这个状态，你一定能做得更好！'];
    suggestions = [
      '试着每天练习几个新单词，保持连贯性！📚',
      '和爸爸妈妈一起读这些单词，听听发音会更好哦！👪',
    ];
    encouragement = '继续加油，小小探险家，你是一颗冉冉升起的小星星！🚀';
  } else if (accuracy >= 70) {
    overallFeedback = `很不错！你今天练习了${totalStats.totalWords}个单词，答对了${totalStats.correctCount}个，准确率${accuracy.toFixed(0)}%，继续努力！💪`;
    highlights = [
      `完成了${totalStats.correctCount}个单词的练习`,
      '有些单词已经记得很牢了',
      '打字速度在不断提升',
    ];
    improvements = [
      ...(wrongWords.length > 0 ? [`有${wrongWords.length}个单词还需要多练习几次`] : ['注意看清每个字母再输入']),
    ];
    suggestions = [
      ...(wrongWords.length > 0 ? [`对于'${wrongWords.map(w => w.word).join('、')}'这些单词，可以多练习几遍`] : []),
      '先掌握短单词，再挑战长单词',
    ];
    encouragement = '每天都有进步，你真棒！🌟';
  } else {
    overallFeedback = `今天完成了练习，完成了${totalStats.totalWords}个单词，答对了${totalStats.correctCount}个，继续加油！📚`;
    highlights = [
      '坚持完成了所有练习',
      '有些字母打对了，很棒',
      `累计获得了${userInfo.totalStars}颗星星`,
    ];
    improvements = [
      '可以多练习几次，记住单词的拼写',
      '放慢速度，仔细看每个字母',
    ];
    suggestions = [
      '从短单词开始练习，循序渐进',
      '每天坚持练习5-10分钟',
      '遇到不会的可以先看看例句',
    ];
    encouragement = '学习需要时间，你已经很棒了！✨';
  }

  return {
    overallFeedback,
    highlights,
    improvements,
    suggestions,
    encouragement,
  };
}

/**
 * 生成练习会话总结
 */
export function buildPracticeSessionSummary(
  practicedWords: Array<{
    word: any;
    attempts: number;
    isCorrect: boolean;
  }>,
  userStats: any,
  userBaseline: any
): PracticeSessionSummary {
  // 🔥 调试日志：输入验证
  console.log('📊 buildPracticeSessionSummary 输入:', {
    practicedWordsLength: practicedWords.length,
    practicedWords: practicedWords.map(pw => ({
      word: pw.word?.word,
      isCorrect: pw.isCorrect,
      attempts: pw.attempts,
    })),
  });

  const words = practicedWords.map(pw => ({
    word: pw.word.word,
    chinese: pw.word.chinese,
    attempts: pw.attempts,
    correctCount: pw.word.mastery.correctCount,
    accuracy: pw.word.mastery.correctCount / pw.word.mastery.attempts,
    averageTime: pw.word.mastery.averageTime || 0,
    isCorrect: pw.isCorrect, // 🔥 传递本次练习结果
    lastDetailedMetrics: pw.word.mastery.lastDetailedMetrics,
    memoryLevel: pw.word.mastery.lastDetailedMetrics
      ? getMemoryLevelFromMetrics(pw.word.mastery.lastDetailedMetrics)
      : undefined,
  }));

  // 🔥 调试日志：输出验证
  console.log('📊 buildPracticeSessionSummary 输出:', {
    wordsLength: words.length,
    words: words.map(w => ({ word: w.word, accuracy: w.accuracy, isCorrect: w.isCorrect })),
  });

  const totalStats = {
    totalWords: practicedWords.length,
    correctCount: practicedWords.filter(pw => pw.isCorrect).length,
    wrongCount: practicedWords.filter(pw => !pw.isCorrect && pw.attempts > 0).length, // 🔥 错误但尝试过
    skippedCount: practicedWords.filter(pw => pw.attempts === 0).length, // 🔥 完全跳过
    totalTime: practicedWords.reduce((sum, pw) =>
      sum + (pw.word.mastery.averageTime || 0), 0
    ),
    starsEarned: practicedWords.filter(pw => pw.isCorrect).length,
    averageAccuracy: words.length > 0 ? words.reduce((sum, w) => sum + w.accuracy, 0) / words.length : 0,
  };

  const userInfo = {
    ageGroup: userBaseline.ageGroup,
    totalStars: userStats.totalStars,
    streakDays: userStats.streakDays,
    masteredWords: userStats.masteredWords,
  };

  const result = { words, totalStats, userInfo };

  // 🔥 调试日志：最终结果验证
  console.log('📊 buildPracticeSessionSummary 最终结果:', {
    wordsCount: result.words.length,
    totalWords: result.totalStats.totalWords,
    correctCount: result.totalStats.correctCount,
  });

  return result;
}

/**
 * 从指标判断记忆状态
 */
function getMemoryLevelFromMetrics(metrics: any): string {
  const consistency = metrics.consistency || 0;
  const firstKeyLatency = metrics.firstKeyLatency || 0;

  if (consistency > 0.85 && firstKeyLatency < 0.5) return '自动化提取';
  if (consistency > 0.7 && firstKeyLatency < 1.0) return '流畅回忆';
  if (consistency > 0.5 && firstKeyLatency < 2.0) return '熟练回忆';
  if (consistency > 0.3 && firstKeyLatency < 3.0) return '意识回忆';
  if (firstKeyLatency < 5.0) return '检索困难';
  return '遗忘状态';
}
