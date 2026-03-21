'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Word, MemoryLevel } from '@/types/word';
import { groupWordsByMemoryLevel, getMemoryLevelDisplay } from '@/lib/progress-utils';

interface MemoryStatusGridProps {
  words: Word[];
}

/**
 * 记忆状态网格组件
 *
 * 以儿童友好的方式展示6层记忆状态的单词分布
 */
export function MemoryStatusGrid({ words }: MemoryStatusGridProps) {
  const [expandedLevel, setExpandedLevel] = useState<MemoryLevel | null>(null);
  const memoryGroups = groupWordsByMemoryLevel(words);

  // 记忆状态显示顺序（从高到低）
  const levelOrder: MemoryLevel[] = [
    'automatic',
    'fluent',
    'skilled',
    'conscious',
    'struggling',
    'forgotten',
  ];

  return (
    <div className="rounded-2xl bg-white p-6 shadow-xl">
      <h2 className="mb-4 text-3xl font-bold text-gray-800">🌟 记忆状态小树</h2>

      {/* 网格布局 */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {levelOrder.map((level, index) => {
          const group = memoryGroups[level];
          const display = getMemoryLevelDisplay(level);
          const isEmpty = group.count === 0;

          return (
            <motion.div
              key={level}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              onClick={() => !isEmpty && setExpandedLevel(expandedLevel === level ? null : level)}
              className={`relative overflow-hidden rounded-xl p-4 transition-all ${
                isEmpty
                  ? 'bg-gray-50 opacity-60'
                  : 'cursor-pointer bg-white shadow-md hover:shadow-lg'
              }`}
            >
              {/* 顶部颜色条 */}
              {!isEmpty && (
                <div className={`absolute left-0 top-0 h-1 w-full ${display.color}`} />
              )}

              {/* 内容 */}
              <div className="mb-3 text-4xl">{display.emoji}</div>
              <div className={`mb-1 text-xl font-bold ${isEmpty ? 'text-gray-400' : 'text-gray-800'}`}>
                {display.name}
              </div>
              <div className={`mb-2 text-3xl font-bold ${isEmpty ? 'text-gray-300' : 'text-gray-900'}`}>
                {group.count}
                <span className="ml-1 text-base font-normal text-gray-500">个单词</span>
              </div>

              {/* 描述 */}
              {isEmpty ? (
                <p className="text-sm text-gray-400">还没有单词处于这个状态，加油！</p>
              ) : (
                <p className="text-sm text-gray-600">{display.description}</p>
              )}

              {/* 展开指示器 */}
              {!isEmpty && (
                <div className="mt-2 text-xs text-gray-400">
                  {expandedLevel === level ? '▼ 收起' : '▶ 展开'}
                </div>
              )}

              {/* 展开的单词列表 */}
              <AnimatePresence>
                {expandedLevel === level && !isEmpty && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-3 overflow-hidden border-t border-gray-200 pt-3"
                  >
                    <div className="max-h-60 space-y-2 overflow-y-auto">
                      {group.words.slice(0, 20).map((word) => (
                        <div
                          key={word.id}
                          className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-sm"
                        >
                          <span className="font-medium text-gray-800">{word.word}</span>
                          <span className="text-gray-500">{word.chinese}</span>
                        </div>
                      ))}
                      {group.words.length > 20 && (
                        <div className="text-center text-xs text-gray-400">
                          还有 {group.words.length - 20} 个单词...
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* 底部鼓励语 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.8 }}
        className="mt-4 text-center text-sm text-gray-500"
      >
        每练习一次，单词就会向上成长一层！🌱
      </motion.div>
    </div>
  );
}
