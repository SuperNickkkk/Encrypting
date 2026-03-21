/**
 * 图片压缩工具
 *
 * 用于压缩头像数据以节省存储空间
 * - 目标：将头像压缩到 50KB 以下
 * - 方法：使用 Canvas 重新调整尺寸并降低 JPEG 质量
 */

/**
 * 压缩头像图片
 * @param base64Data - 原始 base64 图片数据
 * @param maxSize - 最大尺寸（宽或高），默认 512px
 * @param quality - JPEG 质量（0-1），默认 0.85
 * @returns 压缩后的 base64 图片数据
 */
export async function compressAvatar(
  base64Data: string,
  maxSize: number = 512,
  quality: number = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    // 如果是 SVG，直接返回（不压缩）
    if (base64Data.startsWith('<svg') || base64Data.startsWith('data:image/svg')) {
      resolve(base64Data);
      return;
    }

    // 提取 MIME 类型和 base64 数据
    let mime = 'image/jpeg';
    let data = base64Data;

    if (base64Data.startsWith('data:')) {
      const match = base64Data.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mime = match[1];
        data = match[2];
      }
    }

    // 创建 Image 对象
    const img = new Image();
    img.onload = () => {
      try {
        // 计算新尺寸（保持宽高比）
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        // 创建 Canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        // 绘制图片
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // 转换为压缩后的 JPEG
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);

        // 计算压缩率
        const originalSize = base64Data.length;
        const compressedSize = compressedDataUrl.length;
        const compressionRatio = ((1 - compressedSize / originalSize) * 100).toFixed(1);

        console.log(`🗜️ Compressed avatar: ${(originalSize / 1024).toFixed(1)} KB → ${(compressedSize / 1024).toFixed(1)} KB (${compressionRatio}% reduction)`);

        resolve(compressedDataUrl);
      } catch (error) {
        console.error('❌ Error compressing avatar:', error);
        reject(error);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    img.src = base64Data;
  });
}

/**
 * 获取图片尺寸（无需加载到 DOM）
 * @param base64Data - base64 图片数据
 * @returns { width, height }
 */
export function getImageSize(base64Data: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    if (base64Data.startsWith('<svg') || base64Data.startsWith('data:image/svg')) {
      // SVG 默认返回标准尺寸
      resolve({ width: 512, height: 512 });
      return;
    }

    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    img.src = base64Data;
  });
}

/**
 * 智能压缩头像（自动调整质量直到达到目标大小）
 * @param base64Data - 原始 base64 图片数据
 * @param targetSizeKB - 目标大小（KB），默认 50KB
 * @returns 压缩后的 base64 图片数据
 */
export async function smartCompressAvatar(
  base64Data: string,
  targetSizeKB: number = 50
): Promise<string> {
  const targetBytes = targetSizeKB * 1024;
  let quality = 0.9;
  let result = base64Data;
  let iterations = 0;
  const maxIterations = 10;

  // 如果已经小于目标大小，直接返回
  if (base64Data.length <= targetBytes) {
    console.log(`✅ Avatar already small enough: ${(base64Data.length / 1024).toFixed(1)} KB`);
    return base64Data;
  }

  console.log(`🎯 Compressing avatar to target: ${targetSizeKB} KB...`);

  while (result.length > targetBytes && iterations < maxIterations && quality > 0.5) {
    result = await compressAvatar(base64Data, 512, quality);
    quality -= 0.05;
    iterations++;
  }

  console.log(`✅ Smart compression complete: ${(result.length / 1024).toFixed(1)} KB (quality: ${(quality + 0.05).toFixed(2)})`);

  return result;
}

/**
 * 批量压缩多个头像
 * @param base64Array - base64 图片数组
 * @param targetSizeKB - 目标大小（KB）
 * @returns 压缩后的数组
 */
export async function batchCompressAvatars(
  base64Array: string[],
  targetSizeKB: number = 50
): Promise<string[]> {
  console.log(`🗜️ Batch compressing ${base64Array.length} avatars...`);

  const results = await Promise.all(
    base64Array.map(async (avatar, index) => {
      try {
        const compressed = await smartCompressAvatar(avatar, targetSizeKB);
        console.log(`  [${index + 1}/${base64Array.length}] ${(avatar.length / 1024).toFixed(1)} KB → ${(compressed.length / 1024).toFixed(1)} KB`);
        return compressed;
      } catch (error) {
        console.error(`  ❌ Failed to compress avatar ${index + 1}:`, error);
        return avatar; // 返回原始数据
      }
    })
  );

  const totalOriginal = base64Array.reduce((sum, a) => sum + a.length, 0);
  const totalCompressed = results.reduce((sum, a) => sum + a.length, 0);
  const totalReduction = ((1 - totalCompressed / totalOriginal) * 100).toFixed(1);

  console.log(`✅ Batch compression complete: ${(totalOriginal / 1024).toFixed(1)} KB → ${(totalCompressed / 1024).toFixed(1)} KB (${totalReduction}% reduction)`);

  return results;
}
