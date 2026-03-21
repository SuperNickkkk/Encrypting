/**
 * 基于用户照片的AI头像编辑服务
 *
 * 功能：
 * - 使用用户真实照片作为参考
 * - 通过DALL-E图像编辑API转换为卡通头像
 * - 保持用户特征的同时进行卡通化
 */

import type { AvatarGenerationRequest, AvatarGenerationResult, AvatarStyle, ZootopiaFeatures } from '@/types/user';
import { getDefaultAvatar } from './user-utils';

// ============================================================================
// API配置
// ============================================================================

const API_BASE_URL = 'https://api.chatanywhere.tech/v1';
const API_KEY = 'sk-fBg4CaWMVkd1pLQnKbvoBIfkQlVVBOMV6TEzZ27Rk6YgBcSL';

// ============================================================================
// 疯狂动物城风格提示词模板（详细描述）
// ============================================================================

/**
 * 兴趣爱好映射到视觉元素
 * 根据用户选择的兴趣，在头像中添加相关元素
 */
function getInterestElements(preferences: string[] = []): string {
  if (preferences.length === 0) return '';

  const interestMap: Record<string, string> = {
    '🦖 恐龙': 'subtle dinosaur pattern on clothing or a small dinosaur badge/accessory',
    '🚀 太空': 'sparkling stars or rocket ship pattern on clothing, cosmic background elements',
    '🎨 艺术': 'colorful paint splashes or artist palette accessories, creative and artistic vibe',
    '⚽ 运动': 'sporty accessories like a wristband, small ball, or athletic wear elements',
    '🐾 动物': 'cute animal patterns or paw prints on clothing, animal-themed accessories',
    '🎵 音乐': 'musical note symbols, small instrument accessories, or music-themed decorations',
    '📖 阅读': 'book pattern or small book accessory, intelligent and scholarly look',
    '🎮 游戏': 'subtle game controller pattern or pixel art elements, fun gaming vibe',
    // 兼容没有emoji的版本
    '恐龙': 'subtle dinosaur pattern on clothing or a small dinosaur badge/accessory',
    '太空': 'sparkling stars or rocket ship pattern on clothing, cosmic background elements',
    '艺术': 'colorful paint splashes or artist palette accessories, creative and artistic vibe',
    '运动': 'sporty accessories like a wristband, small ball, or athletic wear elements',
    '动物': 'cute animal patterns or paw prints on clothing, animal-themed accessories',
    '音乐': 'musical note symbols, small instrument accessories, or music-themed decorations',
    '阅读': 'book pattern or small book accessory, intelligent and scholarly look',
    '游戏': 'subtle game controller pattern or pixel art elements, fun gaming vibe',
  };

  // 选择前2个兴趣（避免过多元素）
  const selectedElements = preferences
    .slice(0, 2)
    .map(pref => interestMap[pref])
    .filter(Boolean)
    .join(', ');

  return selectedElements ? ` Incorporate ${selectedElements} into the design in a subtle, child-friendly way.` : '';
}

/**
 * 构建图像编辑提示词
 */
