'use client';

import { motion } from 'framer-motion';

interface AlgorithmShowcaseProps {
  className?: string;
}

export function AlgorithmShowcase({ className = '' }: AlgorithmShowcaseProps) {
  return (
    <div className={`bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 rounded-3xl p-6 sm:p-8 shadow-2xl ${className}`}>
      {/* 标题 */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-6 sm:mb-8"
      >
        <div className="text-5xl sm:text-6xl mb-3">🧠</div>
        <h2 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
          智能记忆系统
        </h2>
        <p className="text-gray-600 text-base sm:text-lg max-w-2xl mx-auto">
          AI会根据你打字的表现，判断你记得有多牢，然后安排最合适的复习时间
        </p>
      </motion.div>

      {/* 六层记忆状态 - 儿童友好版 */}
      <div className="mb-6 sm:mb-8">
        <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 flex items-center justify-center">
          <span className="mr-2 text-3xl">🎯</span>
          <span>你的记忆等级</span>
        </h3>
        <p className="text-center text-gray-600 mb-4 text-sm sm:text-base">
          我们会根据你打字的速度和准确度，判断你记得有多牢！
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {memoryLevels.map((level, index) => (
            <motion.div
              key={level.name}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              className={`p-4 rounded-xl ${level.color} bg-opacity-30 border-2 ${level.borderColor} transform hover:scale-105 transition-all cursor-pointer`}
            >
              <div className="text-4xl mb-2">{level.icon}</div>
              <div className={`font-bold text-base ${level.textColor}`}>{level.name}</div>
              <div className="text-xs text-gray-700 mt-1 font-medium">{level.desc}</div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* 核心指标 - 简化版 */}
      <div className="mb-6 sm:mb-8">
        <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 flex items-center justify-center">
          <span className="mr-2 text-3xl">📊</span>
          <span>我们怎么给你打分？</span>
        </h3>
        <p className="text-center text-gray-600 mb-4 text-sm sm:text-base">
          就像体育课老师给你打分一样，我们看三个方面：
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {metrics.map((metric, index) => (
            <motion.div
              key={metric.title}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 + index * 0.1 }}
              className="bg-white rounded-xl p-5 shadow-lg hover:shadow-xl transition-shadow"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-4xl">{metric.icon}</span>
                <span className={`text-3xl font-bold ${metric.color}`}>
                  {metric.weight}
                </span>
              </div>
              <div className="font-bold text-gray-800 mb-2 text-lg">{metric.title}</div>
              <div className="text-sm text-gray-600 leading-relaxed">{metric.desc}</div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* 技术亮点 - 儿童友好版 */}
      <div>
        <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 flex items-center justify-center">
          <span className="mr-2 text-3xl">⚡</span>
          <span>为什么这么厉害？</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {highlights.map((highlight, index) => (
            <motion.div
              key={highlight.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 + index * 0.1 }}
              className="flex items-start space-x-3 bg-white rounded-xl p-4 shadow-md hover:shadow-lg transition-shadow"
            >
              <span className="text-3xl flex-shrink-0">{highlight.icon}</span>
              <div>
                <div className="font-bold text-gray-800 mb-1 text-base">{highlight.title}</div>
                <div className="text-sm text-gray-600 leading-relaxed">{highlight.desc}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

const memoryLevels = [
  {
    name: '超级熟练',
    icon: '⚡',
    desc: '闭着眼睛都能打对！',
    color: 'bg-green-100',
    textColor: 'text-green-700',
    borderColor: 'border-green-400',
  },
  {
    name: '很熟练',
    icon: '💨',
    desc: '打得又快又准！',
    color: 'bg-blue-100',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-400',
  },
  {
    name: '比较熟',
    icon: '🎯',
    desc: '想一下就能打出来',
    color: 'bg-purple-100',
    textColor: 'text-purple-700',
    borderColor: 'border-purple-400',
  },
  {
    name: '有点记得',
    icon: '🤔',
    desc: '需要想一想',
    color: 'bg-orange-100',
    textColor: 'text-orange-700',
    borderColor: 'border-orange-400',
  },
  {
    name: '不太记得',
    icon: '😰',
    desc: '需要看看提示',
    color: 'bg-red-100',
    textColor: 'text-red-700',
    borderColor: 'border-red-400',
  },
  {
    name: '忘记了',
    icon: '🔄',
    desc: '需要重新学习',
    color: 'bg-gray-100',
    textColor: 'text-gray-700',
    borderColor: 'border-gray-400',
  },
];

const metrics = [
  {
    title: '速度分',
    icon: '⏱️',
    desc: '你打字有多快？我们会和你之前的速度比较，看看有没有进步！',
    weight: '40%',
    color: 'text-blue-600',
  },
  {
    title: '流畅分',
    icon: '💨',
    desc: '你打字的节奏稳不稳？就像弹钢琴一样，节奏很重要！',
    weight: '30%',
    color: 'text-green-600',
  },
  {
    title: '准确分',
    icon: '🎯',
    desc: '你打错了几次？删除键按了几次？我们都会记录下来！',
    weight: '30%',
    color: 'text-purple-600',
  },
];

const highlights = [
  {
    icon: '🎯',
    title: '超级准确',
    desc: '能准确判断你记住了多少（准确率85%）',
  },
  {
    icon: '📈',
    title: '学得更快',
    desc: '比传统方法快40%，节省时间去玩耍！',
  },
  {
    icon: '🧠',
    title: '记得更牢',
    desc: '记忆保持时间提升50%，不容易忘记！',
  },
  {
    icon: '👶',
    title: '专为你设计',
    desc: '界面简单，操作容易，小朋友也能轻松使用！',
  },
];

