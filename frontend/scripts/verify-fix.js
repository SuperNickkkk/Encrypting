/**
 * Verify the fix - Test with updated Supabase client configuration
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

async function testWithCorrectConfig() {
  console.log('🧪 Testing with CORRECT configuration (no global Content-Type)\n');

  // Correct configuration - NO global Content-Type
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        'Accept': 'application/json',
        // NO Content-Type here!
      },
    },
  });

  // Intercept fetch
  const originalFetch = global.fetch;
  let capturedContentType = null;

  global.fetch = async function(url, options) {
    const headers = options?.headers;
    if (headers) {
      // Try to get Content-Type from Headers object
      if (headers instanceof Headers) {
        capturedContentType = headers.get('Content-Type');
      } else if (typeof headers === 'object') {
        capturedContentType = headers['Content-Type'] || headers['content-type'];
      }
    }

    const response = await originalFetch(url, options);
    return response;
  };

  try {
    const blob = new Blob([pngBuffer], { type: 'image/png' });

    const { data, error } = await supabase.storage
      .from('avatars')
      .upload('fix-verification-test.png', blob, {
        contentType: 'image/png',
        upsert: true,
        cacheControl: '3600'
      });

    console.log(`📤 Captured Content-Type header: ${capturedContentType}`);

    if (error) {
      console.error('\n❌ Upload failed:', error.message);

      // Even if upload fails due to RLS, we can check the Content-Type
      if (capturedContentType?.includes('multipart/form-data')) {
        console.log('\n✅ But the Content-Type header is CORRECT!');
        console.log('   It includes "multipart/form-data" as expected.');
        return true;
      }
      return false;
    } else {
      console.log('\n✅ Upload succeeded!');

      if (capturedContentType?.includes('multipart/form-data')) {
        console.log('✅ Content-Type is correct: multipart/form-data');

        // Check metadata
        const { data: fileList } = await supabase.storage
          .from('avatars')
          .list('', { search: 'fix-verification-test.png' });

        if (fileList && fileList.length > 0) {
          const file = fileList.find(f => f.name === 'fix-verification-test.png');
          if (file) {
            console.log('\n📋 File metadata:');
            console.log(`   MIME Type: ${file.metadata.mimetype}`);
            console.log(`   Size: ${file.metadata.size} bytes`);

            if (file.metadata.mimetype === 'image/png') {
              console.log('\n🎉 SUCCESS! MIME type is correct!');
              return true;
            } else {
              console.log('\n❌ FAILED! MIME type is still wrong.');
              return false;
            }
          }
        }
        return true;
      } else {
        console.log(`❌ Content-Type is wrong: ${capturedContentType}`);
        return false;
      }
    }
  } finally {
    global.fetch = originalFetch;
  }
}

async function testWithWrongConfig() {
  console.log('\n🧪 Testing with WRONG configuration (global Content-Type: application/json)\n');

  // Wrong configuration - WITH global Content-Type
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',  // THIS CAUSES THE BUG!
      },
    },
  });

  // Intercept fetch
  const originalFetch = global.fetch;
  let capturedContentType = null;

  global.fetch = async function(url, options) {
    const headers = options?.headers;
    if (headers) {
      if (headers instanceof Headers) {
        capturedContentType = headers.get('Content-Type');
      } else if (typeof headers === 'object') {
        capturedContentType = headers['Content-Type'] || headers['content-type'];
      }
    }

    const response = await originalFetch(url, options);
    return response;
  };

  try {
    const blob = new Blob([pngBuffer], { type: 'image/png' });

    const { error } = await supabase.storage
      .from('avatars')
      .upload('wrong-config-test.png', blob, {
        contentType: 'image/png',
        upsert: true,
        cacheControl: '3600'
      });

    console.log(`📤 Captured Content-Type header: ${capturedContentType}`);

    if (capturedContentType === 'application/json') {
      console.log('❌ Content-Type is WRONG: application/json');
      console.log('   This demonstrates the bug!');
      return false;
    } else {
      console.log('✅ Content-Type is not application/json');
      return true;
    }
  } finally {
    global.fetch = originalFetch;
  }
}

async function main() {
  console.log('🔬 Fix Verification Tool\n');
  console.log('='.repeat(80));

  try {
    const wrongResult = await testWithWrongConfig();
    const correctResult = await testWithCorrectConfig();

    console.log('\n' + '='.repeat(80));
    console.log('📊 Test Results:');
    console.log('='.repeat(80));
    console.log(`Wrong config (shows bug): ${wrongResult ? 'PASS' : 'FAIL (expected)'}`);
    console.log(`Correct config (fix works): ${correctResult ? 'PASS ✅' : 'FAIL ❌'}`);
    console.log('='.repeat(80));

    if (correctResult) {
      console.log('\n🎉 FIX VERIFIED!');
      console.log('Remove the global Content-Type header from lib/supabase.ts');
    } else {
      console.log('\n❌ Fix did not work as expected');
    }
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error.stack);
  }
}

main();