function buildImageEditPrompt(features: ZootopiaFeatures, style: AvatarStyle, preferences?: string[]): string {
  // 基础转换指令
  let prompt = 'Transform this photo into a Disney Zootopia style cartoon avatar. ';

  // 添加角色特征
  const ageGroup = features.age <= 5 ? 'adorable young' : features.age <= 8 ? 'cute' : 'confident';
  const genderText = features.gender === 'male' ? 'boy' : features.gender === 'female' ? 'girl' : 'child';

  prompt += `Create a ${ageGroup} ${features.age}-year-old ${genderText} character. `;

  // 风格特定提示
  const stylePrompts: Record<AvatarStyle, string> = {
    'zootopia-cute': 'Make it look like Judy Hopps from Zootopia - adorable bunny inspired with big expressive eyes, warm friendly smile, rounded features. Use soft pastel colors.',
    'zootopia-cool': 'Make it look like Nick Wilde from Zootopia - sleek fox inspired with a charming confident smile, stylish details, cool expression.',
    'zootopia-professional': 'Make it look like Chief Bogo from Zootopia - strong and reliable buffalo character, serious but kind expression, professional posture.',
    'zootopia-artistic': 'Make it look like Gazelle from Zootopia - elegant and graceful character with glamorous style, beautiful features, sparkling details.',
    'zootopia-sporty': 'Make it look like Flash from Zootopia - energetic cheetah character, dynamic pose, athletic build, friendly competitive expression.',
  };

  prompt += stylePrompts[style];

  // 添加兴趣元素（基于用户选择的兴趣爱好）
  const interestElements = getInterestElements(preferences);
  if (interestElements) {
    prompt += ` ${interestElements}`;
  }

  // 添加特征描述
  if (features.hairColor) {
    const hairColors: Record<string, string> = {
      black: 'glossy black hair',
      brown: 'warm brown hair',
      blonde: 'golden blonde hair',
      red: 'vibrant red hair',
      gray: 'silver gray hair',
      other: 'unique hair color',
    };
    prompt += ` The character has ${hairColors[features.hairColor]}.`;
  }

  if (features.hairStyle) {
    const hairStyles: Record<string, string> = {
      short: 'stylish short haircut that frames the face',
      long: 'long flowing hair with natural movement',
      curly: 'bouncy curly hair with lots of volume and personality',
      ponytail: 'playful ponytail hairstyle',
      bald: 'smooth bald head with confident expression',
      other: 'unique and distinctive hairstyle',
    };
    prompt += ` The hairstyle is ${hairStyles[features.hairStyle]}.`;
  }

  if (features.hasGlasses) {
    prompt += ' The character wears fashionable, cute round-rimmed glasses that add charm.';
  }

  if (features.hasHat) {
    prompt += ' The character wears a colorful, fun baseball cap or beanie hat.';
  }

  if (features.expression) {
    const expressions: Record<string, string> = {
      friendly: 'warm, friendly smile with kind sparkling eyes, approachable and sweet expression',
      confident: 'confident, self-assured smile with bright determined eyes, self-assured expression',
      shy: 'sweet, shy smile with gentle downcast eyes, innocent and timid expression',
      energetic: 'excited, energetic expression with wide sparkling eyes full of joy and enthusiasm',
      calm: 'calm, peaceful expression with soft serene eyes, relaxed and content expression',
    };
    prompt += ` The character has a ${expressions[features.expression]}.`;
  }

  // 质量要求
  prompt += ' Professional illustration quality, vibrant colors, clean simple background (solid light blue or pink gradient). Highly detailed, suitable for children\'s app profile picture.';

  return prompt;
}

// ============================================================================
// 图像编辑API调用（DALL-E 2 Edits）
// ============================================================================

/**
 * 调用DALL-E图像编辑API
 * 注意：ChatAnywhere可能不支持edits端点，我们需要测试
 */
async function callDallEEdits(
  imageDataUrl: string,
  prompt: string
): Promise<string> {
  console.log('🎨 尝试调用DALL-E图像编辑API...');
  console.log('📝 提示词:', prompt);

  try {
    // 首先尝试使用edits端点
    const formData = new FormData();

    // 添加原始图片
    const imageBlob = await dataUrlToBlob(imageDataUrl);
    formData.append('image', imageBlob, 'photo.png');

    // 添加提示词
    formData.append('prompt', prompt);

    // 添加尺寸
    formData.append('size', '1024x1024');
    formData.append('n', '1');

    const response = await fetch(`${API_BASE_URL}/images/edits`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
      },
      body: formData,
    });

    if (response.ok) {
      const data = await response.json();
      const imageUrl = data.data[0].url;
      console.log('✅ DALL-E编辑成功:', imageUrl);
      return imageUrl;
    }

    // 如果edits端点不支持，回退到generations
    console.warn('⚠️ Edits端点不可用，使用Generations端点...');
    throw new Error('Edits endpoint not available');
  } catch (error) {
    console.error('❌ DALL-E编辑失败:', error);
    throw error;
  }
}

/**
 * 将Data URL转换为Blob
 */
async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return await response.blob();
}

// ============================================================================
// 主生成函数（基于照片）
// ============================================================================

/**
 * 生成头像（基于真实照片）
 */
export async function generateAvatarWithPhoto(
  request: AvatarGenerationRequest & { photoDataUrl: string }
): Promise<AvatarGenerationResult> {
  const { photoDataUrl, features, style, preferences } = request;

  try {
    // 方案1: 尝试使用图像编辑API
    const prompt = buildImageEditPrompt(features, style, preferences);

    try {
      const imageUrl = await callDallEEdits(photoDataUrl, prompt);
      const base64 = await downloadImageAsBase64(imageUrl);

      return {
        avatar: base64,
        prompt,
        isFallback: false,
      };
    } catch (editsError) {
      // 方案2: 如果edits不支持，使用详细的generations提示词
      console.warn('⚠️ 回退到Generations方案...');

      const detailedPrompt = buildDetailedPromptFromPhoto(photoDataUrl, features, style, preferences);
      const imageUrl = await callDallEGenerations(detailedPrompt);
      const base64 = await downloadImageAsBase64(imageUrl);

      return {
        avatar: base64,
        prompt: detailedPrompt,
        isFallback: true,
      };
    }
  } catch (error) {
    console.error('❌ AI头像生成失败:', error);

    // 降级：使用默认头像
    const defaultAvatar = getDefaultAvatar(features.gender);
    return {
      avatar: defaultAvatar,
      prompt: undefined,
      isFallback: true,
    };
  }
}

