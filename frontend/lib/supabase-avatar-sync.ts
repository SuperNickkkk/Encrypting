/**
 * Supabase 用户头像同步
 *
 * 功能：
 * - 创建用户时上传头像到 Supabase Storage
 * - 更新用户头像
 * - 从云端加载用户数据
 */

import { supabase } from './supabase';
import type { UserProfile } from '@/types/user';

/**
 * 在 Supabase 中创建用户记录（包含头像）
 */
export async function createUserInSupabase(
  user: UserProfile,
  avatarData?: string
): Promise<void> {
  try {
    console.log('📤 在 Supabase 中创建用户:', user.username);

    let avatarUrl = null;
    let avatarUrls: string[] = [];

    // 如果有头像选项数组，上传所有头像
    if (user.avatarOptions && user.avatarOptions.length > 0) {
      console.log(`📤 上传 ${user.avatarOptions.length} 个头像选项到 Supabase...`);

      const { uploadAvatarOptions } = await import('./supabase-storage');
      avatarUrls = await uploadAvatarOptions(user.id, user.avatarOptions);

      // 第一个 URL 作为主头像
      avatarUrl = avatarUrls[0];
      console.log('✅ 所有头像已上传到 Supabase Storage:', avatarUrls);
    }
    // 单个头像上传逻辑
    else if (avatarData && avatarData.startsWith('http')) {
      // 已经是 URL，直接使用（避免重复上传）
      avatarUrl = avatarData;
      console.log('✅ 使用已有的头像 URL:', avatarUrl);
    } else if (avatarData?.trim().startsWith('<svg') || avatarData?.startsWith('data:image/svg+xml')) {
      // SVG 头像（原始或 data URI 格式），直接存储，不上传
      avatarUrl = avatarData;
    } else if (avatarData && avatarData !== '🎨') {
      const { uploadAvatarToSupabase } = await import('./supabase-storage');
      avatarUrl = await uploadAvatarToSupabase(user.id, avatarData);
      console.log('✅ 头像已上传到 Supabase Storage:', avatarUrl);
    }

    // 创建/更新用户记录（使用本地 ID 作为 Supabase ID，保持一致性）
    const userData = {
      id: user.id,           // 使用本地 ID，避免与 activate 路由产生重复记录
      local_user_id: user.id,
      username: user.username,
      gender: user.gender,
      age: user.age,
      preferences: user.preferences || [],
      avatar_url: avatarUrl,
      avatar_urls: avatarUrls,  // ✅ 新增：存储所有头像 URL
      avatar_style: user.avatarStyle,
      avatar_features: user.avatarFeatures,
      parent_pin: user.parentPin,
    };

    const { error, count } = await supabase
      .from('users')
      .upsert(userData, { onConflict: 'id', count: 'exact' });

    if (error) {
      console.error('❌ 创建 Supabase 用户失败:', error);
      throw error;
    }

    if (count === 0) {
      console.warn('⚠️ upsert 执行了 0 行更新，可能被 RLS 阻止，尝试直接 UPDATE');
      const { error: updateError } = await supabase
        .from('users')
        .update({
          local_user_id: user.id,
          username: user.username,
          gender: user.gender,
          age: user.age,
          preferences: user.preferences || [],
          avatar_url: avatarUrl,
          avatar_style: user.avatarStyle,
          avatar_features: user.avatarFeatures,
          parent_pin: user.parentPin,
        })
        .eq('id', user.id);

      if (updateError) {
        console.error('❌ 直接 UPDATE 也失败:', updateError);
        throw updateError;
      }
      console.log('✅ 直接 UPDATE 成功');
    }

    console.log('✅ Supabase 用户创建成功');
  } catch (error) {
    console.error('❌ createUserInSupabase 失败:', error);
    throw error;
  }
}

/**
 * 从 Supabase 加载用户数据
 */
export async function loadUserFromSupabase(userId: string): Promise<UserProfile | null> {
  try {
    console.log('📥 从 Supabase 加载用户:', userId);

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('local_user_id', userId) // 使用 local_user_id 查询
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // 用户不存在
        console.log('ℹ️ Supabase 中没有该用户');
        return null;
      }
      throw error;
    }

    if (!data) {
      console.log('ℹ️ Supabase 中没有该用户');
      return null;
    }

    // 转换为 UserProfile 格式
    const userProfile: UserProfile = {
      id: data.local_user_id,
      username: data.username,
      gender: data.gender || 'male',
      age: data.age || 6,
      preferences: data.preferences || [],
      avatar: data.avatar_url || undefined,
      avatarOptions: data.avatar_urls || [],  // ✅ 新增：加载所有头像 URL
      avatarStyle: data.avatar_style || undefined,
      avatarFeatures: data.avatar_features || undefined,
      parentPin: data.parent_pin || undefined,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };

    console.log('✅ 从 Supabase 加载用户成功:', userProfile.username);
    console.log('🔍 avatar_url 类型:', typeof data.avatar_url);
    console.log('🔍 avatar_url 长度:', data.avatar_url?.length);
    console.log('🔍 avatar_url 前50字符:', data.avatar_url?.substring(0, 50));
    console.log('🔍 avatar_urls 数量:', data.avatar_urls?.length || 0);  // ✅ 新增日志
    console.log('🔍 userProfile.avatar 前50字符:', userProfile.avatar?.substring(0, 50));
    return userProfile;
  } catch (error) {
    console.error('❌ 从 Supabase 加载用户失败:', error);
    return null;
  }
}

/**
 * 更新 Supabase 中的用户头像
 */
export async function updateUserAvatarInSupabase(
  userId: string,
  avatarData: string
): Promise<string> {
  try {
    console.log('📤 更新 Supabase 用户头像:', userId);

    // 上传新头像
    const { uploadAvatarToSupabase } = await import('./supabase-storage');
    const avatarUrl = await uploadAvatarToSupabase(userId, avatarData);

    // 更新数据库
    const { error } = await supabase
      .from('users')
      .update({ avatar_url: avatarUrl })
      .eq('local_user_id', userId); // 使用 local_user_id 查询

    if (error) {
      console.error('❌ 更新 Supabase 头像失败:', error);
      throw error;
    }

    console.log('✅ Supabase 头像更新成功:', avatarUrl);
    return avatarUrl;
  } catch (error) {
    console.error('❌ updateUserAvatarInSupabase 失败:', error);
    throw error;
  }
}

/**
 * 同步本地用户到 Supabase
 */
export async function syncUserToSupabase(user: UserProfile): Promise<void> {
  try {
    console.log('🔄 同步用户到 Supabase:', user.username);

    // 检查 Supabase 中是否已有该用户
    const existingUser = await loadUserFromSupabase(user.id);

    if (existingUser) {
      // 更新现有用户
      const { error } = await supabase
        .from('users')
        .update({
          username: user.username,
          gender: user.gender,
          age: user.age,
          preferences: user.preferences || [],
          avatar_style: user.avatarStyle,
          avatar_features: user.avatarFeatures,
          updated_at: new Date().toISOString(),
        })
        .eq('local_user_id', user.id); // 使用 local_user_id 查询

      if (error) throw error;
      console.log('✅ 用户信息已更新到 Supabase');
    } else {
      // 创建新用户
      await createUserInSupabase(user);
    }
  } catch (error) {
    console.error('❌ syncUserToSupabase 失败:', error);
    throw error;
  }
}
