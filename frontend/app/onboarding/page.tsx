/**
 * 用户引导页面
 *
 * 功能：
 * - 首次使用引导
 * - 创建新账号
 * - 选择特征和风格
 * - 生成AI头像
 */

'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserStore } from '@/stores/user-store';
import { useCurrentUser, useIsFirstTime, useCreateUser } from '@/stores/user-store';
import { useOnboardingAvatars } from '@/hooks/useOnboardingAvatars';
import type { OnboardingStep, UserProfile, Gender, AvatarStyle, ZootopiaFeatures } from '@/types/user';

// 开发模式：加载调试工具
if (process.env.NODE_ENV === 'development') {
  import('@/lib/test-indexeddb');
  import('@/lib/fix-database');
}

// 导入调试面板
import { IndexedDBDebugPanel } from '@/components/debug/IndexedDBDebugPanel';

// 导入步骤组件
import { WelcomeStep } from '@/components/onboarding/WelcomeStep';
import { ProfileFormStep } from '@/components/onboarding/ProfileFormStep';
// import { PhotoCaptureStep } from '@/components/onboarding/PhotoCaptureStep'; // 已移除：保护儿童隐私
import { FeaturesSelectionStep } from '@/components/onboarding/FeaturesSelectionStep';
import { StyleSelectionStep } from '@/components/onboarding/StyleSelectionStep';
import { AvatarGeneratingStep } from '@/components/onboarding/AvatarGeneratingStep';
import { AvatarPreviewStep } from '@/components/onboarding/AvatarPreviewStep';
import { OnboardingCompleteStep } from '@/components/onboarding/OnboardingCompleteStep';

