/**
 * Debug FormData construction to understand SDK behavior
 */

const { createClient } = require('@supabase/supabase-js');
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

async function inspectFormData(blob) {
  console.log('\n🔍 Inspecting FormData construction\n');

  // Create FormData the way SDK does
  const form = new FormData();
  form.append('cacheControl', '3600');
  form.append('', blob);

  // Try to get the boundary and content
  const formDataStr = form.toString();
  console.log('FormData string representation:');
  console.log(formDataStr.substring(0, 500));

  // Try to inspect entries
  console.log('\nFormData entries:');
  for (const [key, value] of form.entries()) {
    console.log(`  Key: "${key}"`);
    console.log(`  Value type: ${value.constructor.name}`);
    if (value instanceof Blob) {
      console.log(`  Blob type: ${value.type}`);
      console.log(`  Blob size: ${value.size}`);
    }
  }

  return form;
}

async function testWithSupabaseSDK() {
  console.log('\n🧪 Testing with Supabase SDK\n');

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    },
  });

  // Intercept fetch to see what's being sent
  const originalFetch = global.fetch;
  global.fetch = async function(url, options) {
    console.log('\n📡 [FETCH INTERCEPT]');
    console.log(`   URL: ${url}`);
    console.log(`   Method: ${options?.method}`);
    console.log(`   Headers:`, options?.headers);

    if (options?.body) {
      const body = options.body;
      console.log(`   Body type: ${body.constructor.name}`);

      if (body instanceof FormData) {
        console.log('\n   FormData content:');

        // Log FormData entries
        let entryIndex = 0;
        try {
          for (const [key, value] of body.entries()) {
            console.log(`   [${++entryIndex}] Key: "${key}"`);

            if (typeof value === 'string') {
              console.log(`       Type: string`);
              console.log(`       Value: "${value}"`);
            } else if (value instanceof Blob) {
              console.log(`       Type: Blob`);
              console.log(`       Blob.type: "${value.type}"`);
              console.log(`       Blob.size: ${value.size}`);

              // Try to peek at the blob content
              const arrayBuffer = await value.arrayBuffer();
              const firstBytes = new Uint8Array(arrayBuffer.slice(0, 16));
              const hex = Array.from(firstBytes).map(b => b.toString(16).padStart(2, '0')).join(' ');
              console.log(`       First bytes: ${hex}`);
            } else if (value instanceof Buffer) {
              console.log(`       Type: Buffer`);
              console.log(`       Length: ${value.length}`);
              const firstBytes = value.slice(0, 16);
              const hex = Array.from(firstBytes).map(b => b.toString(16).padStart(2, '0')).join(' ');
              console.log(`       First bytes: ${hex}`);
            } else {
              console.log(`       Type: ${value.constructor.name}`);
              console.log(`       Value:`, value);
            }
          }
        } catch (err) {
          console.log(`       Error reading FormData: ${err.message}`);
        }
      }
    }

    const response = await originalFetch(url, options);
    return response;
  };

  try {
    const blob = new Blob([pngBuffer], { type: 'image/png' });

    console.log('\n🔍 Input Blob:');
    console.log(`   type: ${blob.type}`);
    console.log(`   size: ${blob.size}`);

    // First inspect FormData
    await inspectFormData(blob);

    // Then upload
    const { data, error } = await supabase.storage
      .from('avatars')
      .upload('debug-test.png', blob, {
        contentType: 'image/png',
        upsert: true,
        cacheControl: '3600'
      });

    if (error) {
      console.error('\n❌ Upload failed:', error);
    } else {
      console.log('\n✅ Upload succeeded:', data);

      // Check the resulting file
      const { data: fileList } = await supabase.storage
        .from('avatars')
        .list('', { search: 'debug-test.png' });

      if (fileList && fileList.length > 0) {
        const file = fileList.find(f => f.name === 'debug-test.png');
        if (file) {
          console.log('\n📋 File metadata from Supabase:');
          console.log(JSON.stringify(file, null, 2));
        }
      }
    }
  } finally {
    global.fetch = originalFetch;
  }
}

async function main() {
  console.log('🔬 FormData Debug Tool\n');
  console.log('='.repeat(80));

  try {
    await testWithSupabaseSDK();

    console.log('\n' + '='.repeat(80));
    console.log('✅ Debug completed');
    console.log('='.repeat(80));
  } catch (error) {
    console.error('❌ Debug failed:', error.message);
    console.error(error.stack);
  }
}

main();
