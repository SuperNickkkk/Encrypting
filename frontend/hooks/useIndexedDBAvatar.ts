/**
 * useIndexedDBAvatar Hook
 *
 * 自动从 IndexedDB 加载用户头像
 */

import { useEffect, useState } from 'react';
import { indexedDBManager } from '@/lib/indexed-db';

export function useIndexedDBAvatar(userId: string | undefined) {
  const [avatar, setAvatar] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setIsLoading(false);
      setAvatar(null);
      return;
    }

    let mounted = true;

    async function loadAvatar() {
      setIsLoading(true);
      setError(null);

      try {
        const avatarData = await indexedDBManager.getAvatar(userId!);
        if (mounted && avatarData) {
          // 检查是否是特殊的云端 URL 标记
          if (avatarData.startsWith('USE_CLOUD_URL:')) {
            const cloudUrl = avatarData.replace('USE_CLOUD_URL:', '');
            console.log(`✅ Using cloud URL for ${userId}:`, {
              fullLength: cloudUrl.length,
              urlPreview: cloudUrl.substring(0, 50),
              urlFull: cloudUrl,
            });
            setAvatar(cloudUrl);
          } else {
            setAvatar(avatarData);
            console.log(`✅ Avatar loaded from IndexedDB for ${userId}`);
          }
        } else {
          setAvatar(null);
        }
      } catch (err) {
        console.error(`❌ Failed to load avatar for ${userId}:`, err);
        if (mounted) {
          setError('Failed to load avatar');
          setAvatar(null);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    loadAvatar();

    return () => {
      mounted = false;
    };
  }, [userId]);

  return { avatar, isLoading, error };
}