export default function OnboardingPage() {
  const router = useRouter();
  const currentUser = useCurrentUser();
  const isFirstTime = useIsFirstTime();
  const createUser = useCreateUser();

  // 引导状态
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('welcome');

  // 临时数据
  const [profileData, setProfileData] = useState<Partial<UserProfile>>({
    username: '',
    gender: 'male',
    age: 6,
    preferences: [],
  });

  const [features, setFeatures] = useState<ZootopiaFeatures>({
    gender: 'male',
    age: 6,
  });
  const [selectedStyle, setSelectedStyle] = useState<AvatarStyle>('zootopia-cute');

  // 使用 IndexedDB Hook 管理临时头像
  const {
    avatars: allGeneratedAvatars,
    avatarCount,
    isLoading: isAvatarsLoading,
    saveAvatar,
    clearAvatars,
  } = useOnboardingAvatars();

  // 🧹 新用户开始 onboarding 时，清理所有旧的临时头像（只执行一次）
  const hasCleared = useRef(false);
  useEffect(() => {
    if (currentStep === 'welcome' && !currentUser && !hasCleared.current) {
      hasCleared.current = true;
      console.log('🧹 新用户开始 onboarding，清理旧的临时头像...');
      clearAvatars().then(() => {
        console.log('✅ 旧临时头像已清理');
      }).catch(err => {
        console.error('❌ 清理旧临时头像失败:', err);
      });
    }
  }, [currentStep, currentUser, clearAvatars]);

  // 🔧 确保 Supabase Storage 配置（页面加载时检查一次）
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        // 检查 bucket 是否存在
        const checkResponse = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/bucket`, {
          headers: {
            'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`,
          },
        });

        if (checkResponse.ok) {
          const buckets = await checkResponse.json();
          const hasAvatars = buckets.some((b: any) => b.id === 'avatars');

          if (mounted && !hasAvatars) {
            console.warn('⚠️  Supabase Storage bucket 未配置，上传可能会失败');
            console.warn('💡 请访问: /simple-setup.html 完成配置');
          }
        }
      } catch (error) {
        console.error('❌ 检查 Supabase Storage 失败:', error);
      }
    })();

    return () => { mounted = false; };
  }, []);

  /**
   * 确保 Supabase Storage 已配置
   */
  async function ensureSupabaseStorage() {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/bucket`, {
        headers: {
          'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`,
        },
      });

      if (!response.ok) {
        console.warn('⚠️  无法检查 Supabase Storage');
        return false;
      }

      const buckets = await response.json();
      const hasAvatars = buckets.some((b: any) => b.id === 'avatars');

      if (hasAvatars) {
        console.log('✅ Supabase Storage bucket 已配置');
        return true;
      } else {
        console.warn('⚠️  avatars bucket 不存在，尝试创建...');

        // 尝试创建（可能因 RLS 失败）
        const createResponse = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/bucket`, {
          method: 'POST',
          headers: {
            'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: 'avatars',
            id: 'avatars',
            public: true,
          }),
        });

        if (createResponse.ok) {
          console.log('✅ avatars bucket 创建成功');
          return true;
        } else {
          const error = await createResponse.text();
          console.warn('⚠️  无法自动创建 bucket:', error);
          console.warn('💡 将使用本地 IndexedDB 作为备份');
          return false;
        }
      }
    } catch (error) {
      console.warn('⚠️  Supabase Storage 检查失败，将使用本地存储:', error);
      return false;
    }
  }

  const [generatedAvatar, setGeneratedAvatar] = useState<string | undefined>();
  const [isGenerating, setIsGenerating] = useState(false);

  // 使用 ref 跟踪跳过状态，避免 async 函数中的 stale closure 问题
  const skipRequestedRef = useRef(false);

  // 如果已有用户且不是首次使用，重定向到主页
  useEffect(() => {
    if (!isFirstTime && currentUser) {
      router.push('/');
    }
  }, [isFirstTime, currentUser, router]);

  /**
   * 下一步
   */
  const handleNext = () => {
    const stepOrder: OnboardingStep[] = [
      'welcome',
      'profile',
      'features',
      'style',
      'generating',
      'preview',
      'complete',
    ];

    const currentIndex = stepOrder.indexOf(currentStep);
    if (currentIndex < stepOrder.length - 1) {
      setCurrentStep(stepOrder[currentIndex + 1]);
    }
  };

  /**
   * 上一步
   */
  const handlePrevious = () => {
    const stepOrder: OnboardingStep[] = [
      'welcome',
      'profile',
      'features',
      'style',
      'generating',
      'preview',
      'complete',
    ];

    const currentIndex = stepOrder.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(stepOrder[currentIndex - 1]);
    }
  };

  /**
   * 跳转到指定步骤
   */
  const goToStep = (step: OnboardingStep) => {
    setCurrentStep(step);
  };

  /**
   * 完成引导，创建用户
   */
  const handleComplete = async (selectedAvatar?: string) => {
    try {
      // 收集所有生成的 AI 头像（只保留 base64 图片，过滤掉 SVG 降级头像）
      const allAvatars = allGeneratedAvatars.length > 0
        ? allGeneratedAvatars
        : (generatedAvatar ? [generatedAvatar] : []);
      const avatarsToSave = allAvatars.filter(a => a && a.startsWith('data:'));

      // 使用选中的头像（如果没有传入，使用当前生成的头像）
      const finalAvatar = selectedAvatar || generatedAvatar;

      // 判断当前头像是否为 AI 生成的（base64 图片，非 SVG 降级）
      const isAIAvatar = finalAvatar && finalAvatar.startsWith('data:');

      console.log('🚀 开始创建用户流程...');
      console.log('📸 AI 头像:', isAIAvatar);
      console.log(`📦 共 ${avatarsToSave.length} 个头像选项`);

      // 步骤 1: 创建本地用户（先创建以获取用户 ID）
      // avatarOptions 存实际压缩 base64 数据（非占位符），partialize 会从 localStorage 剔除
      const newUser = createUser({
        username: profileData.username!,
        gender: profileData.gender!,
        age: profileData.age!,
        preferences: profileData.preferences,
        avatar: isAIAvatar ? '🎨' : finalAvatar,  // 占位符
        avatarOptions: avatarsToSave,  // 实际压缩 base64 数据
        avatarStyle: selectedStyle,
        avatarFeatures: features,
        _avatarInIndexedDB: isAIAvatar ? true : undefined,  // 标记位
      });

      console.log('✅ 步骤 1/3: 本地用户创建成功, ID:', newUser.id);

      // 尝试从临时头像中获取原始版本（在两个 if 块之间共享）
      let originalAvatar: string | undefined;

      // 步骤 2: 保存到本地 IndexedDB（使用实际的用户 ID）
      if (isAIAvatar && finalAvatar) {
        console.log('💾 步骤 2/3: 保存头像到本地 IndexedDB...');
        try {
          const { indexedDBManager: idbManager } = await import('@/lib/indexed-db');
          const tempAvatars = await idbManager.getAllTempAvatars();

          // 查找匹配的临时头像（通过压缩版本）
          const matchedTempAvatar = tempAvatars.find(ta => ta.avatar === finalAvatar);
          if (matchedTempAvatar?.originalAvatar) {
            originalAvatar = matchedTempAvatar.originalAvatar;
            console.log('✅ 找到原始头像，大小:', (originalAvatar.length / 1024).toFixed(1), 'KB');
          }
        } catch (err) {
          console.warn('⚠️ 无法获取原始头像，将使用压缩版本:', err);
        }

        // 保存头像（压缩版用于显示，原始版用于下载）
        const { indexedDBManager } = await import('@/lib/indexed-db');
        await indexedDBManager.saveAvatar(newUser.id, finalAvatar, originalAvatar);
        console.log('✅ 本地保存成功');

        // 保存所有头像选项到 IndexedDB（用于刷新后恢复）
        if (avatarsToSave.length > 0) {
          await indexedDBManager.saveAvatarOptions(newUser.id, avatarsToSave);
          console.log(`📦 已保存 ${avatarsToSave.length} 个头像选项到 IndexedDB`);
        }
      }

      // 步骤 3: 上传到 Supabase（后台进行，不阻塞）
      let avatarUrl: string | null = null;

      if (isAIAvatar && finalAvatar) {
        try {
          console.log('📤 步骤 3/3: 上传头像到 Supabase Storage...');
          const { uploadAvatarToSupabase } = await import('@/lib/supabase-storage');

          // 🔧 首先确保 Supabase Storage 已设置
          await ensureSupabaseStorage();

          // 上传原始版本（非压缩版）以保证跨设备同步质量
          const originalForUpload = originalAvatar || finalAvatar;
          avatarUrl = await uploadAvatarToSupabase(newUser.id, originalForUpload);

          // 更新用户状态（缓存云端 URL，但保持 avatar 为 '🎨'）
          useUserStore.getState().updateUser(newUser.id, {
            _cloudAvatarUrl: avatarUrl,  // 只更新云端 URL 缓存
            _lastSyncTime: Date.now(),
          });

          console.log('✅ 云端上传成功:', avatarUrl);
        } catch (uploadError) {
          console.error('❌ 上传头像失败，本地头像已保存:', uploadError);
          // 不阻断流程，本地已有头像
        }
      }

      // 在 Supabase 数据库创建用户记录
      try {
        console.log('💾 在 Supabase 数据库创建记录...');
        const { createUserInSupabase } = await import('@/lib/supabase-avatar-sync');

        // 使用云端 URL（如果上传成功）或占位符
        const avatarForSupabase = avatarUrl || (isAIAvatar ? '🎨' : finalAvatar);

        await createUserInSupabase(newUser, avatarForSupabase);
        console.log('✅ 数据库记录创建成功');
      } catch (dbError) {
        console.warn('⚠️ 创建数据库记录失败:', dbError);
        // 不阻断流程
      }

      console.log('✅ 用户创建流程完成');
      console.log(`📸 用户: ${newUser.username}`);
      console.log(`🔑 ID: ${newUser.id}`);
      console.log(`🌐 头像 URL: ${avatarUrl || '本地存储'}`);

      // 清理临时头像数据
      await clearAvatars();

      // 跳转到完成步骤
      setCurrentStep('complete');
    } catch (error) {
      console.error('❌ 创建用户失败:', error);
      alert(`创建用户失败: ${(error as Error).message}`);
    }
  };

  /**
   * 生成头像（统一入口，支持前台等待和后台生成）
   */
  const handleGenerateAvatar = async (skipToNext: boolean = false) => {
    // 如果已经在生成中且用户再次点击，忽略
    if (isGenerating && !skipToNext) return;

    if (!skipToNext) {
      setCurrentStep('generating');
    }

    setIsGenerating(true);

    // 如果用户要跳过，先设置用户的生成中状态
    if (skipToNext) {
      const store = useUserStore.getState();
      const existingUser = store.currentUser;
      if (existingUser) {
        store.updateUser(existingUser.id, {
          isAvatarGenerating: true,
          _isOnboardingBackgroundGenerating: true, // 标记为 onboarding 后台生成
          avatar: '⏳', // 占位符
          avatarFeatures: features,
        });
        console.log('✅ 已设置用户 onboarding 后台生成中状态');
      }
    }

    try {
      console.log('🎨 开始生成头像...');
      console.log('📝 特征:', features);
      console.log('🎭 风格:', selectedStyle);

      const { generateAvatarWithFeatures } = await import('@/lib/avatar-generator');
      const result = await generateAvatarWithFeatures({
        photoDataUrl: undefined,
        features: features,
        style: selectedStyle,
        preferences: profileData.preferences, // 传递兴趣爱好
      });

      console.log('✅ 头像生成成功');
      console.log('📝 使用降级方案:', result.isFallback);
      console.log('📸 头像数据类型:',
        result.avatar?.startsWith('<svg') ? 'SVG' :
        result.avatar?.startsWith('data:') ? 'base64' :
        result.avatar === '🎨' ? 'placeholder' : 'unknown'
      );
      console.log('📸 头像数据长度:', result.avatar?.length);

      setGeneratedAvatar(result.avatar);
      setIsGenerating(false);

      // 使用 IndexedDB 保存（自动压缩）
      await saveAvatar(result.avatar, features, selectedStyle);

      // 如果用户没有跳过，正常跳转到预览（读 ref 避免 stale closure）
      if (!skipToNext && !skipRequestedRef.current) {
        setCurrentStep('preview');
      } else {
        // 用户已跳过并进入主页 — 后台生成完成，持久化头像
        console.log('🎉 后台头像生成完成！正在保存...');

        const { indexedDBManager } = await import('@/lib/indexed-db');

        // 检查用户是否已经创建
        const store = useUserStore.getState();
        const existingUser = store.currentUser;
        if (existingUser) {
          // 只在成功生成 AI 头像时保存（非降级 SVG）
          if (!result.isFallback && result.avatar.startsWith('data:')) {
            // 压缩头像（用于显示），同时保存原始头像（用于下载）
            const { smartCompressAvatar } = await import('@/lib/image-compressor');
            const compressedAvatar = await smartCompressAvatar(result.avatar, 50);

            // 用户已创建 — 保存到 IndexedDB（压缩版 + 原始版）
            await indexedDBManager.saveAvatar(
              existingUser.id,
              compressedAvatar, // 压缩版用于显示
              result.avatar // 原始版用于下载
            );

            // 更新 avatarOptions 数组，存实际压缩 base64 数据
            const currentOptions = existingUser.avatarOptions || [];
            // 🎯 只保留 AI 生成的头像（PNG/JPEG），排除 SVG 默认头像
            const existingAIOptions = currentOptions.filter(a =>
              a && (a.includes('data:image/png') || a.includes('data:image/jpeg'))
            );
            const newAvatarOptions = [...existingAIOptions, compressedAvatar].slice(-3);

            store.updateUser(existingUser.id, {
              avatar: compressedAvatar, // ✅ 直接使用压缩后的头像数据，不使用 emoji 标记
              avatarFeatures: features,
              avatarOptions: newAvatarOptions,
              isAvatarGenerating: false,
              _isOnboardingBackgroundGenerating: false, // 清除 onboarding 后台生成标记
            });

            // 同步保存到 IndexedDB（刷新后恢复用）
            await indexedDBManager.saveAvatarOptions(existingUser.id, newAvatarOptions);

            console.log('✅ 后台生成的头像已更新到用户档案');
            console.log('📦 avatarOptions 已更新:', newAvatarOptions.length);

            // 🆕 后台上传所有头像选项到 Supabase（不阻塞用户）
            import('@/lib/supabase-storage').then(({ uploadAvatarOptions }) => {
              uploadAvatarOptions(existingUser.id, newAvatarOptions)
                .then(async (urls) => {
                  const currentAvatarUrl = urls[urls.length - 1]; // 最新头像

                  // 更新云端 URL 缓存
                  store.updateUser(existingUser.id, {
                    _cloudAvatarUrl: currentAvatarUrl,
                    _lastSyncTime: Date.now(),
                  });
                  console.log('✅ 云端批量上传成功:', urls);

                  // 同时更新 Supabase users 表
                  try {
                    const { supabase } = await import('@/lib/supabase');
                    const { error } = await supabase
                      .from('users')
                      .update({
                        avatar_url: currentAvatarUrl,
                        avatar_urls: urls,  // ✅ 存储所有头像 URL
                      })
                      .eq('local_user_id', existingUser.id);

                    if (error) {
                      console.warn('⚠️ 更新云端 avatar_urls 失败:', error);
                    } else {
                      console.log('✅ 云端 avatar_urls 已更新:', urls.length, '个头像');
                    }
                  } catch (err) {
                    console.warn('⚠️ 同步 avatar_urls 到数据库失败:', err);
                  }
                })
                .catch((error) => {
                  console.warn('⚠️ 云端批量上传失败，本地头像已保存:', error);
                });
            });
          } else {
            // 降级头像，不保存到 avatarOptions，只清除生成状态
            console.warn('⚠️ 头像生成失败或使用降级方案，不保存到选项列表');
            store.updateUser(existingUser.id, {
              isAvatarGenerating: false,
              _isOnboardingBackgroundGenerating: false, // 清除 onboarding 后台生成标记
            });
          }

          // 设置通知标记，主页会读取并显示提示
          localStorage.setItem('avatar-ready-notification', 'true');
        }
      }
    } catch (error) {
      console.error('头像生成失败:', error);
      setIsGenerating(false);

      // 如果用户跳过了，需要清除生成中状态
      if (skipToNext) {
        const store = useUserStore.getState();
        const existingUser = store.currentUser;
        if (existingUser) {
          store.updateUser(existingUser.id, {
            isAvatarGenerating: false,
            _isOnboardingBackgroundGenerating: false, // 清除 onboarding 后台生成标记
          });
        }
      }

      // 降级：使用默认头像
      const { getDefaultAvatar } = await import('@/lib/user-utils');
      const defaultAvatar = getDefaultAvatar(features.gender);
      setGeneratedAvatar(defaultAvatar);

      if (!skipToNext && !skipRequestedRef.current) {
        alert('AI头像生成失败，已使用默认头像。可以稍后在设置中重新生成。');
        setCurrentStep('preview');
      }
    }
  };

  /**
   * 跳过头像生成，直接创建用户并进入主页
   * 已有的 API 调用在后台继续，完成后自动更新用户头像
   */
  const handleSkipGeneration = async () => {
    console.log('⏭️ 用户选择跳过头像生成，直接进入主页');

    skipRequestedRef.current = true;

    try {
      // 使用默认头像立即创建用户
      const { getDefaultAvatar } = await import('@/lib/user-utils');
      const defaultAvatar = getDefaultAvatar(features.gender);

      const newUser = createUser({
        username: profileData.username!,
        gender: profileData.gender!,
        age: profileData.age!,
        preferences: profileData.preferences,
        avatar: defaultAvatar,
        avatarOptions: [defaultAvatar], // ✅ 初始化头像选项数组
        avatarStyle: selectedStyle,
        avatarFeatures: features,
      });

      console.log('✅ 用户创建成功（使用默认头像），同步到 Supabase...');

      // 同步用户档案到 Supabase（阻塞，确保在激活前完成）
      try {
        const { createUserInSupabase } = await import('@/lib/supabase-avatar-sync');
        await createUserInSupabase(newUser, defaultAvatar);
        console.log('✅ 用户档案已同步到 Supabase');
      } catch (err) {
        console.warn('⚠️ 同步用户档案失败（不影响使用）:', err);
      }

      router.push('/');
    } catch (error) {
      console.error('❌ 创建用户失败:', error);
      alert((error as Error).message);
    }
  };

  /**
   * 重新生成头像
   */
  const handleRegenerateAvatar = () => {
    setGeneratedAvatar(undefined);
    skipRequestedRef.current = false;
    setCurrentStep('generating');
    handleGenerateAvatar();
  };

  /**
   * 完成所有步骤，跳转到主页
   */
  const handleFinish = () => {
    router.push('/');
  };

  // 渲染当前步骤
  const renderStep = () => {
    switch (currentStep) {
      case 'welcome':
        return (
          <WelcomeStep
            onNext={handleNext}
          />
        );

      case 'profile':
        return (
          <ProfileFormStep
            initialData={profileData}
            onUpdate={(data) => setProfileData({ ...profileData, ...data })}
            onNext={handleNext}
            onPrevious={handlePrevious}
          />
        );

      case 'features':
        return (
          <FeaturesSelectionStep
            profileData={profileData}
            features={features}
            onUpdate={(newFeatures) => setFeatures({ ...features, ...newFeatures })}
            onNext={handleNext}
            onPrevious={handlePrevious}
          />
        );

      case 'style':
        return (
          <StyleSelectionStep
            selectedStyle={selectedStyle}
            onSelect={(style) => setSelectedStyle(style)}
            onGenerate={() => handleGenerateAvatar()}
            onPrevious={handlePrevious}
          />
        );

      case 'generating':
        return (
          <AvatarGeneratingStep
            features={features}
            style={selectedStyle}
            onSkip={handleSkipGeneration}
          />
        );

      case 'preview':
        return (
          <AvatarPreviewStep
            avatar={generatedAvatar!}
            features={features}
            style={selectedStyle}
            onConfirm={handleComplete}
            onRegenerate={handleRegenerateAvatar}
            avatarCount={avatarCount}
            allAvatars={allGeneratedAvatars.length > 0 ? allGeneratedAvatars : (generatedAvatar ? [generatedAvatar] : [])}
          />
        );

      case 'complete':
        return (
          <OnboardingCompleteStep
            username={profileData.username!}
            avatar={generatedAvatar!}
            gender={profileData.gender}
            onFinish={handleFinish}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* 进度指示器 */}
      {currentStep !== 'welcome' && currentStep !== 'complete' && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-sm border-b border-gray-200">
          <div className="max-w-4xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between text-sm">
              <button
                onClick={handlePrevious}
                className="text-gray-600 hover:text-gray-900 flex items-center space-x-1"
              >
                <span>←</span>
                <span>上一步</span>
              </button>

              <div className="flex items-center space-x-2">
                {['profile', 'features', 'style', 'generating', 'preview'].map((step, index) => {
                  const steps: OnboardingStep[] = ['profile', 'features', 'style', 'generating', 'preview'];
                  const currentStepIndex = steps.indexOf(currentStep);
                  const isActive = step === currentStep;
                  const isCompleted = index < currentStepIndex;

                  return (
                    <div
                      key={step}
                      className={`flex items-center ${
                        index < steps.length - 1 ? 'flex-1' : ''
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${
                          isActive
                            ? 'bg-blue-500 text-white'
                            : isCompleted
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-200 text-gray-500'
                        }`}
                      >
                        {isCompleted ? '✓' : index + 1}
                      </div>
                      {index < steps.length - 1 && (
                        <div
                          className={`flex-1 h-1 mx-2 rounded ${
                            isCompleted ? 'bg-green-500' : 'bg-gray-200'
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="w-20" /> {/* 占位，保持居中 */}
            </div>
          </div>
        </div>
      )}

      {/* 步骤内容 */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="min-h-screen pt-16" // pt-16 for progress bar
        >
          {renderStep()}
        </motion.div>
      </AnimatePresence>

      {/* 开发模式调试面板 */}
      <IndexedDBDebugPanel />
    </div>
  );
}
