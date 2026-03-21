/**
 * 用户设置页面
 *
 * 功能：
 * - 查看和编辑个人资料
 * - 更换头像
 * - 数据管理
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrentUser, useUpdateUser, useGenerateAvatar, useDeleteUser, useLogout } from '@/stores/user-store';
import type { AvatarStyle, ZootopiaFeatures } from '@/types/user';
import { Toast } from '@/components/ui/Toast';
import { AvatarImage } from '@/components/AvatarImage';
import { AvatarPreviewModal } from '@/components/AvatarPreviewModal';

export default function ProfileSettingsPage() {
  const router = useRouter();
  const currentUser = useCurrentUser();
  const updateUser = useUpdateUser();
  const generateAvatar = useGenerateAvatar();
  const deleteUser = useDeleteUser();
  const logout = useLogout();

  const [isEditing, setIsEditing] = useState(false);
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editUsername, setEditUsername] = useState(currentUser?.username || '');
  const [avatarOptions, setAvatarOptions] = useState<string[]>(currentUser?.avatarOptions || [currentUser?.avatar || '']);
  const [selectedAvatarIndex, setSelectedAvatarIndex] = useState(0);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'info' | 'warning' | 'error'>('info');
  const [showToast, setShowToast] = useState(false);

  // 头像预览模态框状态
  const [showAvatarModal, setShowAvatarModal] = useState(false);

  // 监听用户数据变化，更新头像选项
  useEffect(() => {
    if (currentUser?.avatarOptions) {
      setAvatarOptions(currentUser.avatarOptions);
    }
  }, [currentUser?.avatarOptions]);

  // 监听头像生成完成状态，自动刷新显示
  useEffect(() => {
    // 如果头像生成完成（从生成中变为非生成中）
    if (!currentUser?.isAvatarGenerating && currentUser?.avatar === '🎨' && currentUser?._avatarInIndexedDB) {
      console.log('✅ 头像生成完成，刷新显示');
      // 强制重新渲染组件，AvatarImage 会从 IndexedDB 加载新头像
      setAvatarOptions([...avatarOptions]); // 触发状态更新
    }
  }, [currentUser?.isAvatarGenerating, currentUser?.avatar, currentUser?._avatarInIndexedDB]);

  if (!currentUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
        <div className="text-center">
          <div className="mb-6 text-7xl">👤</div>
          <h2 className="text-3xl font-bold text-gray-800">未登录</h2>
          <p className="mt-4 text-gray-600">请先登录</p>
        </div>
      </div>
    );
  }

  /**
   * 保存用户名修改
   */
  const handleSaveUsername = () => {
    if (editUsername.trim().length < 2) {
      alert('用户名至少需要2个字符');
      return;
    }

    updateUser(currentUser.id, { username: editUsername.trim() });
    setIsEditing(false);
  };

  /**
   * 异步生成头像（最多3个选项，不阻塞用户）
   *
   * 新的行为：
   * - 立即返回，用户可以离开页面
   * - 头像在后台生成
   * - 生成完成后自动添加到选项
   * - 使用浏览器通知
   */
  const handleRegenerateAvatar = async () => {
    if (!currentUser.avatarFeatures) {
      setToastMessage('没有保存的特征信息，无法重新生成');
      setToastType('warning');
      setShowToast(true);
      return;
    }

    if (avatarOptions.length >= 3) {
      setToastMessage('已经生成了3个头像选项，请先选择一个或删除不喜欢的');
      setToastType('info');
      setShowToast(true);
      return;
    }

    // 防止重复点击
    if (isGeneratingAvatar) {
      return;
    }

    setIsGeneratingAvatar(true);

    // 显示提示：用户可以离开页面
    setToastMessage('🎨 头像已开始生成！你可以继续使用应用，生成完成后会收到通知。');
    setToastType('success');
    setShowToast(true);

    // 异步生成，不阻塞用户操作
    generateAvatar(
      currentUser.id,
      undefined, // 不使用照片
      currentUser.avatarFeatures,
      currentUser.avatarStyle || 'zootopia-cute',
      currentUser.preferences // 传递兴趣爱好
    )
      .then(async () => {
        console.log('✅ 头像重新生成成功');

        setIsGeneratingAvatar(false);

        // store 的 generateAvatar 已经处理了 IndexedDB 保存和 avatarOptions 更新
        // 只需从 store 读取最新状态刷新 UI
        const { useUserStore } = await import('@/stores/user-store');
        const updatedUser = useUserStore.getState().users.find(u => u.id === currentUser.id);
        if (updatedUser?.avatarOptions) {
          setAvatarOptions(updatedUser.avatarOptions);
          setSelectedAvatarIndex(updatedUser.avatarOptions.length - 1);
        }

        // 显示成功提示
        setToastMessage('✨ 头像生成完成！快去看看吧~');
        setToastType('success');
        setShowToast(true);
      })
      .catch((error) => {
        console.error('❌ 头像生成失败:', error);
        setIsGeneratingAvatar(false);

        // 显示错误提示
        setToastMessage('😢 头像生成失败了，请稍后重试');
        setToastType('error');
        setShowToast(true);
      });
  };

  /**
   * 切换头像选项 — 更新 store 和 IndexedDB 活跃头像
   */
  const handleSelectAvatar = async (index: number) => {
    setSelectedAvatarIndex(index);
    const selectedOption = avatarOptions[index];

    // ✅ 统一逻辑：直接使用头像数据，无论是 SVG 还是 AI 生成的
    if (selectedOption && selectedOption.startsWith('data:')) {
      updateUser(currentUser.id, {
        avatar: selectedOption, // 直接使用头像数据
      });
      // 同时保存到 IndexedDB 作为备份
      const { indexedDBManager } = await import('@/lib/indexed-db');
      await indexedDBManager.saveAvatar(currentUser.id, selectedOption);
    } else {
      updateUser(currentUser.id, {
        avatar: selectedOption,
      });
    }
  };


  /**
   * 删除账号
   */
  const handleDeleteAccount = () => {
    if (!confirm('确定要删除这个账号吗？所有学习数据都会被删除！')) {
      return;
    }

    deleteUser(currentUser.id);
    logout();
    router.push('/onboarding');
  };

  /**
   * 退出登录
   */
  const handleLogout = () => {
    logout();
    router.push('/');
  };

  /**
   * 导出数据
   */
  const handleExportData = async () => {
    try {
      const { exportUserData } = await import('@/lib/user-utils');
      const jsonData = exportUserData(currentUser.id);

      // 创建下载链接
      const blob = new Blob([jsonData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `eng-typing-${currentUser.username}-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // 显示成功提示
      setToastMessage('✅ 数据导出成功！');
      setToastType('success');
      setShowToast(true);
    } catch (error) {
      console.error('导出数据失败:', error);
      setToastMessage('❌ 数据导出失败，请重试');
      setToastType('error');
      setShowToast(true);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4">
      {/* Toast 通知 */}
      <Toast
        message={toastMessage}
        type={toastType}
        isVisible={showToast}
        onClose={() => setShowToast(false)}
        duration={5000}
      />

      {/* 顶部导航 */}
      <div className="max-w-2xl mx-auto mb-6">
        <button
          onClick={() => router.push('/')}
          className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 transition-colors"
        >
          <span>←</span>
          <span>返回首页</span>
        </button>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* 用户信息卡片 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl p-8"
        >
          <h2 className="mb-6 text-3xl font-bold text-gray-800">个人资料</h2>

          {/* 头像 */}
          <div className="mb-8">
            {/* 头像生成中提示 */}
            {currentUser.isAvatarGenerating && (
              <div className="mb-4 bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-300 rounded-xl p-4 flex items-center space-x-3">
                <div className="text-3xl animate-pulse">🎨</div>
                <div>
                  <p className="font-semibold text-gray-800">AI 头像正在生成中...</p>
                  <p className="text-sm text-gray-600">生成完成后会自动更新，请稍候~</p>
                </div>
              </div>
            )}

            <div className="flex items-center space-x-6 mb-4">
              <div className="relative">
                {/* 可点击的头像容器 */}
                <button
                  onClick={() => setShowAvatarModal(true)}
                  className="w-24 h-24 overflow-hidden rounded-full border-4 border-blue-500 shadow-lg hover:border-purple-500 hover:shadow-xl transition-all cursor-pointer group relative"
                  title="点击查看和下载原图"
                >
                  {/* 头像显示：base64 直接渲染，'🎨' 从 IndexedDB 加载 */}
                  {avatarOptions[selectedAvatarIndex]?.startsWith('data:') ? (
                    <img src={avatarOptions[selectedAvatarIndex]} alt={currentUser.username} className="w-full h-full object-cover" />
                  ) : avatarOptions[selectedAvatarIndex] === '🎨' || currentUser._avatarInIndexedDB ? (
                    <AvatarImage
                      key={`${currentUser.id}-${currentUser._avatarInIndexedDB ? 'indexed' : 'default'}`}
                      avatar={avatarOptions[selectedAvatarIndex]}
                      username={currentUser.username}
                      userId={currentUser.id}
                      gender={currentUser.gender}
                    />
                  ) : avatarOptions[selectedAvatarIndex]?.startsWith('<svg') ? (
                    <div dangerouslySetInnerHTML={{ __html: avatarOptions[selectedAvatarIndex] }} className="w-full h-full" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl bg-blue-100">
                      {currentUser.gender === 'male' ? '👦' : '👧'}
                    </div>
                  )}

                  {/* 悬停提示 */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 text-white text-xs font-semibold bg-black/50 px-2 py-1 rounded transition-opacity">
                      查看
                    </span>
                  </div>
                </button>

                {/* 生成中指示器 */}
                {isGeneratingAvatar && (
                  <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center shadow-lg">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                      className="text-xl"
                    >
                      🎨
                    </motion.div>
                  </div>
                )}
              </div>

              <div className="flex-1">
                <h3 className="mb-2 text-2xl font-bold text-gray-800">{currentUser.username}</h3>
                <p className="text-gray-600">
                  {currentUser.age}岁 · {currentUser.gender === 'male' ? '男孩' : currentUser.gender === 'female' ? '女孩' : '其他'}
                </p>
                {currentUser.preferences && currentUser.preferences.length > 0 && (
                  <p className="mt-2 text-sm text-gray-500">
                    喜好：{currentUser.preferences.join('、')}
                  </p>
                )}
                {/* 生成中提示 */}
                {isGeneratingAvatar && (
                  <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 text-sm text-purple-600 font-semibold"
                  >
                    🎨 正在生成新头像...
                  </motion.p>
                )}
              </div>

              <div className="flex flex-col space-y-2">
                <button
                  onClick={handleRegenerateAvatar}
                  disabled={isGeneratingAvatar || avatarOptions.length >= 3 || currentUser.isAvatarGenerating}
                  className="px-4 py-2 text-sm font-semibold text-blue-600 bg-blue-100 rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50"
                >
                  {currentUser.isAvatarGenerating
                    ? 'AI正在生成中...'
                    : isGeneratingAvatar
                    ? '生成中...'
                    : avatarOptions.length >= 3
                    ? '✅ 已有3个选项'
                    : '🎨 再生成一个'}
                </button>
                <div className="text-xs text-gray-500 text-center">
                  {avatarOptions.length}/3 个头像
                </div>
              </div>
            </div>

            {/* 头像选项列表 - 只显示 AI 生成的 base64 头像 */}
            {(() => {
              // 过滤掉 SVG 头像和占位符，只保留 AI 生成的 base64 图片
              const aiAvatarOptions = avatarOptions.filter(a =>
                a && a.startsWith('data:image/')
              );

              // 如果有 AI 头像且数量大于 1，才显示选项列表
              if (aiAvatarOptions.length > 1) {
                // 找到当前选中头像在过滤后数组中的索引
                const currentSelectedAvatar = avatarOptions[selectedAvatarIndex];
                const filteredIndex = aiAvatarOptions.indexOf(currentSelectedAvatar);

                return (
                  <div className="mt-4">
                    <p className="mb-3 text-sm font-semibold text-gray-700">选择你喜欢的头像：</p>
                    <div className="flex space-x-3">
                      {aiAvatarOptions.map((avatar, filteredIndex) => {
                        // 找到这个头像在原始数组中的索引
                        const originalIndex = avatarOptions.indexOf(avatar);
                        return (
                          <div key={originalIndex} className="relative group">
                            <button
                              onClick={() => handleSelectAvatar(originalIndex)}
                              className={`w-16 h-16 overflow-hidden rounded-full border-3 transition-all ${
                                originalIndex === selectedAvatarIndex
                                  ? 'border-green-500 ring-4 ring-green-200'
                                  : 'border-gray-300 hover:border-blue-400'
                              }`}
                            >
                              <img src={avatar} alt={`头像选项 ${filteredIndex + 1}`} className="w-full h-full object-cover" />
                            </button>
                            {originalIndex === selectedAvatarIndex && (
                              <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-white text-xs">
                                ✓
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              return null;
            })()}
          </div>

          {/* 用户名 */}
          <div className="mb-6">
            <label className="mb-2 block text-lg font-semibold text-gray-700">用户名</label>
            {isEditing ? (
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  maxLength={20}
                  className="flex-1 px-4 py-2 text-lg border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                />
                <button
                  onClick={handleSaveUsername}
                  className="px-4 py-2 text-sm font-semibold text-white bg-green-500 rounded-lg hover:bg-green-600"
                >
                  保存
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditUsername(currentUser.username);
                  }}
                  className="px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300"
                >
                  取消
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <span className="text-xl text-gray-800">{currentUser.username}</span>
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-sm font-semibold text-blue-600 hover:text-blue-800"
                >
                  编辑 →
                </button>
              </div>
            )}
          </div>

          {/* 基本信息（只读） */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600">性别</div>
              <div className="text-lg font-semibold text-gray-800">
                {currentUser.gender === 'male' ? '男孩 👦' : currentUser.gender === 'female' ? '女孩 👧' : '其他 🧒'}
              </div>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600">年龄</div>
              <div className="text-lg font-semibold text-gray-800">{currentUser.age}岁</div>
            </div>
          </div>
        </motion.div>

        {/* 数据管理 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-3xl shadow-xl p-8"
        >
          <h2 className="mb-6 text-3xl font-bold text-gray-800">数据管理</h2>

          <div className="space-y-3">
            <button
              onClick={handleExportData}
              className="w-full p-4 text-left bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
            >
              <div className="text-lg font-semibold text-gray-800">📤 导出我的数据</div>
              <div className="text-sm text-gray-600">下载学习进度和个人资料</div>
            </button>

            <button
              onClick={handleLogout}
              className="w-full p-4 text-left bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
            >
              <div className="text-lg font-semibold text-gray-800">🚪 退出登录</div>
              <div className="text-sm text-gray-600">切换到其他账号</div>
            </button>
          </div>
        </motion.div>

        {/* 危险区域 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-3xl shadow-xl p-8 border-2 border-red-200"
        >
          <h2 className="mb-6 text-3xl font-bold text-red-600">危险操作</h2>

          {showDeleteConfirm ? (
            <div className="space-y-3">
              <p className="text-gray-700">确定要删除账号吗？此操作无法撤销！</p>
              <div className="flex space-x-3">
                <button
                  onClick={handleDeleteAccount}
                  className="flex-1 py-3 text-lg font-bold text-white bg-red-500 rounded-xl hover:bg-red-600"
                >
                  确定删除
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 text-lg font-semibold text-gray-700 bg-gray-200 rounded-xl hover:bg-gray-300"
                >
                  取消
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full p-4 text-left bg-red-50 rounded-xl hover:bg-red-100 transition-colors"
            >
              <div className="text-lg font-semibold text-red-600">🗑️ 删除账号</div>
              <div className="text-sm text-gray-600">删除所有数据和账号</div>
            </button>
          )}
        </motion.div>

        {/* 版本信息 */}
        <div className="text-center text-sm text-gray-500">
          版本 v0.2.0 · 英语单词打字练习
        </div>
      </div>

      {/* 头像预览模态框 */}
      <AvatarPreviewModal
        userId={currentUser?.id}
        isOpen={showAvatarModal}
        onClose={() => setShowAvatarModal(false)}
        username={currentUser?.username}
      />
    </div>
  );
}
