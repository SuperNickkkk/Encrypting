'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { indexedDBManager } from '@/lib/indexed-db';

interface AvatarPreviewModalProps {
  userId: string | undefined;
  isOpen: boolean;
  onClose: () => void;
  username?: string;
}

export function AvatarPreviewModal({
  userId,
  isOpen,
  onClose,
  username,
}: AvatarPreviewModalProps) {
  const [originalAvatar, setOriginalAvatar] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 当模态框打开时加载原始头像
  useEffect(() => {
    if (isOpen && userId) {
      setIsLoading(true);
      setError(null);

      indexedDBManager
        .getOriginalAvatar(userId)
        .then((avatar) => {
          if (avatar) {
            setOriginalAvatar(avatar);
            console.log('✅ 原始头像加载成功');
          } else {
            setError('未找到头像');
          }
        })
        .catch((err) => {
          console.error('❌ 加载原始头像失败:', err);
          setError('加载失败，请稍后重试');
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [isOpen, userId]);

  // 下载头像
  const handleDownload = () => {
    if (!originalAvatar) return;

    try {
      // 创建下载链接
      const link = document.createElement('a');
      link.href = originalAvatar;

      // 生成文件名
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `eng-typing-avatar-${username || 'user'}-${timestamp}.png`;

      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      console.log('✅ 头像下载成功:', filename);
    } catch (err) {
      console.error('❌ 下载失败:', err);
      alert('下载失败，请稍后重试');
    }
  };

  // 获取图片信息
  const getImageInfo = () => {
    if (!originalAvatar) return null;

    const size = (originalAvatar.length / 1024).toFixed(1);
    const isSVG = originalAvatar.startsWith('<svg') || originalAvatar.startsWith('data:image/svg');
    const type = isSVG ? 'SVG' : 'PNG';

    return { size, type };
  };

  const imageInfo = getImageInfo();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* 背景遮罩 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* 模态框内容 */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ duration: 0.2, type: 'spring', damping: 25 }}
              className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 头部 - 固定不滚动 */}
              <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white flex-shrink-0">
                <h2 className="text-xl sm:text-2xl font-bold">📸 头像预览</h2>
                <button
                  onClick={onClose}
                  className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 transition-colors flex items-center justify-center text-2xl"
                  aria-label="关闭"
                >
                  ✕
                </button>
              </div>

              {/* 内容区域 - 可滚动 */}
              <div className="px-6 py-4 overflow-y-auto flex-1 min-h-0">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-20">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="text-6xl mb-4"
                    >
                      🎨
                    </motion.div>
                    <p className="text-gray-600 text-lg">加载中...</p>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center py-20">
                    <div className="text-6xl mb-4">❌</div>
                    <p className="text-gray-600 text-lg">{error}</p>
                  </div>
                ) : originalAvatar ? (
                  <div className="flex flex-col items-center">
                    {/* 头像显示 - 响应式高度 */}
                    <div className="relative bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-4 mb-4">
                      {originalAvatar.startsWith('<svg') ? (
                        <div
                          dangerouslySetInnerHTML={{ __html: originalAvatar }}
                          className="w-48 h-48 sm:w-64 sm:h-64"
                        />
                      ) : (
                        <img
                          src={originalAvatar}
                          alt={`${username}'s avatar`}
                          className="rounded-xl max-w-full"
                          style={{
                            maxHeight: '40vh',
                            width: 'auto',
                            height: 'auto',
                            objectFit: 'contain'
                          }}
                        />
                      )}
                    </div>

                    {/* 图片信息 */}
                    {imageInfo && (
                      <div className="mb-4 text-center">
                        <p className="text-sm text-gray-500">
                          格式: {imageInfo.type} · 大小: {imageInfo.size} KB
                        </p>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              {/* 底部按钮区域 - 固定在底部 */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex-shrink-0">
                {!isLoading && !error && originalAvatar && (
                  <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
                    <button
                      onClick={handleDownload}
                      className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-purple-600 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                      <span className="text-xl">⬇️</span>
                      <span>下载原图</span>
                    </button>
                    <button
                      onClick={onClose}
                      className="flex-1 px-6 py-3 bg-white text-gray-700 rounded-xl font-semibold hover:bg-gray-100 transition-all border border-gray-300"
                    >
                      关闭
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
