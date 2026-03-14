/**
 * Fix Avatar Upload Script
 *
 * This script will:
 * 1. Download the corrupted avatar file from Supabase Storage
 * 2. Extract the actual PNG data from the multipart form wrapper
 * 3. Delete the corrupted file
 * 4. Re-upload as raw PNG data
 */

const fs = require('fs');
const path = require('path');

// Supabase configuration
const SUPABASE_URL = 'https://rirsxliydmstjqzgpkpk.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// The corrupted file path
const BUCKET_NAME = 'avatars';
const FILE_PATH = 'user-avatars/user_1771912310814_gznfng-1771914771481.png';

/**
 * Extract PNG data from multipart form data
 */
function extractPNGFromMultipart(multipartData) {
  // Find the PNG start signature
  const pngStart = multipartData.indexOf(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));

  if (pngStart === -1) {
    throw new Error('PNG signature not found in multipart data');
  }

  // Find the end of the PNG (IEND chunk + 4 bytes CRC)
  let pngEnd = multipartData.lastIndexOf(Buffer.from([0x49, 0x45, 0x4E, 0x44]));
  if (pngEnd !== -1) {
    // Include the IEND chunk (4 bytes) + CRC (4 bytes) = 8 bytes after IEND
    pngEnd = pngEnd + 8;
  } else {
    // Fallback: search from end
    const iendBytes = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44]);
    const searchEnd = Math.min(multipartData.length - 100, pngStart + 10 * 1024 * 1024); // Search up to 10MB
    for (let i = searchEnd; i >= pngStart; i--) {
      if (multipartData[i] === 0x49 &&
          multipartData[i + 1] === 0x45 &&
          multipartData[i + 2] === 0x4E &&
          multipartData[i + 3] === 0x44) {
        pngEnd = i + 8; // IEND + 4 bytes length + 4 bytes CRC
        break;
      }
    }
  }

  if (pngEnd === -1 || pngEnd <= pngStart) {
    throw new Error('Could not find PNG end marker');
  }

  return multipartData.slice(pngStart, pngEnd);
}

/**
 * Upload file to Supabase Storage (with upsert to overwrite)
 */
async function uploadFixedFile(pngBuffer) {
  console.log('📤 Uploading fixed PNG file (with upsert):', FILE_PATH);
  console.log('   File size:', (pngBuffer.length / 1024).toFixed(2), 'KB');

  // Create a Blob from the buffer
  const blob = new Blob([pngBuffer], { type: 'image/png' });

  // Use PUT method with upsert to overwrite existing file
  const response = await fetch(
    `${SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${FILE_PATH}`,
    {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'apikey': SUPABASE_KEY,
        'Content-Type': 'image/png',
        'x-upsert': 'true',  // Header-based upsert
      },
      body: blob,
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to upload file: ${response.status} ${error}`);
  }

  console.log('✅ File uploaded successfully');
}

/**
 * Main execution
 */
async function main() {
  try {
    console.log('🔧 Fixing Avatar Upload for user_1771912310814_gznfng');
    console.log('');

    // Check if SUPABASE_KEY is available
    if (!SUPABASE_KEY) {
      throw new Error('SUPABASE_KEY not found. Please set SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable.');
    }

    // Step 1: Download the corrupted file
    console.log('📥 Step 1: Downloading corrupted file...');
    const downloadUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${FILE_PATH}`;
    console.log('   URL:', downloadUrl);

    const downloadResponse = await fetch(downloadUrl);
    if (!downloadResponse.ok) {
      throw new Error(`Failed to download file: ${downloadResponse.status}`);
    }

    const arrayBuffer = await downloadResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    console.log('   Downloaded size:', (buffer.length / 1024).toFixed(2), 'KB');
    console.log('');

    // Step 2: Extract PNG data
    console.log('🔍 Step 2: Extracting PNG data from multipart wrapper...');
    const pngBuffer = extractPNGFromMultipart(buffer);
    console.log('   Extracted PNG size:', (pngBuffer.length / 1024).toFixed(2), 'KB');
    console.log('   PNG signature:', pngBuffer.slice(0, 8).toString('hex'));
    console.log('');

    // Save extracted PNG for inspection
    const tempDir = path.join(__dirname, '.temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    const tempFile = path.join(tempDir, 'extracted-avatar.png');
    fs.writeFileSync(tempFile, pngBuffer);
    console.log('   Saved to:', tempFile);
    console.log('');

    // Step 3: Upload the fixed file (with upsert to overwrite corrupted file)
    console.log('📤 Step 3: Uploading fixed PNG file (will overwrite corrupted file)...');
    await uploadFixedFile(pngBuffer);
    console.log('');

    console.log('✅ Avatar upload fix complete!');
    console.log('');
    console.log('You can now test the avatar at:');
    console.log(downloadUrl);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// Run the script
main();