/**
 * 构建详细的生成提示词（基于照片描述）
 */
function buildDetailedPromptFromPhoto(
  photoDataUrl: string,
  features: ZootopiaFeatures,
  style: AvatarStyle,
  preferences?: string[]
): string {
  // 基础描述
  let prompt = 'Create a Disney Zootopia style cartoon avatar based on a real child\'s photo. ';

  // 添加详细特征
  prompt += `The character is a ${features.age}-year-old ${features.gender === 'male' ? 'boy' : 'girl'}. `;

  if (features.hairColor) {
    const hairColors: Record<string, string> = {
      black: 'glossy black',
      brown: 'warm brown',
      blonde: 'golden blonde',
      red: 'vibrant red',
      gray: 'silver gray',
      other: 'unique',
    };
    prompt += `They have ${hairColors[features.hairColor]} hair. `;
  }

  if (features.hairStyle) {
    const hairStyles: Record<string, string> = {
      short: 'stylish short haircut',
      long: 'long flowing hair',
      curly: 'bouncy curly hair with lots of volume',
      ponytail: 'playful ponytail',
      bald: 'smooth bald head',
      other: 'unique hairstyle',
    };
    prompt += `Their hair is ${hairStyles[features.hairStyle]}. `;
  }

  if (features.hasGlasses) {
    prompt += 'They wear fashionable round-rimmed glasses. ';
  }

  if (features.expression) {
    const expressions: Record<string, string> = {
      friendly: 'warm, friendly smile with kind eyes',
      confident: 'confident, self-assured smile with bright eyes',
      shy: 'sweet, shy smile with gentle eyes',
      energetic: 'excited, energetic expression with sparkling eyes',
      calm: 'calm, peaceful expression with soft eyes',
    };
    prompt += `They have a ${expressions[features.expression]}. `;
  }

  // 风格
  const stylePrompts: Record<AvatarStyle, string> = {
    'zootopia-cute': 'Make it inspired by Judy Hopps (bunny) - cute, big expressive eyes, warm friendly smile, rounded chibi proportions.',
    'zootopia-cool': 'Make it inspired by Nick Wilde (fox) - sleek, charming, confident smile, stylish details.',
    'zootopia-professional': 'Make it inspired by Chief Bogo (buffalo) - strong, reliable, professional appearance.',
    'zootopia-artistic': 'Make it inspired by Gazelle (gazelle) - elegant, graceful, glamorous style.',
    'zootopia-sporty': 'Make it inspired by Flash (cheetah) - energetic, dynamic pose, athletic build.',
  };

  prompt += stylePrompts[style];

  // 添加兴趣元素（基于用户选择的兴趣爱好）
  const interestElements = getInterestElements(preferences);
  if (interestElements) {
    prompt += ` ${interestElements}`;
  }

  // 质量要求
  prompt += ' Professional illustration quality, vibrant colors, clean simple background. High detail, suitable for profile picture.';

  return prompt;
}

/**
 * 延时函数（用于重试）
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 单次 API 调用（不包含重试逻辑）
 */
