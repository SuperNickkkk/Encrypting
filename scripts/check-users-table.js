/**
 * Check users table for avatar URLs
 */

const { createClient } = require('@supabase/supabase-js');

require('dotenv').config({ path: '../frontend/.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkUsers() {
  console.log('🔍 Checking users table...\n');

  const { data: users, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  console.log(`Found ${users.length} users:\n`);

  users.forEach((user, i) => {
    console.log(`User ${i + 1}:`);
    console.log(`  ID: ${user.id}`);
    console.log(`  Local ID: ${user.local_user_id}`);
    console.log(`  Username: ${user.username}`);
    console.log(`  Avatar URL type: ${user.avatar_url ? (user.avatar_url.startsWith('http') ? 'HTTP URL' : 'Other') : 'NULL'}`);
    if (user.avatar_url) {
      const preview = user.avatar_url.length > 150
        ? user.avatar_url.substring(0, 150) + '...'
        : user.avatar_url;
      console.log(`  Avatar URL preview: ${preview}`);
    }
    console.log('');
  });
}

checkUsers().catch(console.error);
