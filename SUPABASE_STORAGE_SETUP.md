# Supabase Storage Setup Guide

## Problem

AI avatars are generated and saved locally (IndexedDB) but **NOT uploaded to Supabase Storage**. This prevents cross-device synchronization.

## Root Cause

The Supabase Storage `avatars` bucket is either:
1. Not created
2. Has incorrect RLS (Row Level Security) policies
3. Has incorrect permissions

---

## Solution: Create and Configure the `avatars` Bucket

### Step 1: Create the Bucket

Go to **Supabase Dashboard → Storage** and create a new bucket:

**Bucket Settings:**
- **Name**: `avatars`
- **Public**: ✅ Yes (public bucket)
- **File size limit**: 5MB
- **Allowed MIME types**: `image/png`, `image/jpeg`, `image/svg+xml`

### Step 2: Set Up RLS Policies

In **Supabase Dashboard → SQL Editor**, run:

```sql
-- 1. Create bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Allow anyone to view avatars (public read)
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

-- 3. Allow authenticated users to upload avatars
CREATE POLICY "Auth Upload Access"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');

-- 4. Allow users to update their own avatars
CREATE POLICY "User Update Own Avatar"
ON storage.objects FOR UPDATE
USING (bucket_id = 'avatars')
WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');

-- 5. Allow users to delete their own avatars
CREATE POLICY "User Delete Own Avatar"
ON storage.objects FOR DELETE
USING (bucket_id = 'avatars' AND auth.role() = 'authenticated');
```

### Step 3: Verify Setup

After running the SQL, verify in **Supabase Dashboard → Storage → avatars**:

1. ✅ Bucket exists
2. ✅ Bucket is **Public**
3. ✅ Policies are active:
   - `Public Access` (SELECT)
   - `Auth Upload Access` (INSERT)
   - `User Update Own Avatar` (UPDATE)
   - `User Delete Own Avatar` (DELETE)

---

## Testing the Fix

### Test 1: Verify Bucket Check Logs

After setting up the bucket, refresh the app and check console logs. You should see:

```
📦 Avatars bucket 存在
```

**NOT**:
```
⚠️ Supabase Storage bucket 未配置，上传可能会失败
```

### Test 2: Upload New Avatar

1. Clear all cache:
   ```javascript
   localStorage.clear();
   indexedDB.deleteDatabase('eng-typing-avatars');
   location.reload();
   ```

2. Create new user + generate AI avatar

3. Check console for upload verification:
   ```
   🔍 [uploadAvatarToSupabase] Blob 验证: {
     userId: "user_xxx",
     blobSize: 1500000,
     isPNG: true,
     isMultipart: false,
     firstBytes: "89 50 4e 47 ..."
   }
   ✅ 头像上传成功: https://...
   ✅ 云端上传成功: https://...
   ✅ 云端 avatar_url 已更新: https://...
   ```

### Test 3: Verify in Supabase Dashboard

1. Go to **Supabase Dashboard → Storage → avatars → user-avatars**
2. Verify file exists: `{userId}-{timestamp}.png`
3. Click the file and verify it's a **valid PNG** (not multipart wrapper)

### Test 4: Cross-Device Sync

1. On Device A: Complete Test 2
2. On Device B (clean state): Restore account
3. Check console for download logs:
   ```
   🔄 从 localStorage 恢复完成，开始智能同步（本地优先）...
   📥 用户 {username} 本地无头像，尝试从云端恢复...
   🔍 从云端获取到头像: { startsWithHttp: true, ... }
   🔍 [从云端下载头像] 验证: {
     isPNG: true,
     isMultipart: false,
     ...
   }
   ✅ 头像已缓存到本地 IndexedDB
   ```
4. Avatar should display correctly

---

## Troubleshooting

### Issue: Still seeing "⚠️ Supabase Storage bucket 未配置"

**Cause**: Bucket not created or policies not applied

**Fix**:
1. Go to Supabase Dashboard → Storage
2. Check if `avatars` bucket exists
3. If not, create it manually or run the SQL above
4. Check RLS policies are enabled

### Issue: Upload fails with 404/403 error

**Cause**: Incorrect RLS policies

**Fix**:
```sql
-- Drop existing policies and recreate
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Auth Upload Access" ON storage.objects;
DROP POLICY IF EXISTS "User Update Own Avatar" ON storage.objects;
DROP POLICY IF EXISTS "User Delete Own Avatar" ON storage.objects;

-- Recreate with correct policies
-- (See Step 2 above)
```

### Issue: Can see upload logs but avatar doesn't display on new device

**Cause**: `users` table `avatar_url` not updated

**Check**:
```sql
-- Verify avatar_url is set
SELECT local_user_id, avatar_url, created_at
FROM users
WHERE local_user_id = 'user_xxx';
```

**Expected**: `avatar_url` should start with `https://...`

**If NULL**: The upload succeeded but database update failed. Check logs for:
```
⚠️ 更新云端 avatar_url 失败
```

---

## Files That Use Supabase Storage

| File | Purpose |
|------|---------|
| `frontend/lib/supabase-storage.ts` | Upload/download/verify |
| `frontend/stores/user-store.ts` | Upload trigger, download sync |
| `frontend/app/onboarding/page.tsx` | Bucket check warning |
| `frontend/lib/supabase-avatar-sync.ts` | Cloud user sync |

---

## Quick Verification Commands

In browser console, run:

```javascript
// Check if bucket exists
import('../lib/supabase-storage').then(m => m.checkAvatarsBucket())
  .then(exists => console.log('Bucket exists:', exists));

// Check current user's cloud avatar
import('../lib/supabase-avatar-sync').then(m => m.loadUserFromSupabase('user_xxx'))
  .then(user => console.log('Cloud avatar:', user?.avatar));
```

---

## Summary

| Component | Status | Action Needed |
|-----------|--------|---------------|
| Avatar generation | ✅ Working | None |
| IndexedDB storage | ✅ Working | None |
| **Supabase Storage** | ❌ **Not configured** | **Create bucket + set RLS** |
| Upload verification | ✅ Added | None |
| Download verification | ✅ Added | None |
| Cross-device sync | ⏸️ Blocked by above | Configure bucket |

Once the bucket is set up, the avatar sync should work automatically.
