'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AIAnalysisResult } from '@/lib/ai-analysis';

interface PracticeAnalysisDisplayProps {
  analysis: AIAnalysisResult;
  onClose: () => void;
}

export function PracticeAnalysisDisplay({
  analysis,
  onClose,
}: PracticeAnalysisDisplayProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
      >
        {/* 标题 */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-gray-800 flex items-center space-x-2">
            <span>🎯</span>
            <span>练习分析报告</span>
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-3xl"
          >
            ×
          </button>
        </div>

        {/* 总体评价 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6 p-5 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl border-2 border-blue-200"
        >
          <div className="text-2xl mb-2">📝</div>
          <p className="text-lg text-gray-800 leading-relaxed">
            {analysis.overallFeedback}
          </p>
        </motion.div>

        {/* 亮点 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-3 flex items-center">
            <span className="mr-2">✨</span>
            <span>亮点</span>
          </h3>
          <div className="space-y-2">
            {analysis.highlights.map((highlight, index) => (
              <div
                key={index}
                className="flex items-start space-x-3 p-3 bg-green-50 rounded-xl border border-green-200"
              >
                <span className="text-green-600 text-xl">✓</span>
                <span className="text-gray-800">{highlight}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* 需要改进 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-3 flex items-center">
            <span className="mr-2">💪</span>
            <span>可以更好</span>
          </h3>
          <div className="space-y-2">
            {analysis.improvements.map((improvement, index) => (
              <div
                key={index}
                className="flex items-start space-x-3 p-3 bg-orange-50 rounded-xl border border-orange-200"
              >
                <span className="text-orange-600 text-xl">→</span>
                <span className="text-gray-800">{improvement}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* 学习建议 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-6"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-3 flex items-center">
            <span className="mr-2">💡</span>
            <span>学习建议</span>
          </h3>
          <div className="space-y-2">
            {analysis.suggestions.map((suggestion, index) => (
              <div
                key={index}
                className="flex items-start space-x-3 p-3 bg-blue-50 rounded-xl border border-blue-200"
              >
                <span className="text-blue-600 text-xl">{index + 1}</span>
                <span className="text-gray-800">{suggestion}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* 鼓励话语 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="p-5 bg-gradient-to-r from-purple-100 to-pink-100 rounded-2xl text-center"
        >
          <div className="text-4xl mb-2">⭐</div>
          <p className="text-xl font-bold text-purple-800">
            {analysis.encouragement}
          </p>
        </motion.div>

        {/* 关闭按钮 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-6"
        >
          <button
            onClick={onClose}
            className="w-full py-3 px-6 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold text-lg rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg"
          >
            继续学习 →
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}

interface LoadingAnalysisProps {
  onClose: () => void;
}

export function LoadingAnalysis({ onClose }: LoadingAnalysisProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl text-center">
        <div className="mb-6">
          <div className="text-6xl animate-bounce">🤖</div>
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">
          AI正在分析...
        </h2>
        <p className="text-gray-600 mb-6">
          正在生成个性化学习建议
        </p>
        <div className="flex justify-center space-x-2">
          <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
          <div className="w-3 h-3 bg-purple-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
          <div className="w-3 h-3 bg-pink-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
        </div>
      </div>
    </div>
  );
}
