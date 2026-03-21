/**
 * Toast 通知组件 - 儿童友好版
 *
 * 功能：
 * - 显示临时通知消息
 * - 自动消失
 * - 支持不同类型（成功、信息、警告）
 */

'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';

export type ToastType = 'success' | 'info' | 'warning' | 'error';

interface ToastProps {
  message: string;
  type?: ToastType;
  isVisible: boolean;
  onClose: () => void;
  duration?: number; // 显示时长（毫秒），默认5000
}

const TOAST_STYLES = {
  success: {
    bg: 'bg-green-500',
    emoji: '✅',
  },
  info: {
    bg: 'bg-blue-500',
    emoji: '💡',
  },
  warning: {
    bg: 'bg-orange-500',
    emoji: '⚠️',
  },
  error: {
    bg: 'bg-red-500',
    emoji: '❌',
  },
};

export function Toast({ message, type = 'info', isVisible, onClose, duration = 5000 }: ToastProps) {
  useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);

  const style = TOAST_STYLES[type];

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -50, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.8 }}
          className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50"
        >
          <div className={`${style.bg} text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center space-x-3 max-w-md`}>
            <span className="text-2xl">{style.emoji}</span>
            <p className="text-lg font-semibold">{message}</p>
            <button
              onClick={onClose}
              className="ml-4 text-white/80 hover:text-white text-xl font-bold"
            >
              ×
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
