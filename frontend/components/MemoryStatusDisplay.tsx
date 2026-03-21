'use client';

import { TypingProficiencyScore, MemoryLevel, getMemoryLevelInfo } from '@/lib/typing-metrics';

interface MemoryStatusDisplayProps {
  score: TypingProficiencyScore;
  word: string;
}

export function MemoryStatusDisplay({ score, word }: MemoryStatusDisplayProps) {
  const levelInfo = getMemoryLevelInfo(score.memoryLevel);

  return (
    <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl p-6 shadow-xl border-2 border-blue-200">
      {/* 标题 */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-gray-800">记忆分析</h3>
        <span className="text-4xl">{levelInfo.icon}</span>
      </div>

      {/* 记忆状态 */}
      <div className={`mb-4 p-4 rounded-xl ${levelInfo.color.split(' ')[1]} bg-opacity-10`}>
        <div className="flex items-center space-x-3 mb-2">
          <span className="text-3xl">{levelInfo.icon}</span>
          <div>
            <div className={`font-bold text-lg ${levelInfo.color}`}>
              {levelInfo.label}
            </div>
            <div className="text-sm text-gray-600">{levelInfo.description}</div>
          </div>
        </div>
      </div>

      {/* 评分细分 */}
      <div className="space-y-3">
        <ScoreBar
          label="时间"
          score={score.timeScore}
          color="bg-gradient-to-r from-blue-400 to-blue-600"
          icon="⏱️"
        />
        <ScoreBar
          label="流畅度"
          score={score.fluencyScore}
          color="bg-gradient-to-r from-green-400 to-green-600"
          icon="💨"
        />
        <ScoreBar
          label="准确性"
          score={score.accuracyScore}
          color="bg-gradient-to-r from-purple-400 to-purple-600"
          icon="🎯"
        />
      </div>

      {/* 总分 */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-600">综合评分</span>
          <span className="text-2xl font-bold text-blue-600">
            {Math.round(score.totalScore)}
          </span>
        </div>
      </div>
    </div>
  );
}

interface ScoreBarProps {
  label: string;
  score: number;
  color: string;
  icon: string;
}

function ScoreBar({ label, score, color, icon }: ScoreBarProps) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm font-medium text-gray-700 flex items-center space-x-1">
          <span>{icon}</span>
          <span>{label}</span>
        </span>
        <span className="text-sm font-bold text-gray-800">{Math.round(score)}</span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.min(score, 100)}%` }}
        />
      </div>
    </div>
  );
}
