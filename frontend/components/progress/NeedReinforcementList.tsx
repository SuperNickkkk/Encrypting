'use client';

import { motion } from 'framer-motion';
import { Word } from '@/types/word';
import { getWordsNeedingReinforcement } from '@/lib/progress-utils';

interface NeedReinforcementListProps {
  words: Word[];
}

/**
 * 需要巩固的单词列表组件
 *
 * 以温和、鼓励的方式展示需要更多练习的单词
 */
export function NeedReinforcementList({ words }: NeedReinforcementListProps) {
  const reinforcementWords = getWordsNeedingReinforcement(words, 10);
  const isEmpty = reinforcementWords.length === 0;

  // 获取准确率对应的颜色
  const getAccuracyColor = (accuracy: number): string => {
    if (accuracy < 50) return 'text-red-600 bg-red-50';
    if (accuracy < 70) return 'text-orange-600 bg-orange-50';
    return 'text-green-600 bg-green-50';
  };

  // 获取分类emoji（使用单词首字母的通用emoji）
  const getCategoryEmoji = (category: string): string => {
    // 根据分类名称返回一个emoji
    const emojiMap: Record<string, string> = {
      '动物': '🐾',
      '颜色': '🎨',
      '数字': '🔢',
      '食物': '🍎',
      '身体': '👋',
      '家庭': '👨‍👩‍👧',
      '自然': '🌳',
      '学校': '🏫',
      '交通': '🚗',
    };

    // 精确匹配
    if (emojiMap[category]) {
      return emojiMap[category];
    }

    // 模糊匹配
    for (const [key, emoji] of Object.entries(emojiMap)) {
      if (category.includes(key)) {
        return emoji;
      }
    }

    // 默认图标
    return '📝';
  };

  return (
    <div className="rounded-2xl bg-white p-6 shadow-xl">
      <h2 className="mb-4 text-3xl font-bold text-gray-800">💪 需要巩固的单词</h2>

      {!isEmpty ? (
        <>
          {/* 上方鼓励语 */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4 text-base text-gray-600"
          >
            这些单词再练习几次就能掌握啦~ 💪
          </motion.p>

          {/* 单词列表 */}
          <div className="space-y-3">
            {reinforcementWords.map((item, index) => (
              <motion.div
                key={item.word.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3 transition-colors hover:bg-gray-100"
              >
                <div className="flex items-center gap-3">
                  {/* 分类图标 */}
                  <span className="text-2xl">{getCategoryEmoji(item.word.category)}</span>

                  {/* 单词信息 */}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold text-gray-800">
                        {item.word.word}
                      </span>
                      <span className="text-sm text-gray-500">{item.word.chinese}</span>
                    </div>
                    <div className="text-xs text-gray-400">{item.word.category}</div>
                  </div>
                </div>

                {/* 准确率和练习次数 */}
                <div className="flex items-center gap-3">
                  <div
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${getAccuracyColor(item.accuracy)}`}
                  >
                    准确率 {item.accuracy}%
                  </div>
                  <div className="rounded-full bg-gray-200 px-3 py-1 text-xs font-medium text-gray-600">
                    练习{item.word.mastery.attempts}次
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* 下方鼓励语 */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-4 text-center text-base text-gray-500"
          >
            坚持就是胜利！每练习一次就更熟练一点！🌟
          </motion.p>
        </>
      ) : (
        /* 空状态 */
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="py-8 text-center"
        >
          <div className="mb-4 text-6xl">🎉</div>
          <p className="text-xl font-semibold text-gray-800">太棒了！</p>
          <p className="mt-2 text-base text-gray-600">所有单词都掌握得很好！</p>
          <p className="mt-1 text-sm text-gray-500">继续保持，你就是最棒的！⭐</p>
        </motion.div>
      )}
    </div>
  );
}
