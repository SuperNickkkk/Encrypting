'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlgorithmShowcase } from '@/components/AlgorithmShowcase';
import { useCurrentUser, useIsFirstTime, useAllUsers, useHasHydrated, useSetCurrentUser } from '@/stores/user-store';
import { checkUserLicense, getLocalLicenseStatus } from '@/lib/license-check';
import { AvatarImage } from '@/components/AvatarImage';
import { HomePracticeCalendar } from '@/components/calendar/HomePracticeCalendar';

const menuOptions = [
  {
    icon: '🎯',
    label: '开始学习',
    description: '智能复习单词',
    color: 'from-blue-400 to-blue-600',
    href: '/practice',
  },
  {
    icon: '📊',
    label: '我的进度',
    description: '查看学习成果',
    color: 'from-green-400 to-green-600',
    href: '/progress',
  },
  {
    icon: '🎵',
    label: '练习模式',
    description: '按分类学习',
    color: 'from-yellow-400 to-yellow-600',
    href: '/categories',
  },
  {
    icon: '⚙️',
    label: '设置',
    description: '个人资料',
    color: 'from-purple-400 to-purple-600',
    href: '/settings/profile',
  },
];

export default function Home() {
  const router = useRouter();
  const currentUser = useCurrentUser();
  const isFirstTime = useIsFirstTime();
  const hasHydrated = useHasHydrated();
  const allUsers = useAllUsers();
  const setCurrentUser = useSetCurrentUser();
  const [hasLicense, setHasLicense] = useState<boolean | null>(null);
  const [checkingLicense, setCheckingLicense] = useState(true);
  const [showAvatarNotification, setShowAvatarNotification] = useState(false);

  // 检查是否需要引导流程
  useEffect(() => {
    if (hasHydrated && isFirstTime) {
      console.log('First time, redirecting to onboarding');
      router.push('/onboarding');
    }
  }, [hasHydrated, isFirstTime, router]);

  // 检查后台头像生成完成通知
  useEffect(() => {
    const checkNotification = () => {
      const flag = localStorage.getItem('avatar-ready-notification');
      if (flag === 'true') {
        setShowAvatarNotification(true);
      }
    };
    checkNotification();
    // 定期检查（后台生成可能在页面加载后完成）
    const interval = setInterval(checkNotification, 3000);
    return () => clearInterval(interval);
  }, []);

  // 检查激活状态
  useEffect(() => {
    async function checkLicense() {
      if (!currentUser) {
        setCheckingLicense(false);
        return;
      }

      // 先检查本地缓存
      const localStatus = getLocalLicenseStatus(currentUser.id);
      if (localStatus) {
        setHasLicense(true);
        setCheckingLicense(false);
        return;
      }

      // 从服务器检查
      try {
        const result = await checkUserLicense(currentUser.id);
        setHasLicense(result.hasLicense);

        // 如果服务器确认已激活，更新本地缓存
        if (result.hasLicense) {
          const { setLocalLicenseStatus } = await import('@/lib/license-check');
          setLocalLicenseStatus(currentUser.id, true);
        }
      } catch (error) {
        console.error('检查激活状态失败:', error);
        setHasLicense(false);
      } finally {
        setCheckingLicense(false);
      }
    }

    checkLicense();
  }, [currentUser]);

  // 如果没有当前用户但有其他用户，显示账号选择
  const showAccountSwitcher = !currentUser && allUsers.length > 0;

  if (isFirstTime) {
    // 显示加载状态或重定向
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
        <div className="text-center">
          <div className="mb-6 text-7xl animate-bounce">📚</div>
          <h2 className="text-3xl font-bold text-gray-800">Loading...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4 overflow-x-hidden">
      {/* 用户信息区域 */}
      <div className="w-full max-w-4xl mt-8 mb-4 px-4">
        {showAccountSwitcher ? (
          // 账号选择器
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <h3 className="mb-4 text-xl font-bold text-gray-700">Select Your Account</h3>
            <div className="grid grid-cols-4 gap-3">
              {allUsers.map((user) => (
                <button
                  key={user.id}
                  onClick={() => { setCurrentUser(user.id); router.push('/'); }}
                  className="flex flex-col items-center p-3 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl hover:from-blue-100 hover:to-purple-100 transition-all"
                >
                  <div className="w-12 h-12 mb-2">
                    <AvatarImage
                      avatar={user.avatar}
                      username={user.username}
                      userId={user.id}
                      gender={user.gender}
                      containerClassName="overflow-hidden rounded-full bg-white shadow-md"
                    />
                  </div>
                  <div className="text-sm font-semibold text-gray-800 truncate w-full text-center">
                    {user.username}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : currentUser ? (
          // 用户信息卡片
          <div className="flex items-center justify-between bg-white rounded-2xl shadow-xl p-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 border-4 border-blue-500 shadow-lg">
                <AvatarImage
                  avatar={currentUser.avatar}
                  username={currentUser.username}
                  userId={currentUser.id}
                  gender={currentUser.gender}
                />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">
                  Hi, {currentUser.username}!
                </h2>
                <p className="text-gray-600">
                  {currentUser.age} years old
                </p>
              </div>
            </div>
            <Link
              href="/settings/profile"
              className="px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Settings →
            </Link>
          </div>
        ) : null}
      </div>

      {/* 后台头像生成完成通知 */}
      {showAvatarNotification && currentUser && (
        <div className="w-full max-w-4xl mb-4 px-4">
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-2xl p-4 shadow-lg flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-3xl">🎨</span>
              <div>
                <p className="font-semibold text-gray-800">AI头像已生成完成！</p>
                <p className="text-sm text-gray-600">点击查看你的专属头像</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => {
                  localStorage.removeItem('avatar-ready-notification');
                  setShowAvatarNotification(false);
                  router.push('/settings/profile');
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-green-500 rounded-lg hover:bg-green-600 transition-colors"
              >
                查看头像 →
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('avatar-ready-notification');
                  setShowAvatarNotification(false);
                }}
                className="p-2 text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 主内容区域 */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-4xl">
        {/* 激活状态检查 */}
        {currentUser && checkingLicense && (
          <div className="mb-8 text-center">
            <div className="mb-4 text-5xl animate-pulse">🔍</div>
            <p className="text-gray-600">检查激活状态...</p>
          </div>
        )}

        {/* 未激活提示 */}
        {currentUser && !checkingLicense && hasLicense === false && (
          <div className="w-full max-w-2xl mb-8 px-4">
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-2xl p-6 shadow-lg">
              <div className="flex items-start space-x-4">
                <div className="text-4xl">🔒</div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-800 mb-2">
                    需要激活才能使用
                  </h3>
                  <p className="text-gray-700 mb-4">
                    输入激活码即可永久使用所有功能
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Link
                      href="/activate"
                      className="inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold rounded-lg hover:from-blue-600 hover:to-purple-600 transition-all"
                    >
                      立即激活 →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 标题区域 */}
        <div className="mb-8 text-center px-4">
          <div className="mb-4 text-6xl animate-bounce">✨</div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent sm:text-5xl md:text-6xl mb-3">
            剑桥单词辅助记忆系统
          </h1>
          <p className="mt-3 text-xl font-semibold text-gray-700 sm:text-2xl mb-4">
            边打字边记单词，越玩越聪明！
          </p>

          {/* 核心特点 */}
          <div className="max-w-2xl mx-auto mb-6">
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm sm:text-base">
              <span className="inline-flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-full font-semibold border border-blue-200">
                🧠 智能记忆
              </span>
              <span className="inline-flex items-center px-4 py-2 bg-green-50 text-green-700 rounded-full font-semibold border border-green-200">
                🎯 科学复习
              </span>
              <span className="inline-flex items-center px-4 py-2 bg-purple-50 text-purple-700 rounded-full font-semibold border border-purple-200">
                📊 看见进步
              </span>
            </div>
          </div>

          {/* 简短说明 */}
          <div className="max-w-3xl mx-auto">
            <p className="text-base sm:text-lg text-gray-600 leading-relaxed">
              用AI判断你记住了多少，自动安排复习时间。
              <span className="hidden sm:inline">
                <br />让学习更高效，记忆更持久！
              </span>
            </p>
          </div>
        </div>

        {/* 主菜单 - 2x2 网格 */}
        <div className="grid w-full max-w-4xl grid-cols-1 gap-4 px-4 sm:grid-cols-2">
          {menuOptions.map((option) => {
            const isLocked = currentUser && !checkingLicense && hasLicense === false;

            const sharedClassName = `group relative transform overflow-hidden rounded-2xl bg-white p-6 shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl ${
              isLocked ? 'opacity-60' : ''
            }`;

            const content = (
              <>
                {/* 锁定图标 */}
                {isLocked && (
                  <div className="absolute top-3 right-3 text-2xl">🔒</div>
                )}

                {/* 渐变背景 */}
                <div className={`absolute inset-0 bg-gradient-to-br ${option.color} opacity-0 transition-opacity duration-300 group-hover:opacity-10`} />

                {/* 内容 */}
                <div className="relative flex flex-col items-center text-center">
                {/* 图标 */}
                <div className="mb-3 text-6xl transition-transform duration-300 group-hover:scale-110">
                  {option.icon}
                </div>

                {/* 标签 */}
                <h2 className="mb-2 text-3xl font-bold text-gray-800 sm:text-4xl">
                  {option.label}
                </h2>

                {/* 描述 */}
                <p className="text-lg text-gray-600 sm:text-xl">
                  {option.description}
                </p>

                {/* 箭头指示器 */}
                <div className="mt-3 text-2xl text-gray-400 transition-transform duration-300 group-hover:translate-x-2">
                  →
                </div>
              </div>
              </>
            );

            if (isLocked) {
              return (
                <div
                  key={option.href}
                  onClick={() => alert('请先激活才能使用此功能')}
                  style={{ cursor: 'pointer' }}
                  className={sharedClassName}
                >
                  {content}
                </div>
              );
            }

            return (
              <Link
                key={option.href}
                href={option.href}
                className={sharedClassName}
              >
                {content}
              </Link>
            );
          })}
        </div>

        {/* 智能记忆算法展示 */}
        <div className="w-full max-w-5xl mt-8 mb-12 px-4">
          <AlgorithmShowcase />
        </div>

        {/* 练习日历 - 激励每日打卡 */}
        <div className="w-full max-w-3xl mb-12 px-4">
          <div className="rounded-2xl bg-white p-6 shadow-xl border-2 border-purple-200">
            <div className="text-center mb-4">
              <h3 className="text-2xl font-bold text-gray-800 mb-1">📅 最近7天</h3>
              <p className="text-sm text-gray-600">每天练习，养成好习惯！</p>
            </div>
            <HomePracticeCalendar />
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 2s infinite;
        }
      `}</style>
    </div>
  );
}
