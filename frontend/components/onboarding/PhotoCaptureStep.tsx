/**
 * 拍照步骤
 *
 * 功能：
 * - 调用摄像头
 * - 实时预览
 * - 拍照和重拍
 * - 跳过（使用默认头像）
 */

'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';

interface PhotoCaptureStepProps {
  photoData?: string;
  onCapture: (dataUrl: string) => void;
  onSkip: () => void;
  onNext: () => void;
  onPrevious: () => void;
}

export function PhotoCaptureStep({
  photoData,
  onCapture,
  onSkip,
  onNext,
  onPrevious,
}: PhotoCaptureStepProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  /**
   * 启动摄像头
   */
  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('你的浏览器不支持摄像头功能');
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user', // 前置摄像头
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      setStream(mediaStream);
      setHasPermission(true);
      setError('');

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('摄像头访问失败:', err);
      setHasPermission(false);
      setError(
        '无法访问摄像头。请检查权限设置，或者点击"跳过"使用默认头像。'
      );
    }
  };

  /**
   * 停止摄像头
   */
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  /**
   * 拍照
   */
  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) {
      return;
    }

    // 设置canvas尺寸与视频一致
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    // 绘制视频帧到canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // 转为Base64
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    onCapture(dataUrl);

    // 停止摄像头
    stopCamera();
  };

  /**
   * 重拍
   */
  const retakePhoto = () => {
    onCapture(''); // 清空照片
    startCamera(); // 重新启动摄像头
  };

  // 组件卸载时停止摄像头
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stream]);

  // 首次加载时启动摄像头
  useEffect(() => {
    startCamera();
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-2xl w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-2xl p-8"
        >
          {/* 标题 */}
          <h2 className="mb-4 text-3xl font-bold text-center text-gray-800">
            拍一张照片 📸
          </h2>
          <p className="mb-6 text-center text-gray-600">
            我们会根据你的照片生成卡通头像（你的照片不会被保存）
          </p>

          {/* 摄像头或照片预览 */}
          <div className="mb-6 overflow-hidden rounded-2xl bg-gray-900">
            {!photoData ? (
              // 摄像头预览
              <div className="relative aspect-video">
                {hasPermission === true ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : hasPermission === false ? (
                  // 权限被拒绝
                  <div className="flex items-center justify-center w-full h-full">
                    <div className="text-center text-white p-6">
                      <div className="mb-4 text-6xl">📷</div>
                      <p className="text-lg">{error}</p>
                    </div>
                  </div>
                ) : (
                  // 加载中
                  <div className="flex items-center justify-center w-full h-full">
                    <div className="text-center text-white">
                      <div className="mb-4 text-4xl animate-bounce">📷</div>
                      <p>正在启动摄像头...</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // 照片预览
              <div className="relative aspect-video">
                <img
                  src={photoData}
                  alt="Captured"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* 隐藏的canvas（用于拍照） */}
          <canvas ref={canvasRef} className="hidden" />

          {/* 操作按钮 */}
          {!photoData ? (
            // 拍照模式
            <div className="flex flex-col space-y-3">
              {hasPermission === true && (
                <button
                  onClick={capturePhoto}
                  className="w-full py-4 text-xl font-bold text-white bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all"
                >
                  📸 拍照
                </button>
              )}

              {hasPermission === false && (
                <button
                  onClick={startCamera}
                  className="w-full py-4 text-xl font-bold text-white bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all"
                >
                  🔄 重新尝试
                </button>
              )}

              <button
                onClick={onSkip}
                className="w-full py-3 text-lg font-semibold text-gray-700 bg-gray-200 rounded-xl hover:bg-gray-300 transition-colors"
              >
                跳过，使用默认头像 →
              </button>
            </div>
          ) : (
            // 预览模式
            <div className="flex flex-col space-y-3">
              <button
                onClick={onNext}
                className="w-full py-4 text-xl font-bold text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl hover:from-green-600 hover:to-emerald-700 transition-all"
              >
                ✅ 看起来不错！
              </button>

              <button
                onClick={retakePhoto}
                className="w-full py-3 text-lg font-semibold text-gray-700 bg-gray-200 rounded-xl hover:bg-gray-300 transition-colors"
              >
                🔄 重拍
              </button>
            </div>
          )}

          {/* 返回按钮 */}
          <button
            onClick={onPrevious}
            className="w-full mt-3 py-2 text-sm text-gray-500 hover:text-gray-700"
          >
            ← 上一步
          </button>

          {/* 隐私说明 */}
          <p className="mt-4 text-xs text-center text-gray-400">
            🔒 你的照片仅用于生成头像，不会被保存或上传
          </p>
        </motion.div>
      </div>
    </div>
  );
}
