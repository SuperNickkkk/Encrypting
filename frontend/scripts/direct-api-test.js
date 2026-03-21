/**
 * Direct API test - Bypassing SDK to test raw HTTP
 */

const fs = require('fs');
const path = require('path');

// Read .env.local
const envPath = path.join(__dirname, '../.env.local');
let supabaseUrl, supabaseAnonKey;

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const urlMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/);
  const keyMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.+)/);

  if (urlMatch) supabaseUrl = urlMatch[1].trim();
  if (keyMatch) supabaseAnonKey = keyMatch[1].trim();
}

// Test PNG (1x1 red pixel)
const pngBuffer = Buffer.from([
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
  0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,
  0x54, 0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
  0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xDD, 0x8D,
  0xB4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E,
  0x44, 0xAE, 0x42, 0x60, 0x82
]);

async function testDirectMultipartUpload() {
  console.log('🧪 Test 1: Direct Multipart/Form-Data Upload\n');

  // Node.js v25 has native FormData
  const form = new FormData();

  // This is how the SDK does it - appends Blob with empty field name
  form.append('cacheControl', '3600');
  form.append('', new Blob([pngBuffer], { type: 'image/png' }), 'direct-test.png');

  const response = await fetch(`${supabaseUrl}/storage/v1/object/avatars/direct-test.png`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`
    },
    body: form,
    duplex: 'half'
  });

  const result = await response.json();
  console.log('Response:', result);
  console.log('Status:', response.status);

  // Check metadata
  await checkFileMetadata('direct-test.png');
}

async function testDirectBinaryUpload() {
  console.log('\n🧪 Test 2: Direct Binary Upload with Content-Type Header\n');

  const response = await fetch(`${supabaseUrl}/storage/v1/object/avatars/binary-test.png`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'image/png',
      'x-upsert': 'true',
      'cache-control': 'max-age=3600'
    },
    body: pngBuffer,
    duplex: 'half'
  });

  const result = await response.json();
  console.log('Response:', result);
  console.log('Status:', response.status);

  // Check metadata
  await checkFileMetadata('binary-test.png');
}

async function testBlobUpload() {
  console.log('\n🧪 Test 3: Browser-style Blob Upload (Node.js)\n');

  // Create a blob-like object
  const blob = new Blob([pngBuffer], { type: 'image/png' });

  const form = new FormData();

  form.append('cacheControl', '3600');
  form.append('', blob, 'blob-test.png');

  const response = await fetch(`${supabaseUrl}/storage/v1/object/avatars/blob-test.png`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`
    },
    body: form,
    duplex: 'half'
  });

  const result = await response.json();
  console.log('Response:', result);
  console.log('Status:', response.status);

  // Check metadata
  await checkFileMetadata('blob-test.png');
}

async function checkFileMetadata(filename) {
  console.log(`\n🔍 Checking metadata for ${filename}...`);

  const response = await fetch(`${supabaseUrl}/storage/v1/object/list/avatars?prefix=${filename}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      prefix: '',
      limit: 100,
      offset: 0,
      sortBy: {
        column: 'name',
        order: 'asc'
      }
    })
  });

  const result = await response.json();
  if (result && result.length > 0) {
    const file = result.find(f => f.name === filename);
    if (file) {
      console.log('   File metadata:');
      console.log(`   - Name: ${file.name}`);
      console.log(`   - MIME Type: ${file.metadata.mimetype}`);
      console.log(`   - Size: ${file.metadata.size} bytes`);
      console.log(`   - Cache Control: ${file.metadata.cacheControl}`);
    }
  } else {
    console.log('   ⚠️  File not found in listing');
  }
}

async function main() {
  console.log('🔬 Direct API Test - Bypassing SDK\n');
  console.log('='.repeat(80));

  try {
    await testDirectMultipartUpload();
    await testDirectBinaryUpload();
    await testBlobUpload();

    console.log('\n' + '='.repeat(80));
    console.log('✅ All tests completed');
    console.log('='.repeat(80));
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error.stack);
  }
}

main();
