/**
 * 用户工具函数
 *
 * 功能：
 * - ID生成
 * - 数据验证
 * - 数据导入导出
 * - 加密存储
 */

import type { UserProfile } from '@/types/user';

// ============================================================================
// ID 生成
// ============================================================================

/**
 * 生成唯一用户ID
 * @returns 用户ID（格式：user_时间戳_随机数）
 */
export function generateUserId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `user_${timestamp}_${random}`;
}

// ============================================================================
// 数据验证
// ============================================================================

/**
 * 验证用户名
 * @param username 用户名
 * @returns 是否有效
 */
export function validateUsername(username: string): { valid: boolean; error?: string } {
  if (!username || username.trim().length === 0) {
    return { valid: false, error: '请输入用户名' };
  }

  if (username.length < 2) {
    return { valid: false, error: '用户名至少需要2个字符' };
  }

  if (username.length > 20) {
    return { valid: false, error: '用户名不能超过20个字符' };
  }

  // 检查特殊字符（只允许中文、英文、数字、空格）
  const validPattern = /^[\u4e00-\u9fa5a-zA-Z0-9\s]+$/;
  if (!validPattern.test(username)) {
    return { valid: false, error: '用户名只能包含中文、英文、数字和空格' };
  }

  return { valid: true };
}

/**
 * 验证年龄
 * @param age 年龄
 * @returns 是否有效
 */
export function validateAge(age: number): { valid: boolean; error?: string } {
  if (!age || isNaN(age)) {
    return { valid: false, error: '请输入年龄' };
  }

  if (age < 3) {
    return { valid: false, error: '年龄需要大于3岁' };
  }

  if (age > 12) {
    return { valid: false, error: '这个应用适合3-12岁的儿童使用' };
  }

  return { valid: true };
}

/**
 * 验证家长PIN码
 * @param pin PIN码
 * @returns 是否有效
 */
export function validateParentPin(pin: string): { valid: boolean; error?: string } {
  if (!pin || pin.length !== 4) {
    return { valid: false, error: 'PIN码必须是4位数字' };
  }

  const pinPattern = /^\d{4}$/;
  if (!pinPattern.test(pin)) {
    return { valid: false, error: 'PIN码必须是4位数字' };
  }

  // 避免常见简单PIN码
  const commonPins = ['0000', '1111', '1234', '9999'];
  if (commonPins.includes(pin)) {
    return { valid: false, error: 'PIN码太简单了，请使用更安全的组合' };
  }

  return { valid: true };
}

// ============================================================================
// 数据转换
// ============================================================================

/**
 * 创建用户档案对象
 * @param data 用户数据（不包含id、createdAt、updatedAt）
 * @returns 完整的用户档案
 */
export function createUserProfile(
  data: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>
): UserProfile {
  const now = new Date().toISOString();

  return {
    ...data,
    id: generateUserId(),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * 深拷贝用户对象
 * @param user 用户对象
 * @returns 拷贝后的对象
 */
export function cloneUser<T extends UserProfile | Partial<UserProfile>>(user: T): T {
  return JSON.parse(JSON.stringify(user));
}

// ============================================================================
// 数据导入导出
// ============================================================================

/**
 * 导出用户数据为JSON
 * @param user 用户对象
 * @returns JSON字符串
 */
export function exportUserToJson(user: UserProfile): string {
  const exportData = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    user: user,
  };

  return JSON.stringify(exportData, null, 2);
}

/**
 * 从JSON导入用户数据
 * @param jsonData JSON字符串
 * @returns 用户对象
 * @throws 如果格式无效
 */
export function importUserFromJson(jsonData: string): UserProfile {
  try {
    const data = JSON.parse(jsonData);

    // 基本格式验证
    if (!data.user || !data.user.id || !data.user.username) {
      throw new Error('无效的用户数据格式');
    }

    // 确保必要字段存在
    const user: UserProfile = {
      id: data.user.id,
      username: data.user.username,
      gender: data.user.gender,
      age: data.user.age,
      preferences: data.user.preferences || [],
      avatar: data.user.avatar,
      avatarStyle: data.user.avatarStyle,
      avatarFeatures: data.user.avatarFeatures,
      parentPin: data.user.parentPin,
      createdAt: data.user.createdAt || new Date().toISOString(),
      updatedAt: data.user.updatedAt || new Date().toISOString(),
    };

    return user;
  } catch (error) {
    throw new Error('导入失败：数据格式无效');
  }
}

/**
 * 导出所有用户数据
 * @param users 用户数组
 * @returns JSON字符串
 */
export function exportAllUsersToJson(users: UserProfile[]): string {
  const exportData = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    count: users.length,
    users: users,
  };

  return JSON.stringify(exportData, null, 2);
}

/**
 * 导出用户完整数据（包括进度）
 * @param userId 用户ID
 * @returns JSON字符串
 */
