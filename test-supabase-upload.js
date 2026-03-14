/**
 * 测试 Supabase Storage 上传功能
 * 用于诊断网络问题
 */

const https = require('https');
const http = require('http');

// 代理配置
const PROXY_HOST = '127.0.0.1';
const PROXY_PORT = 7897;

const SUPABASE_URL = 'https://rirsxliydmstjqzgpkpk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpcnN4bGl5ZG1zdGpxemdwa3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMjA4NTcsImV4cCI6MjA4Njg5Njg1N30.nmVzIY3G-kHh_jeWGpeTDXM32RTW2RTUsHkBPCBzbCg';

// 创建一个简单的测试 PNG 图片（1x1 像素）
const testPNG = Buffer.from([
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,  // PNG signature
  0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,  // IHDR chunk start
  0x00, 0x00, 0x00, 0x01,  // Width: 1
  0x00, 0x00, 0x00, 0x01,  // Height: 1
  0x08, 0x02, 0x00, 0x00, 0x00,  // Bit depth: 8, Color type: 2 (RGB)
  0x90, 0x77, 0x53, 0xDE,  // CRC
  0x00, 0x00, 0x00, 0x0C,  // IDAT chunk start
  0x49, 0x44, 0x41, 0x54,  // IDAT
  0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00, 0x00, 0x03, 0x01, 0x01, 0x00,  // Image data
  0x18, 0xDD, 0x8D, 0xB4,  // CRC
  0x00, 0x00, 0x00, 0x00,  // IEND chunk start
  0x49, 0x45, 0x4E, 0x44,  // IEND
  0xAE, 0x42, 0x60, 0x82   // CRC
]);

// 通过代理发送 HTTPS 请求
function requestThroughProxy(options, data = null) {
  return new Promise((resolve, reject) => {
    // 连接到代理
    const req = http.request({
      host: PROXY_HOST,
      port: PROXY_PORT,
      method: 'CONNECT',
      path: options.hostname,
      headers: {
        'Host': options.hostname
      }
    }, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Proxy CONNECT failed: ${res.statusCode}`));
        return;
      }

      // 建立隧道后，发送实际请求
      const tunnelReq = https.request({
        ...options,
        socket: res.socket,
        headers: {
          ...options.headers,
          'Host': options.hostname,
        }
      }, (tunnelRes) => {
        let body = '';
        tunnelRes.on('data', chunk => body += chunk);
        tunnelRes.on('end', () => {
          resolve({
            statusCode: tunnelRes.statusCode,
            headers: tunnelRes.headers,
            body: body
          });
        });
      });

      tunnelReq.on('error', reject);
      if (data) {
        tunnelReq.write(data);
      }
      tunnelReq.end();
    });

    req.on('error', reject);
    req.end();
  });
}

async function testSupabaseUpload() {
  console.log('🧪 开始测试 Supabase Storage 上传...\n');

  const testUserId = `test-${Date.now()}`;
  const fileName = `${testUserId}.png`;
  const uploadPath = `user-avatars/${fileName}`;

  console.log(`📤 上传路径: ${uploadPath}`);
  console.log(`📦 文件大小: ${testPNG.length} bytes\n`);

  try {
    // 构造 multipart/form-data 请求（Supabase Storage 使用这种格式）
    const boundary = '----WebKitFormBoundary' + Math.random().toString(16).substr(2);

    let body = '';

    // cacheControl 字段
    body += `--${boundary}\r\n`;
    body += 'Content-Disposition: form-data; name="cacheControl"\r\n\r\n';
    body += '3600\r\n';

    // 文件字段
    body += `--${boundary}\r\n`;
    body += `Content-Disposition: form-data; name=""; filename="${fileName}"\r\n`;
    body += 'Content-Type: image/png\r\n\r\n';

    const bodyBuffer = Buffer.concat([
      Buffer.from(body, 'utf-8'),
      testPNG,
      Buffer.from(`\r\n--${boundary}--\r\n`, 'utf-8')
    ]);

    console.log('📡 发送上传请求到 Supabase Storage...');

    const response = await requestThroughProxy({
      hostname: 'rirsxliydmstjqzgpkpk.supabase.co',
      port: 443,
      path: `/storage/v1/object/avatars/${uploadPath}`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': bodyBuffer.length
      }
    }, bodyBuffer);

    console.log(`\n✅ 服务器响应状态: ${response.statusCode}`);
    console.log('📋 响应头:', JSON.stringify(response.headers, null, 2));
    console.log('📄 响应体:', response.body);

    if (response.statusCode >= 200 && response.statusCode < 300) {
      console.log('\n🎉 上传成功！');
      const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/avatars/${uploadPath}`;
      console.log(`🔗 公共 URL: ${publicUrl}`);
    } else {
      console.log('\n❌ 上传失败');
    }

  } catch (error) {
    console.error('\n❌ 错误:', error.message);
    console.error('详情:', error);
  }
}

// 运行测试
testSupabaseUpload();