async function callDallEOnce(
  prompt: string,
  model: 'dall-e-3' | 'dall-e-2' | 'gpt-image-1' | 'gpt-image-1.5' | 'gpt-4o' | 'gpt-image-1-mini'
): Promise<string> {
  console.log('🎨 调用图像生成API...');
  console.log('📝 模型:', model);
  console.log('📝 提示词长度:', prompt.length, '字符');
  console.log('📝 提示词（前200字符）:', prompt.substring(0, 200));
  console.log('📝 提示词（后100字符）:', prompt.substring(Math.max(0, prompt.length - 100)));

  // 请求参数：response_format: 'b64_json' 确保 dall-e-2 返回 base64 而不是 URL
  const requestBody: any = {
    model,
    prompt,
    n: 1,
    size: '1024x1024',
  };

  // dall-e-2 和 dall-e-3 支持 response_format 参数
  if (model === 'dall-e-2' || model === 'dall-e-3') {
    requestBody.response_format = 'b64_json';
    console.log('📋 已设置 response_format: b64_json');
  }

  const response = await fetch(`${API_BASE_URL}/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  console.log('📦 API完整响应:', JSON.stringify(data, null, 2));
  console.log('🔍 data.data:', data.data);
  console.log('🔍 data.data[0]:', data.data?.[0]);

  // 检查响应格式：优先使用 b64_json（避免 CORS 问题）
  if (data.data[0].b64_json) {
    console.log('✅ 检测到 b64_json 格式，直接返回 base64 数据');
    return `data:image/png;base64,${data.data[0].b64_json}`;
  } else if (data.data[0].url) {
    console.log('⚠️ 检测到 url 格式（可能有 CORS 问题），尝试下载...');
    // URL 格式可能有 CORS 问题，但我们尽力而为
    return data.data[0].url;
  } else {
    throw new Error('API响应格式不正确：缺少 url 或 b64_json 字段');
  }
}

/**
 * 调用DALL-E Generations API（带重试和多模型降级）
 * 策略：重试当前模型 -> 降级到 dall-e-2 -> 降级到 dall-e-3
 */
async function callDallEGenerations(
  prompt: string,
  preferredModel: 'dall-e-3' | 'dall-e-2' | 'gpt-image-1' | 'gpt-image-1.5' | 'gpt-4o' | 'gpt-image-1-mini' = 'gpt-image-1-mini'
): Promise<string> {
  // 模型降级顺序：首选模型 -> dall-e-2（最稳定） -> dall-e-3
  const modelsToTry: Array<typeof preferredModel> = [
    preferredModel,
    'dall-e-2',
    'dall-e-3'
  ].filter((m, i, arr) => arr.indexOf(m) === i) as Array<typeof preferredModel>; // 去重

  const maxRetries = 2; // 每个模型最多重试次数

  for (const model of modelsToTry) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 尝试 ${model} (第 ${attempt}/${maxRetries} 次)`);

        const result = await callDallEOnce(prompt, model);
        console.log(`✅ ${model} 生成成功！`);
        return result;

      } catch (error) {
        const isLastAttempt = attempt === maxRetries;
        const isLastModel = model === modelsToTry[modelsToTry.length - 1];

        console.error(`❌ ${model} 第 ${attempt} 次失败:`, error);

        // 解析错误信息
        const errorStr = error instanceof Error ? error.message : String(error);
        const is5xxError = errorStr.includes('502') || errorStr.includes('503') || errorStr.includes('504');
        const isNetworkError = errorStr.includes('fetch') || errorStr.includes('network');

        // 如果是网络错误或 5xx 错误，重试
        if (is5xxError || isNetworkError) {
          if (!isLastAttempt) {
            const waitTime = attempt * 2000; // 2秒、4秒递增等待
            console.log(`⏳ 等待 ${waitTime}ms 后重试...`);
            await delay(waitTime);
            continue;
          }
        }

        // 如果是最后一次尝试或最后一个模型，放弃
        if (isLastAttempt && isLastModel) {
          throw error;
        }

        // 否则尝试下一个模型
        console.log(`🔄 切换到下一个模型...`);
        break;
      }
    }
  }

  throw new Error('所有模型尝试失败');
}

/**
 * 下载图片并转为Base64
 */
async function downloadImageAsBase64(url: string): Promise<string> {
  // 如果已经是 base64 data URI，直接返回
  if (url.startsWith('data:image/')) {
    console.log('✅ 已经是 base64 格式，直接返回');
    return url;
  }

  console.log('📥 下载图片...');

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`图片下载失败: ${response.status}`);
  }

  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// ============================================================================
// 导出主函数（兼容原有接口）
// ============================================================================

export async function generateAvatarWithFeatures(
  request: AvatarGenerationRequest
): Promise<AvatarGenerationResult> {
  // 如果有照片，使用基于照片的生成
  if (request.photoDataUrl) {
    return generateAvatarWithPhoto({
      ...request,
      photoDataUrl: request.photoDataUrl,
    });
  }

  // 如果没有照片，使用原有的逻辑
  const { features, style, preferences } = request;
  const prompt = buildDetailedPromptFromPhoto('', features, style, preferences);

  try {
    const imageUrl = await callDallEGenerations(prompt);
    const base64 = await downloadImageAsBase64(imageUrl);

    return {
      avatar: base64,
      prompt,
      isFallback: false,
    };
  } catch (error) {
    console.error('❌ AI头像生成失败:', error);
    const defaultAvatar = getDefaultAvatar(features.gender);
    return {
      avatar: defaultAvatar,
      prompt: undefined,
      isFallback: true,
    };
  }
}

/**
 * 仅生成提示词（用于预览）
 */
export function generateAvatarPromptOnly(
  features: ZootopiaFeatures,
  style: AvatarStyle,
  preferences?: string[]
): string {
  return buildImageEditPrompt(features, style, preferences);
}
