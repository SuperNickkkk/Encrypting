'use client';

import { motion } from 'framer-motion';

export function WhyChooseUs() {
  return (
    <div className="w-full max-w-5xl mt-8 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl"
      >
        {/* 标题 */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="text-5xl sm:text-6xl mb-3">🌟</div>
          <h2 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-orange-600 to-pink-600 bg-clip-text text-transparent mb-2">
            为什么选择我们？
          </h2>
          <p className="text-gray-700 text-base sm:text-lg font-medium">
            和其他学习工具不一样的地方
          </p>
        </div>

        {/* 优势列表 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {advantages.map((advantage, index) => (
            <motion.div
              key={advantage.title}
              initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + index * 0.1 }}
              className={`p-5 rounded-2xl ${advantage.bgColor} border-2 ${advantage.borderColor} hover:scale-105 transition-transform`}
            >
              <div className="flex items-start space-x-4">
                <div className="text-4xl flex-shrink-0">{advantage.icon}</div>
                <div>
                  <h3 className={`font-bold text-lg mb-2 ${advantage.textColor}`}>
                    {advantage.title}
                  </h3>
                  <p className="text-gray-700 text-sm leading-relaxed">
                    {advantage.description}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* 对比说明 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-6 sm:mt-8 p-5 bg-gradient-to-r from-green-50 to-blue-50 rounded-2xl border-2 border-green-200"
        >
          <div className="flex items-start space-x-3">
            <div className="text-3xl">💡</div>
            <div>
              <h3 className="font-bold text-gray-800 mb-2 text-base sm:text-lg">
                传统方法 vs 我们的方法
              </h3>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-center space-x-2">
                  <span className="text-red-500">❌</span>
                  <span>传统：死记硬背，容易忘记</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-green-500">✅</span>
                  <span className="font-semibold">我们：智能复习，记得更牢（记忆保持率提升50%）</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-red-500">❌</span>
                  <span>传统：不知道哪些单词需要复习</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-green-500">✅</span>
                  <span className="font-semibold">我们：AI自动判断，精准复习（准确率85%）</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-red-500">❌</span>
                  <span>传统：枯燥无聊，不想学</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-green-500">✅</span>
                  <span className="font-semibold">我们：打字游戏化，越玩越想学</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

const advantages = [
  {
    icon: '🎯',
    title: '超级准确',
    description: '我们的AI能准确判断你记住了多少，不会让你做太简单或太难的题目。准确率高达85%！',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-300',
    textColor: 'text-blue-700',
  },
  {
    icon: '⚡',
    title: '学得更快',
    description: '比传统背单词方法快40%！因为我们只让你复习快忘记的单词，不浪费时间。',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-300',
    textColor: 'text-green-700',
  },
  {
    icon: '🧠',
    title: '记得更牢',
    description: '使用科学的间隔重复方法，记忆保持时间提升50%。学过的单词不容易忘记！',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-300',
    textColor: 'text-purple-700',
  },
  {
    icon: '📊',
    title: '进步看得见',
    description: '每天都能看到自己的进步！有详细的学习报告，知道自己掌握了多少单词。',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-300',
    textColor: 'text-orange-700',
  },
  {
    icon: '🎮',
    title: '像玩游戏',
    description: '打字练习就像玩游戏一样有趣！不会觉得枯燥，每天都想来练习。',
    bgColor: 'bg-pink-50',
    borderColor: 'border-pink-300',
    textColor: 'text-pink-700',
  },
  {
    icon: '👶',
    title: '专为你设计',
    description: '界面简单清楚，操作容易，6-12岁的小朋友都能轻松使用，不需要大人帮忙。',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-300',
    textColor: 'text-yellow-700',
  },
];
