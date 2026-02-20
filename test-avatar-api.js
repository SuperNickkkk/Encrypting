/**
 * 头像 API 独立测试脚本
 * 
 * 使用方法：
 * node test-avatar-api.js
 */

const API_BASE_URL = 'https://api.chatanywhere.tech/v1';
const API_KEY = 'sk-fBg4CaWMVkd1pLQnKbvoBIfkQlVVBOMV6TEzZ27Rk6YgBcSL';

// ============================================================================
// 测试 1：生成提示词
// ============================================================================

function buildTestPrompt() {
  console.log('\n🎨 测试 1：生成提示词\n' + '='.repeat(60));
  
  const features = {
    gender: 'male',
    age: 6,
    hairColor: 'black',
    hairStyle: 'short',
    hasGlasses: true,
    expression: 'friendly'
  };
  
  const style = 'zootopia-cute';
  
  // 构建提示词
  let prompt = 'Transform this photo into a Disney Zootopia style cartoon avatar. ';
  
  const ageGroup = features.age <= 5 ? 'adorable young' : features.age <= 8 ? 'cute' : 'confident';
  const genderText = features.gender === 'male' ? 'boy' : 'girl';
  
  prompt += `Create a ${ageGroup} ${features.age}-year-old ${genderText} character. `;
  
  const stylePrompts = {
    'zootopia-cute': 'Make it look like Judy Hopps from Zootopia - adorable bunny inspired with big expressive eyes, warm friendly smile, rounded features. Use soft pastel colors.',
    'zootopia-cool': 'Make it look like Nick Wilde from Zootopia - sleek fox inspired with a charming confident smile, stylish details, cool expression.',
  };
  
  prompt += stylePrompts[style];
  
  if (features.hairColor) {
    const hairColors = {
      black: 'Keep the black hair',
      brown: 'Keep the brown hair',
      blonde: 'Keep the blonde hair',
    };
    prompt += ` ${hairColors[features.hairColor]}.`;
  }
  
  if (features.hairStyle) {
    const hairStyles = {
      short: 'short hairstyle',
      long: 'long flowing hair',
      curly: 'bouncy curly hair',
    };
    prompt += ` Make the hair ${hairStyles[features.hairStyle]}.`;
  }
  
  if (features.hasGlasses) {
    prompt += ' Add fashionable round glasses.';
  }
  
  if (features.expression) {
    const expressions = {
      friendly: 'warm friendly smile, kind eyes',
      confident: 'confident smile, bright eyes',
      energetic: 'excited energetic expression, sparkling eyes',
    };
    prompt += ` The character should have a ${expressions[features.expression]}.`;
  }
  
  prompt += ' Professional illustration quality, vibrant colors, clean simple background (solid light blue or pink gradient). Highly detailed, suitable for children\'s app profile picture.';
  
  console.log('\n📝 特征配置：');
  console.log(JSON.stringify(features, null, 2));
  
  console.log('\n🎭 选择风格：', style);
  
  console.log('\n✅ 生成的提示词：');
  console.log('-'.repeat(60));
  console.log(prompt);
  console.log('-'.repeat(60));
  console.log('\n📊 提示词长度：', prompt.length, '字符');
  
  return prompt;
}

// ============================================================================
// 测试 2：测试 API 连接
// ============================================================================

async function testAPIConnection() {
  console.log('\n\n🔌 测试 2：API 连接测试\n' + '='.repeat(60));
  
  try {
    console.log('📡 正在连接到：', API_BASE_URL);
    console.log('🔑 API Key：', API_KEY.substring(0, 20) + '...');
    
    // 测试 models 端点
    console.log('\n📝 步骤 1：获取可用模型列表...');
    const response = await fetch(`${API_BASE_URL}/models`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
      },
    });
    
    console.log('📊 响应状态：', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API 连接成功！');
      console.log('📊 可用模型数量：', data.data?.length || 0);
      
      if (data.data && data.data.length > 0) {
        console.log('\n📋 图像相关模型：');
        const imageModels = data.data.filter(m => 
          m.id.includes('dall-e') || 
          m.id.includes('image') ||
          m.id.includes('gpt-image')
        );
        
        if (imageModels.length > 0) {
          imageModels.forEach(model => {
            console.log('  -', model.id);
          });
        } else {
          console.log('  ⚠️ 未找到图像生成模型');
          console.log('  💡 显示前 10 个模型：');
          data.data.slice(0, 10).forEach(model => {
            console.log('  -', model.id);
          });
        }
      }
      
      return true;
    } else {
      const errorText = await response.text();
      console.error('❌ API 连接失败');
      console.error('错误代码：', response.status);
      console.error('错误信息：', errorText);
      return false;
    }
  } catch (error) {
    console.error('❌ 网络错误：', error.message);
    console.error('\n可能的原因：');
    console.error('  1. 网络连接问题');
    console.error('  2. API 服务不可用');
    console.error('  3. API 密钥无效');
    return false;
  }
}

