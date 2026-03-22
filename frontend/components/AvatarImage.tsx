/**
 * AvatarImage Component
 *
 * Properly handles avatars stored in IndexedDB
 */

import { useIndexedDBAvatar } from '@/hooks/useIndexedDBAvatar';
import { useEffect, useState } from 'react';

interface AvatarImageProps {
  avatar: string | undefined;
  username: string;
  userId?: string;
  gender: 'male' | 'female';
  className?: string;
  containerClassName?: string;
}

// SVG 默认头像
const getDefaultSVGAvatar = (gender: 'male' | 'female', username: string) => {
  const color = gender === 'male' ? '#3B82F6' : '#EC4899';
  const initial = username.charAt(0).toUpperCase();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="50" fill="${color}"/>
    <text x="50" y="50" font-size="40" fill="white" text-anchor="middle" dominant-baseline="central" font-family="Arial, sans-serif" font-weight="bold">${initial}</text>
  </svg>`;
};

export function AvatarImage({
  avatar,
  username,
  userId,
  gender,
  className = "w-full h-full object-cover",
  containerClassName = "overflow-hidden rounded-full",
}: AvatarImageProps) {
  // 判断是否需要从 IndexedDB 加载头像
  // 只有当 avatar 是 emoji 占位符或为空时，才尝试从 IndexedDB 加载
  const shouldLoadFromIndexedDB = userId && (!avatar || avatar === '🎨');

  const { avatar: indexedDBAvatar, isLoading } = useIndexedDBAvatar(
    shouldLoadFromIndexedDB ? userId : undefined
  );

  // 状态：跟踪图片加载是否失败，如果失败则使用 SVG 默认头像
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  // 确定最终显示的头像
  // 优先级：IndexedDB 头像 > 传入的 avatar > SVG 默认头像
  let displayAvatar: string;

  if (shouldLoadFromIndexedDB) {
    // 如果需要从 IndexedDB 加载，使用 IndexedDB 的结果
    displayAvatar = indexedDBAvatar || avatar || getDefaultSVGAvatar(gender, username);
  } else {
    // 否则直接使用传入的 avatar
    displayAvatar = avatar || getDefaultSVGAvatar(gender, username);
  }

  const isHttpUrl = displayAvatar?.startsWith('http');
  const isSvg = displayAvatar?.startsWith('<svg');
  const isEmoji = displayAvatar && displayAvatar.length <= 10 && /^[\p{Emoji}\p{Emoji_Component}]+$/u.test(displayAvatar);

  // Debug logging
  useEffect(() => {
    console.log('🖼️ AvatarImage Debug:');
    console.log('  username:', username);
    console.log('  userId:', userId);
    console.log('  avatar prop:', avatar, '(length:', avatar?.length, ')');
    console.log('  shouldLoadFromIndexedDB:', shouldLoadFromIndexedDB);
    console.log('  indexedDBAvatar:', indexedDBAvatar, '(length:', indexedDBAvatar?.length, ')');
    console.log('  isLoading:', isLoading);
    console.log('  displayAvatar:', displayAvatar, '(length:', displayAvatar?.length, ')');
    console.log('  isHttpUrl:', isHttpUrl);
    console.log('  isSvg:', isSvg);
    console.log('  isEmoji:', isEmoji);
  }, [avatar, userId, shouldLoadFromIndexedDB, indexedDBAvatar, isLoading, displayAvatar, isHttpUrl, isSvg, isEmoji]);

  // 如果正在加载 IndexedDB 头像，显示 SVG 占位符
  if (isLoading && shouldLoadFromIndexedDB) {
    return (
      <div className={containerClassName}>
        <div dangerouslySetInnerHTML={{ __html: getDefaultSVGAvatar(gender, username) }} className={className} />
      </div>
    );
  }

  // Emoji 头像：直接显示
  if (isEmoji) {
    return (
      <div className={`${containerClassName} flex items-center justify-center text-5xl`}>
        {displayAvatar}
      </div>
    );
  }

  // SVG 头像：使用 dangerouslySetInnerHTML 渲染
  if (isSvg) {
    return (
      <div className={containerClassName}>
        <div dangerouslySetInnerHTML={{ __html: displayAvatar }} className={className} />
      </div>
    );
  }

  // 显示实际头像图片（base64 或 URL）
  // 如果图片加载失败，回退到 SVG 默认头像
  if (imageLoadFailed && isHttpUrl) {
    console.log('🔄 AvatarImage: Image failed to load, using SVG fallback');
    return (
      <div className={containerClassName}>
        <div dangerouslySetInnerHTML={{ __html: getDefaultSVGAvatar(gender, username) }} className={className} />
      </div>
    );
  }

  return (
    <div className={containerClassName}>
      <img
        src={displayAvatar}
        alt={username}
        className={className}
        onError={(e) => {
          console.error('❌ AvatarImage: Failed to load image');
          console.error('   displayAvatar length:', displayAvatar?.length);
          console.error('   displayAvatar value:', displayAvatar);
          console.error('   img.src length:', e.currentTarget.src.length);
          console.error('   img.src value:', e.currentTarget.src);
          console.error('   naturalWidth:', e.currentTarget.naturalWidth);
          console.error('   naturalHeight:', e.currentTarget.naturalHeight);
          // 设置失败标志，触发重新渲染以显示 SVG fallback
          setImageLoadFailed(true);
        }}
        onLoad={() => {
          console.log('✅ AvatarImage: Image loaded successfully');
          setImageLoadFailed(false);
        }}
      />
    </div>
  );
}