export function exportUserData(userId: string): string {
  // 动态导入 stores 以避免循环依赖
  if (typeof window === 'undefined') {
    throw new Error('exportUserData can only be called in browser environment');
  }

  // 从 localStorage 获取数据
  const userStoreData = localStorage.getItem('user-store');
  const progressStoreData = localStorage.getItem('progress-store');

  let userData = null;
  let progressData = null;

  if (userStoreData) {
    try {
      const parsed = JSON.parse(userStoreData);
      const users = parsed.state?.users || [];
      userData = users.find((u: any) => u.id === userId);
    } catch (error) {
      console.error('Failed to parse user store data:', error);
    }
  }

  if (progressStoreData) {
    try {
      const parsed = JSON.parse(progressStoreData);
      progressData = parsed.state?.progress || {};
    } catch (error) {
      console.error('Failed to parse progress store data:', error);
    }
  }

  const exportData = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    user: userData,
    progress: progressData,
  };

  return JSON.stringify(exportData, null, 2);
}

// ============================================================================
// 简单加密（Base64编码）
// 注意：这不是安全的加密，仅用于防止 casual viewing
// ============================================================================

/**
 * 简单编码数据（Base64）
 * @param data 原始数据
 * @returns 编码后的字符串
 */
export function encodeData(data: string): string {
  try {
    // 先进行简单的字符替换混淆
    const obfuscated = data
      .split('')
      .map((char, index) => {
        const code = char.charCodeAt(0);
        return String.fromCharCode(code + (index % 10) + 1);
      })
      .join('');

    // 然后Base64编码
    return btoa(encodeURIComponent(obfuscated));
  } catch (error) {
    console.error('编码失败:', error);
    return data; // 降级：返回原始数据
  }
}

/**
 * 解码数据
 * @param encoded 编码后的字符串
 * @returns 原始数据
 */
export function decodeData(encoded: string): string {
  try {
    // 先Base64解码
    const obfuscated = decodeURIComponent(atob(encoded));

    // 然后反向字符替换
    return obfuscated
      .split('')
      .map((char, index) => {
        const code = char.charCodeAt(0);
        return String.fromCharCode(code - (index % 10) - 1);
      })
      .join('');
  } catch (error) {
    console.error('解码失败:', error);
    return encoded; // 降级：返回编码数据
  }
}

// ============================================================================
// 默认头像
// ============================================================================

/**
 * 获取默认头像（Data URL SVG）
 * @param gender 性别
 * @returns SVG Data URL
 */
export function getDefaultAvatar(gender: 'male' | 'female' | 'other'): string {
  const maleAvatar = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="45" fill="#E3F2FD"/>
      <circle cx="50" cy="40" r="15" fill="#FFCC80"/>
      <rect x="35" y="55" width="30" height="25" rx="5" fill="#64B5F6"/>
      <circle cx="45" cy="38" r="2" fill="#333"/>
      <circle cx="55" cy="38" r="2" fill="#333"/>
      <path d="M 45 45 Q 50 48 55 45" stroke="#333" fill="none" stroke-width="1.5"/>
    </svg>
  `;

  const femaleAvatar = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="45" fill="#FCE4EC"/>
      <circle cx="50" cy="40" r="15" fill="#FFCC80"/>
      <path d="M 30 50 Q 50 70 70 50" fill="#F48FB1"/>
      <circle cx="45" cy="38" r="2" fill="#333"/>
      <circle cx="55" cy="38" r="2" fill="#333"/>
      <circle cx="43" cy="36" r="1.5" fill="#F48FB1"/>
      <circle cx="57" cy="36" r="1.5" fill="#F48FB1"/>
      <path d="M 45 45 Q 50 48 55 45" stroke="#333" fill="none" stroke-width="1.5"/>
    </svg>
  `;

  const otherAvatar = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="45" fill="#FFF3E0"/>
      <circle cx="50" cy="40" r="15" fill="#FFCC80"/>
      <rect x="35" y="55" width="30" height="25" rx="5" fill="#FFB74D"/>
      <circle cx="45" cy="38" r="2" fill="#333"/>
      <circle cx="55" cy="38" r="2" fill="#333"/>
      <path d="M 45 45 Q 50 48 55 45" stroke="#333" fill="none" stroke-width="1.5"/>
    </svg>
  `;

  const svg = gender === 'male' ? maleAvatar : gender === 'female' ? femaleAvatar : otherAvatar;

  // 使用 encodeURIComponent 正确编码包含中文字符的 SVG
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

// ============================================================================
// 照片处理
// ============================================================================

/**
 * 压缩图片（减少Base64大小）
 * @param dataUrl Base64图片
 * @param maxWidth 最大宽度
 * @param quality 质量（0-1）
 * @returns Promise<Base64>
 */
export function compressImage(
  dataUrl: string,
  maxWidth: number = 512,
  quality: number = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => {
      // 计算新尺寸
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }

      // 创建canvas并压缩
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('无法创建canvas上下文'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      // 转为Base64（JPEG格式更小）
      const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
      resolve(compressedDataUrl);
    };

    img.onerror = () => {
      reject(new Error('图片加载失败'));
    };

    img.src = dataUrl;
  });
}

/**
 * 从文件读取为Base64
 * @param file 文件对象
 * @returns Promise<Base64>
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(reader.result as string);
    };

    reader.onerror = () => {
      reject(new Error('文件读取失败'));
    };

    reader.readAsDataURL(file);
  });
}