// ============================================================================
// 测试 3：测试图像生成 API
// ============================================================================

async function testImageGeneration(prompt) {
  console.log('\n\n🎨 测试 3：图像生成 API 调用\n' + '='.repeat(60));
  
  const models = ['gpt-image-1.5', 'gpt-image-1', 'dall-e-3', 'dall-e-2'];
  
  for (const model of models) {
    console.log(`\n📝 测试模型：${model}`);
    console.log('-'.repeat(60));
    
    try {
      console.log('🚀 正在调用 API...');
      const startTime = Date.now();
      
      const response = await fetch(`${API_BASE_URL}/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: model,
          prompt: prompt,
          n: 1,
          size: '1024x1024',
          quality: 'hd',
        }),
      });
      
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      
      console.log('📊 响应状态：', response.status, response.statusText);
      console.log('⏱️  响应时间：', duration, '秒');
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ 生成成功！');
        
        if (data.data && data.data[0]) {
          const imageUrl = data.data[0].url;
          console.log('🖼️  图片 URL：', imageUrl.substring(0, 100) + '...');
          console.log('📏 URL 长度：', imageUrl.length, '字符');
          
          // 如果是 base64，显示大小
          if (imageUrl.startsWith('data:image')) {
            const sizeKB = (imageUrl.length * 0.75 / 1024).toFixed(2);
            console.log('💾 图片大小：约', sizeKB, 'KB');
          }
          
          console.log('\n✨ 测试结果：成功！');
          console.log('💡 建议：使用此模型 ->', model);
          return { success: true, model, imageUrl };
        }
      } else {
        const errorText = await response.text();
        console.error('❌ 生成失败');
        console.error('错误代码：', response.status);
        console.error('错误信息：', errorText.substring(0, 200));
        
        // 解析错误原因
        if (response.status === 404) {
          console.error('💡 此模型可能不支持');
        } else if (response.status === 401) {
          console.error('💡 API 密钥无效');
        } else if (response.status === 429) {
          console.error('💡 API 调用次数超限');
        } else if (response.status === 402) {
          console.error('💡 账户余额不足');
        }
      }
    } catch (error) {
      console.error('❌ 请求失败：', error.message);
    }
  }
  
  console.log('\n⚠️ 所有模型测试完成，未找到可用的图像生成模型');
  return { success: false };
}

// ============================================================================
// 主测试流程
// ============================================================================

async function runAllTests() {
  console.log('\n' + '='.repeat(60));
  console.log('🧪 头像生成 API 完整测试');
  console.log('='.repeat(60));
  
  // 测试 1：生成提示词
  const prompt = buildTestPrompt();
  
  // 测试 2：API 连接
  const connectionOK = await testAPIConnection();
  
  if (!connectionOK) {
    console.log('\n⚠️ API 连接失败，跳过图像生成测试');
    console.log('\n建议检查：');
    console.log('  1. 网络连接是否正常');
    console.log('  2. API 密钥是否有效');
    console.log('  3. API 服务是否在线');
    return;
  }
  
  // 测试 3：图像生成
  const result = await testImageGeneration(prompt);
  
  // 总结
  console.log('\n\n' + '='.repeat(60));
  console.log('📊 测试总结');
  console.log('='.repeat(60));
  
  console.log('\n✅ 提示词生成：成功');
  console.log(connectionOK ? '✅ API 连接：成功' : '❌ API 连接：失败');
  console.log(result.success ? `✅ 图像生成：成功（模型：${result.model}）` : '❌ 图像生成：失败');
  
  if (result.success) {
    console.log('\n🎉 恭喜！所有测试通过！');
    console.log('💡 你可以在项目中正常使用 AI 头像生成功能。');
    console.log('📝 建议使用的模型：', result.model);
  } else {
    console.log('\n⚠️ 图像生成功能不可用');
    console.log('💡 建议使用默认 SVG 头像作为降级方案');
    console.log('📖 查看 AVATAR-DEBUG-GUIDE.md 了解更多解决方案');
  }
  
  console.log('\n' + '='.repeat(60));
}

// 运行测试
runAllTests().catch(error => {
  console.error('\n❌ 测试过程发生错误：', error);
  process.exit(1);
});
