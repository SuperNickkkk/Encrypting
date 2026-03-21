/**
 * Supabase Storage 头像管理
 *
 * 功能：
 * - 上传头像到 Supabase Storage
 * - 获取头像 URL
 * - 删除头像
 */

import { supabase } from './supabase';

const BUCKET_NAME = 'avatars';
const FOLDER_PATH = 'user-avatars';

/**
 * 上传头像到 Supabase Storage
 * @param userId 用户 ID
 * @param avatarData base64 头像数据
 * @param fileName 文件名（可选）
 * @returns 公共 URL
 */
export async function uploadAvatarToSupabase(
  userId: string,
  avatarData: string,
  fileName?: string
): Promise<string> {
  try {
    // 🔧 重要修复：先检测实际格式，再创建正确类型的 Blob
    // 将 base64 转换为 Uint8Array（不指定 type）
    const { byteArray, detectedMimeType } = await base64ToByteArray(avatarData);

    // 🔍 验证实际格式
    const isPNG = byteArray[0] === 0x89 &&
                  byteArray[1] === 0x50 &&
                  byteArray[2] === 0x4E &&
                  byteArray[3] === 0x47;

    const isJPEG = byteArray[0] === 0xFF &&
                   byteArray[1] === 0xD8 &&
                   byteArray[2] === 0xFF;

    const isMultipart = byteArray[0] === 0x2D; // '-'

    const firstBytes = Array.from(byteArray.slice(0, 16))
      .map(b => b.toString(16).padStart(2, '0'))
      .join(' ');

    // 根据实际文件签名确定正确的 mimeType
    const actualMimeType = isJPEG ? 'image/jpeg' : isPNG ? 'image/png' : detectedMimeType;

    console.log('🔍 [uploadAvatarToSupabase] 文件格式检测:', {
      userId,
      fileSize: byteArray.length,
      format: isJPEG ? 'JPEG' : isPNG ? 'PNG' : isMultipart ? 'Multipart' : 'Unknown',
      isPNG,
      isJPEG,
      isMultipart,
      firstBytes,
      dataUriMimeType: detectedMimeType,
      actualMimeType,
    });

    if (!isPNG && !isJPEG && !isMultipart) {
      console.warn('⚠️ 文件格式异常，不是 PNG、JPEG 也不是 multipart');
    }

    // 🎯 关键修复：使用检测到的实际 mimeType 创建 Blob
    // 这样 Blob.type 会是正确的格式，Supabase 会使用它
    const blob = new Blob([byteArray as unknown as BlobPart], { type: actualMimeType });

    // 生成文件名（使用正确的扩展名）
    const timestamp = Date.now();
    const fileExtension = actualMimeType === 'image/jpeg' ? 'jpg' : 'png';

    // 如果 fileName 没有扩展名，自动添加
    let name = fileName || `${userId}-${timestamp}`;
    if (!name.includes('.')) {
      name = `${name}.${fileExtension}`;
    }

    const path = `${FOLDER_PATH}/${name}`;

    console.log(`📤 上传头像到 Supabase: ${path}`);
    console.log(`🔍 Blob 信息: type=${blob.type}, size=${blob.size}, actualMimeType=${actualMimeType}`);

    // 🔧 尝试删除旧文件（如果存在）
    // 注意：即使删除失败，我们也会使用 upsert: true 来覆盖
    try {
      await supabase.storage.from(BUCKET_NAME).remove([path]);
      console.log('🗑️ 旧文件已删除（如果存在）');
    } catch (removeError) {
      console.log('ℹ️ 删除旧文件失败或文件不存在，将使用 upsert 覆盖');
    }

    // 上传到 Supabase Storage
    // 根据官方文档：contentType 选项会覆盖从文件扩展名推断的类型
    // 使用 upsert: true 以避免删除操作的竞态条件
    const uploadOptions = {
      contentType: actualMimeType, // 使用实际检测到的格式
      upsert: true, // 使用 upsert 覆盖已存在的文件
      cacheControl: '3600',
    };

    console.log('📤 上传选项:', {
      contentType: uploadOptions.contentType,
      fileExtension,
      detectedFormat: isJPEG ? 'JPEG' : isPNG ? 'PNG' : 'Unknown',
    });

    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(path, blob, uploadOptions);

    if (error) {
      console.error('❌ 上传失败:', error);
      throw error;
    }

    // 获取公共 URL
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(path);

    const publicUrl = urlData.publicUrl;
    console.log('✅ 头像上传成功:', publicUrl);

    return publicUrl;
  } catch (error) {
    console.error('❌ 上传头像到 Supabase 失败:', error);
    throw error;
  }
}

