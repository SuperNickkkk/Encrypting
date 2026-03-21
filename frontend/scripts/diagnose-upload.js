/**
 * 诊断 Supabase Storage 上传问题
 * 用于捕获和分析实际发送的 HTTP 请求
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// 从 .env.local 读取配置
const envPath = path.join(__dirname, '../.env.local');
let supabaseUrl, supabaseAnonKey;

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const urlMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/);
  const keyMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.+)/);

  if (urlMatch) supabaseUrl = urlMatch[1].trim();
  if (keyMatch) supabaseAnonKey = keyMatch[1].trim();
}

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ 无法读取 Supabase 配置');
  process.exit(1);
}

// 创建测试图片（一个简单的 1x1 PNG）
function createTestPNG() {
  const PNG = Buffer.from([
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
    0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk start
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, // 1x1 dimensions
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
    0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,
    0x54, 0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
    0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xDD, 0x8D,
    0xB4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E,
    0x44, 0xAE, 0x42, 0x60, 0x82
  ]);
  return PNG;
}

// 创建测试 JPEG
function createTestJPEG() {
  const JPEG = Buffer.from([
    0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46,
    0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0xFF, 0xDB, 0x00, 0x43, 0x00, 0x03, 0x02, 0x02, 0x03, 0x02,
    0x02, 0x03, 0x03, 0x03, 0x03, 0x04, 0x03, 0x03, 0x04, 0x05,
    0x08, 0x05, 0x05, 0x04, 0x04, 0x05, 0x0A, 0x07, 0x07, 0x06,
    0x08, 0x0C, 0x0C, 0x0C, 0x0B, 0x0A, 0x0B, 0x0B, 0x0D, 0x0E,
    0x12, 0x10, 0x0D, 0x0E, 0x11, 0x0E, 0x0B, 0x0B, 0x10, 0x16,
    0x10, 0x11, 0x13, 0x14, 0x15, 0x15, 0x15, 0x0C, 0x0F, 0x17,
    0x18, 0x16, 0x14, 0x18, 0x12, 0x14, 0x15, 0x14, 0xFF, 0xC0,
    0x00, 0x0B, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11,
    0x00, 0xFF, 0xC4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x0A, 0xFF, 0xC4, 0x00, 0x14, 0x10, 0x01, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0xDA, 0x00, 0x08, 0x01,
    0x01, 0x00, 0x00, 0x3F, 0x00, 0x37, 0xFF, 0xD9
  ]);
  return JPEG;
}

// 拦截 fetch 请求
let interceptedRequests = [];
const originalFetch = global.fetch;

async function diagnoseUpload(fileName, buffer, expectedMimeType) {
  console.log('\n' + '='.repeat(80));
  console.log(`📝 测试上传: ${fileName}`);
  console.log(`   期望 MIME 类型: ${expectedMimeType}`);
  console.log(`   文件大小: ${buffer.length} bytes`);
  console.log('='.repeat(80));

  // 创建 Supabase 客户端（带全局 headers）
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    },
  });

  // 清空之前的拦截
  interceptedRequests = [];

  // 拦截 fetch
  global.fetch = async function(url, options) {
    const requestData = {
      url,
      method: options?.method,
      headers: options?.headers,
      contentType: options?.headers?.['Content-Type'] || options?.headers?.['content-type'],
      body: options?.body,
      bodyLength: options?.body?.length || 0,
    };

    // 尝试解析 body（如果是 multipart/form-data）
    if (requestData.contentType?.includes('multipart/form-data')) {
      const boundary = requestData.contentType.match(/boundary=([^;]+)/)?.[1];
      if (boundary) {
        requestData.boundary = boundary;
        requestData.bodyPreview = options.body.toString().substring(0, 500);
      }
    }

    interceptedRequests.push(requestData);
    console.log('\n📡 [FETCH INTERCEPT]');
    console.log(`   URL: ${url}`);
    console.log(`   Method: ${requestData.method}`);
    console.log(`   Content-Type: ${requestData.contentType}`);
    if (requestData.boundary) {
      console.log(`   Boundary: ${requestData.boundary}`);
    }

    const response = await originalFetch(url, options);
    return response;
  };

  try {
    const blob = new Blob([buffer], { type: expectedMimeType });

    console.log('\n🔍 Blob 信息:');
    console.log(`   type: ${blob.type}`);
    console.log(`   size: ${blob.size}`);

    const testPath = `test-upload/${fileName}`;

    const uploadOptions = {
      contentType: expectedMimeType,
      upsert: true,
      cacheControl: '3600',
    };

    console.log('\n📤 上传选项:', uploadOptions);

    const startTime = Date.now();
    const { data, error } = await supabase.storage
      .from('avatars')
      .upload(testPath, blob, uploadOptions);

    const duration = Date.now() - startTime;

    console.log(`\n⏱️  请求耗时: ${duration}ms`);

    if (error) {
      console.error('\n❌ 上传失败:', error.message);
      console.error('   完整错误:', JSON.stringify(error, null, 2));
      return false;
    }

    console.log('\n✅ 上传成功');
    console.log('   返回数据:', JSON.stringify(data, null, 2));

    // 分析拦截的请求
    console.log('\n📊 拦截到的 HTTP 请求分析:');
    interceptedRequests.forEach((req, index) => {
      console.log(`\n   请求 #${index + 1}:`);
      console.log(`   - URL: ${req.url}`);
      console.log(`   - Method: ${req.method}`);
      console.log(`   - Content-Type Header: ${req.contentType}`);

      if (req.boundary) {
        console.log(`   - Multipart Boundary: ${req.boundary}`);
        console.log(`   - Body Preview (first 500 chars):`);
        console.log(req.bodyPreview.split('\n').map(line => '     ' + line).join('\n'));
      }

      // 检查是否正确设置了 Content-Type
      const hasCorrectContentType = req.bodyPreview?.includes(`Content-Type: ${expectedMimeType}`);
      console.log(`   - 包含正确的 Content-Type: ${hasCorrectContentType ? '✅ 是' : '❌ 否'}`);
    });

    // 验证上传的文件
    console.log('\n🔍 验证上传的文件元数据...');
    const { data: fileData, error: metadataError } = await supabase.storage
      .from('avatars')
      .getPublicUrl(testPath);

    if (!metadataError) {
      console.log('   公共 URL:', fileData.publicUrl);
    }

    // 尝试获取文件元数据
    const { data: metadata } = await supabase.storage
      .from('avatars')
      .list('test-upload', { search: fileName });

    if (metadata && metadata.length > 0) {
      console.log('\n📋 文件元数据 (从 Supabase 获取):');
      console.log(JSON.stringify(metadata[0], null, 2));
    }

    return true;
  } catch (err) {
    console.error('\n❌ 异常:', err.message);
    console.error(err.stack);
    return false;
  } finally {
    // 恢复原始 fetch
    global.fetch = originalFetch;
  }
}

async function main() {
  console.log('🔬 Supabase Storage Upload Diagnosis Tool');
  console.log('='.repeat(80));
  console.log(`Supabase URL: ${supabaseUrl}`);
  console.log(`Supabase SDK Version: 2.97.0`);
  console.log('='.repeat(80));

  // 测试 1: PNG 上传
  const pngBuffer = createTestPNG();
  await diagnoseUpload('test-image.png', pngBuffer, 'image/png');

  // 测试 2: JPEG 上传
  const jpegBuffer = createTestJPEG();
  await diagnoseUpload('test-image.jpg', jpegBuffer, 'image/jpeg');

  console.log('\n' + '='.repeat(80));
  console.log('✅ 诊断完成');
  console.log('='.repeat(80));
}

main().catch(console.error);
