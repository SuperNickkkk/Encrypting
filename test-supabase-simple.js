/**
 * 简化版测试：使用 curl 命令测试 Supabase Storage 上传
 */

const { execSync } = require('child_process');
const fs = require('fs');

const PROXY = 'http://127.0.0.1:7897';
const SUPABASE_URL = 'https://rirsxliydmstjqzgpkpk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpcnN4bGl5ZG1zdGpxemdwa3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMjA4NTcsImV4cCI6MjA4Njg5Njg1N30.nmVzIY3G-kHh_jeWGpeTDXM32RTW2RTUsHkBPCBzbCg';

// 创建测试 PNG 文件
const testPNG = Buffer.from([
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
  0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01,
  0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00,
  0x90, 0x77, 0x53, 0xDE,
  0x00, 0x00, 0x00, 0x0C,
  0x49, 0x44, 0x41, 0x54,
  0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00, 0x00, 0x03, 0x01, 0x01, 0x00,
  0x18, 0xDD, 0x8D, 0xB4,
  0x00, 0x00, 0x00, 0x00,
  0x49, 0x45, 0x4E, 0x44,
  0xAE, 0x42, 0x60, 0x82
]);

const testFile = '/tmp/test-upload.png';
fs.writeFileSync(testFile, testPNG);

console.log('🧪 测试 Supabase Storage 上传（使用 curl）\n');

const testUserId = `test-${Date.now()}`;
const fileName = `${testUserId}.png`;
const uploadPath = `user-avatars/${fileName}`;

console.log(`📤 上传路径: ${uploadPath}`);
console.log(`📦 文件大小: ${testPNG.length} bytes\n`);

try {
  const curlCommand = `curl -x "${PROXY}" \\
    -X POST \\
    -H "Authorization: Bearer ${SUPABASE_ANON_KEY}" \\
    -H "Content-Type: image/png" \\
    --data-binary @${testFile} \\
    -v \\
    "${SUPABASE_URL}/storage/v1/object/avatars/${uploadPath}"`;

  console.log('📡 执行 curl 命令...\n');
  const output = execSync(curlCommand, { encoding: 'utf-8', maxBuffer: 1024 * 1024 });

  console.log('✅ 上传成功！');
  console.log('响应:', output);

  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/avatars/${uploadPath}`;
  console.log(`\n🔗 公共 URL: ${publicUrl}`);

} catch (error) {
  console.error('❌ 错误:', error.message);
  if (error.stdout) console.log('stdout:', error.stdout);
  if (error.stderr) console.log('stderr:', error.stderr);
} finally {
  fs.unlinkSync(testFile);
}
