/**
 * Check Supabase Storage Bucket and Avatar Files
 *
 * This script checks:
 * 1. If the avatars bucket exists
 * 2. If the bucket is public
 * 3. Lists all files in the bucket
 * 4. Checks for the specific avatar file mentioned in the issue
 */

const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config({ path: '../frontend/.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const BUCKET_NAME = 'avatars';
const FOLDER_PATH = 'user-avatars';
const TARGET_FILE = 'user-1771912310814_gznfng-1771914771481.png';

async function checkStorage() {
  console.log('🔍 Checking Supabase Storage...\n');

  // 1. Check if bucket exists
  console.log('1. Checking if avatars bucket exists...');
  try {
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();

    if (bucketError) {
      console.error('❌ Error listing buckets:', bucketError.message);
      return;
    }

    const avatarsBucket = buckets?.find(b => b.name === BUCKET_NAME);

    if (!avatarsBucket) {
      console.error(`❌ Bucket '${BUCKET_NAME}' NOT FOUND!`);
      console.log('\n📋 Available buckets:', buckets?.map(b => b.name));
      console.log(`\n💡 To create the bucket, run this SQL in Supabase Dashboard:`);
      console.log(`INSERT INTO storage.buckets (id, name, public)`);
      console.log(`VALUES ('${BUCKET_NAME}', '${BUCKET_NAME}', true);`);
      return;
    }

    console.log(`✅ Bucket '${BUCKET_NAME}' exists`);
    console.log(`   - Public: ${avatarsBucket.public}`);
    console.log(`   - ID: ${avatarsBucket.id}`);
    console.log(`   - File size limit: ${avatarsBucket.file_size_limit || 'None'}`);

    if (!avatarsBucket.public) {
      console.log(`\n⚠️ WARNING: Bucket is not public! This will cause 404 errors.`);
      console.log(`💡 To fix, run: UPDATE storage.buckets SET public = true WHERE id = '${BUCKET_NAME}';`);
    }
  } catch (err) {
    console.error('❌ Error checking bucket:', err.message);
    return;
  }

  // 2. List files in the bucket
  console.log(`\n2. Listing files in ${BUCKET_NAME}/${FOLDER_PATH}...`);
  try {
    const { data: files, error: listError } = await supabase.storage
      .from(BUCKET_NAME)
      .list(FOLDER_PATH, {
        limit: 100,
        offset: 0,
        sortBy: { column: 'name', order: 'asc' }
      });

    if (listError) {
      console.error('❌ Error listing files:', listError.message);
      console.log(`\n⚠️ This might mean the folder doesn't exist or there's a permissions issue.`);
      return;
    }

    if (!files || files.length === 0) {
      console.log(`📭 No files found in ${FOLDER_PATH}/`);
      console.log(`\n⚠️ This explains the 404 error - no avatars have been uploaded yet!`);
    } else {
      console.log(`✅ Found ${files.length} file(s):`);
      files.forEach(file => {
        console.log(`   - ${file.name} (${file.metadata?.size || 0} bytes)`);
      });
    }

    // 3. Check for the specific file
    console.log(`\n3. Checking for specific file: ${TARGET_FILE}`);
    const targetFile = files?.find(f => f.name === TARGET_FILE);
    if (targetFile) {
      console.log(`✅ File exists!`);
      console.log(`   - Size: ${targetFile.metadata?.size || 0} bytes`);
      console.log(`   - Last modified: ${targetFile.updated_at}`);

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(`${FOLDER_PATH}/${TARGET_FILE}`);
      console.log(`   - Public URL: ${urlData.publicUrl}`);
    } else {
      console.log(`❌ File NOT found!`);
      console.log(`\n💡 This is the root cause of the 404 error.`);
      console.log(`\n📝 The file was never uploaded to Supabase Storage.`);
      console.log(`\nPossible reasons:`);
      console.log(`   1. The upload failed but the error was silently caught`);
      console.log(`   2. The bucket didn't exist when upload was attempted`);
      console.log(`   3. The user record was created but avatar upload was skipped`);
    }
  } catch (err) {
    console.error('❌ Error listing files:', err.message);
  }

  // 4. Check users table for avatar URLs
  console.log(`\n4. Checking users table for avatar URLs...`);
  try {
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, username, local_user_id, avatar_url')
      .order('created_at', { ascending: false })
      .limit(5);

    if (usersError) {
      console.error('❌ Error querying users:', usersError.message);
    } else {
      console.log(`✅ Found ${users.length} user(s):`);
      users.forEach(user => {
        const avatarType = user.avatar_url?.startsWith('http') ? 'URL' : 'Other';
        console.log(`   - ${user.username} (${user.local_user_id})`);
        console.log(`     avatar_url type: ${avatarType}`);
        if (user.avatar_url && user.avatar_url.length < 200) {
          console.log(`     avatar_url: ${user.avatar_url}`);
        }
      });
    }
  } catch (err) {
    console.error('❌ Error checking users:', err.message);
  }

  console.log('\n✨ Check complete!\n');
}

checkStorage().catch(console.error);