/**
 * 批量上传多个头像
 * @param userId 用户 ID
 * @param avatars base64 头像数组
 * @returns 公共 URL 数组
 */
export async function uploadAvatarOptions(
  userId: string,
  avatars: string[]
): Promise<string[]> {
  console.log(`📤 批量上传 ${avatars.length} 个头像到 Supabase...`);

  // 不指定文件扩展名，让 uploadAvatarToSupabase 自动检测
  const uploadPromises = avatars.map((avatar, index) =>
    uploadAvatarToSupabase(userId, avatar, `${userId}-option-${index}`)
  );

  try {
    const urls = await Promise.all(uploadPromises);
    console.log(`✅ 成功上传 ${urls.length} 个头像`);
    return urls;
  } catch (error) {
    console.error('❌ 批量上传失败:', error);
    throw error;
  }
}

/**
 * 删除头像
 * @param url 头像 URL
 */
export async function deleteAvatarFromSupabase(url: string): Promise<void> {
  try {
    // 从 URL 提取路径
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/');
    const bucketIndex = pathParts.indexOf(BUCKET_NAME);
    const path = pathParts.slice(bucketIndex + 1).join('/');

    console.log(`🗑️ 删除头像: ${path}`);

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([path]);

    if (error) {
      console.error('❌ 删除失败:', error);
      throw error;
    }

    console.log('✅ 头像删除成功');
  } catch (error) {
    console.error('❌ 删除头像失败:', error);
    throw error;
  }
}

/**
 * 将 base64 转换为 Uint8Array 和检测到的 mimeType
 * 返回原始字节数组和从 data URI 提取的 mimeType（如果有）
 */
async function base64ToByteArray(base64: string): Promise<{
  byteArray: Uint8Array;
  detectedMimeType: string;
}> {
  // 如果是 SVG，特殊处理
  if (base64.startsWith('<svg')) {
    const svgString = base64;
    const encoder = new TextEncoder();
    return {
      byteArray: encoder.encode(svgString),
      detectedMimeType: 'image/svg+xml',
    };
  }

  // 提取 base64 数据和 mimeType
  let data = base64;
  let mimeType = 'image/png'; // 默认

  if (base64.startsWith('data:')) {
    const match = base64.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      mimeType = match[1]; // 从 data URI 提取的 mimeType（可能不准确）
      data = match[2];
    }
  }

  // 解码 base64 → Uint8Array
  const byteCharacters = atob(data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);

  return {
    byteArray,
    detectedMimeType: mimeType,
  };
}

/**
 * 将 base64 转换为 Blob（保留用于兼容性）
 * @deprecated 使用 base64ToByteArray 代替，以便更好地控制 mimeType
 */
async function base64ToBlob(base64: string): Promise<Blob> {
  const { byteArray, detectedMimeType } = await base64ToByteArray(base64);
  return new Blob([byteArray as unknown as BlobPart], { type: detectedMimeType });
}

/**
 * 检查 avatars bucket 是否存在
 */
export async function checkAvatarsBucket(): Promise<boolean> {
  try {
    const { data } = await supabase.storage.listBuckets();
    const exists = data?.some(bucket => bucket.name === BUCKET_NAME) ?? false;
    console.log(`📦 Avatars bucket ${exists ? '存在' : '不存在'}`);
    return exists;
  } catch (error) {
    console.error('❌ 检查 bucket 失败:', error);
    return false;
  }
}

/**
 * 创建 avatars bucket（如果不存在）
 */
export async function createAvatarsBucketIfNotExists(): Promise<void> {
  const exists = await checkAvatarsBucket();

  if (!exists) {
    console.log('📦 创建 avatars bucket...');
    // 注意：需要在 Supabase 后端手动创建 bucket，或使用 RPC
    console.warn('⚠️ 请在 Supabase 后端手动创建 avatars bucket');
    console.warn('💡 或运行 SQL: INSERT INTO storage.buckets (id, name) VALUES (\'avatars\', \'avatars\')');
  }
}
