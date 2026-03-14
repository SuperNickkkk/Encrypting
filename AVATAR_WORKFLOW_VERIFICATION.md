# AI Avatar Workflow Verification Guide

## Overview

This document provides comprehensive test scenarios to verify the complete AI avatar workflow, from generation to cross-device synchronization.

---

## Test Scenario 1: New User Avatar Upload Verification

### Purpose
Verify that newly generated avatars are uploaded to Supabase Storage in the correct PNG format (without multipart wrapper contamination).

### Prerequisites
- Clean browser environment (no cached data)
- Access to Supabase Dashboard
- Browser DevTools console open

### Steps

1. **Clear all cache**
   ```javascript
   // In browser DevTools console:
   localStorage.clear();
   indexedDB.deleteDatabase('eng-typing-avatars');
   location.reload();
   ```

2. **Create new user**
   - Navigate to `/onboarding`
   - Fill in user information
   - Proceed to avatar generation step

3. **Generate AI avatar**
   - Select avatar features (gender, style, features)
   - Click "Generate Avatar"
   - Wait for generation to complete

4. **Verify console logs**
   Open DevTools console and look for:
   ```
   🔍 [uploadAvatarToSupabase] Blob 验证: {
     userId: "user_xxx",
     blobSize: 1500000,
     isPNG: true,
     isMultipart: false,
     firstBytes: "89 50 4e 47 0d 0a 1a 0a ..."
   }
   ✅ 头像上传成功: https://...
   ```

5. **Verify Supabase Storage**
   - Go to Supabase Dashboard → Storage → avatars → user-avatars
   - Locate the newly uploaded file: `{userId}-{timestamp}.png`
   - Download the file

6. **Verify file format**
   ```bash
   # On macOS/Linux:
   file {downloaded-file.png}
   # Expected output: PNG image data, 1024 x 1024

   # Check file header:
   xxd -l 16 {downloaded-file.png}
   # Expected output:
   # 00000000: 89 50 4e 47 0d 0a 1a 0a  .......
   ```

7. **Verify NO multipart contamination**
   ```bash
   # Check for multipart wrapper:
   grep -a "WebKitFormBoundary" {downloaded-file.png}
   # Expected: No matches found
   ```

### Success Criteria

- ✅ Console log shows `isPNG: true` and `isMultipart: false`
- ✅ `firstBytes` starts with `89 50 4e 47 0d 0a 1a 0a` (PNG signature)
- ✅ File downloads and displays correctly in browser
- ✅ No `------WebKitFormBoundary` strings in file
- ✅ Supabase users table has `avatar_url` starting with `https://`

---

## Test Scenario 2: New Device Avatar Recovery Verification

### Purpose
Verify that avatars correctly sync to a new device/browser without local cache.

### Prerequisites
- Two devices or browsers (Device A and Device B)
- Device A has completed Test Scenario 1
- Supabase users table contains `avatar_url` with HTTPS URL

### Steps

1. **On Device A (Source)**
   - Verify user exists with cloud avatar
   - Check Supabase Dashboard:
     ```sql
     SELECT local_user_id, avatar_url, created_at
     FROM users
     WHERE local_user_id = 'user_xxx';
     ```
   - Confirm `avatar_url` starts with `https://...`

2. **On Device B (Target - Clean State)**
   ```javascript
   // Clear all data:
   localStorage.clear();
   indexedDB.deleteDatabase('eng-typing-avatars');
   location.reload();
   ```

3. **Restore account on Device B**
   - Navigate to app
   - Use activation code or login method to restore account
   - Wait for sync to complete

4. **Verify console logs on Device B**
   Look for sync logs:
   ```
   🔄 从 localStorage 恢复完成，开始智能同步（本地优先）...
   🔄 同步用户 {username}: { userId: "user_xxx", ... }
   📥 用户 {username} 本地无头像，尝试从云端恢复...
   🔍 从云端获取到头像: {
     username: "...",
     startsWithHttp: true,
     ...
   }
   🔍 [从云端下载头像] 验证: {
     username: "...",
     url: "https://...",
     blobSize: 1500000,
     isPNG: true,
     isMultipart: false,
     firstBytes: "89 50 4e 47 ..."
   }
   ✅ 头像已缓存到本地 IndexedDB: {username}
   ✅ 智能同步完成（本地优先）
   ```

5. **Verify avatar display**
   - Avatar should display correctly on UI
   - No broken image icon
   - Avatar matches the one generated on Device A

6. **Verify IndexedDB**
   ```javascript
   // In DevTools console:
   const request = indexedDB.open('eng-typing-avatars', 1);
   request.onsuccess = () => {
     const db = request.result;
     const tx = db.transaction('avatars', 'readonly');
     const store = tx.objectStore('avatars');
     const getReq = store.get('user_xxx');
     getReq.onsuccess = () => {
       console.log('Avatar in IndexedDB:', getReq.result);
       // Should contain compressed and original avatar data
     };
   };
   ```

### Success Criteria

- ✅ Console shows `isPNG: true`, `isMultipart: false`
- ✅ Avatar displays correctly on Device B
- ✅ IndexedDB contains avatar data
- ✅ No console errors during sync
- ✅ Avatar matches source (Device A)

---

## Test Scenario 3: Corrupted File Repair Verification

### Purpose
Verify that the `/fix-avatar` page can correctly repair multipart wrapper contaminated files.

### Prerequisites
- Access to `/fix-avatar` page
- Supabase Storage contains corrupted file (or simulate one)

### Steps

1. **Identify corrupted file**
   - In Supabase Dashboard, locate a file that may be corrupted
   - Or use known corrupted file: `user_1771912310814_gznfng-1771914771481.png`

2. **Navigate to fix page**
   - Go to `/fix-avatar` in browser
   - Ensure you're authenticated with Supabase

3. **Click "开始修复" button**

4. **Monitor console logs**
   Expected log sequence:
   ```
   Found file: user-avatars/user_xxx-1234567890.png
   Downloaded: 2500000 bytes
   File is corrupted (multipart wrapper), extracting PNG...
   Extracted PNG: 1500000 bytes
   Uploading fixed PNG...
   ✅ 头像修复成功！
   ```

5. **Verify fix result**
   - Page should show green success message
   - Details show size reduction: `Original: 2500000 bytes → Fixed: 1500000 bytes`

6. **Verify repaired file**
   - Download the file from Supabase Storage
   - Check file format:
     ```bash
     file repaired-file.png
     # Expected: PNG image data

     xxd -l 16 repaired-file.png
     # Expected: 89 50 4e 47 0d 0a 1a 0a ...
     ```

7. **Test avatar display**
   - Click "返回主页测试头像" button
   - Navigate to user profile
   - Verify avatar displays correctly

### Success Criteria

- ✅ Page shows "头像修复成功！" message
- ✅ File size reduced (multipart wrapper removed)
- ✅ File starts with PNG signature `89 50 4e 47`
- ✅ No `WebKitFormBoundary` in repaired file
- ✅ Avatar displays correctly in UI

---

## Troubleshooting Guide

### Issue: Console shows `isMultipart: true` during upload

**Cause**: Current code should NOT produce this. If seen, investigate:
- Check for old code versions still running
- Check browser cache
- Verify no FormData usage in upload chain

**Solution**:
```javascript
// Verify no FormData in upload path:
grep -r "new FormData" frontend/lib/supabase-storage.ts
# Should return: No matches found
```

### Issue: Download shows `isMultipart: true`

**Cause**: Cloud file is corrupted (old issue)

**Solution**:
1. Use `/fix-avatar` page to repair
2. Or delete and regenerate avatar

### Issue: Avatar not displaying on new device

**Checklist**:
1. Is `avatar_url` in Supabase users table?
2. Does the URL return 200 status?
3. Is IndexedDB saving the downloaded blob?
4. Check console for CORS errors

**Debug code**:
```javascript
// Test URL accessibility:
fetch(avatarUrl)
  .then(r => r.blob())
  .then(b => console.log('Blob size:', b.size))
  .catch(e => console.error('Fetch failed:', e));
```

### Issue: IndexedDB quota exceeded

**Symptoms**: `QuotaExceededError` when saving avatar

**Solutions**:
1. Run cleanup of expired avatars
2. Reduce avatar compression quality
3. Clear old user data

---

## Code References

### Key Files

| File | Purpose | Verification Log Location |
|------|---------|--------------------------|
| `frontend/lib/supabase-storage.ts` | Upload to Supabase Storage | Line ~38: `🔍 [uploadAvatarToSupabase]` |
| `frontend/stores/user-store.ts` | Download from cloud | Line ~505: `🔍 [从云端下载头像]` |
| `frontend/app/fix-avatar/page.tsx` | Repair corrupted files | Line ~75: Extraction logic |
| `frontend/lib/avatar-generator.ts` | DALL-E generation | Line ~342: `response_format: 'b64_json'` |

### Important Functions

```typescript
// Upload verification
frontend/lib/supabase-storage.ts:uploadAvatarToSupabase()

// Download verification
frontend/stores/user-store.ts:onRehydrateStorage()

// Repair logic
frontend/app/fix-avatar/page.tsx:fixAvatar()
```

---

## Expected Console Output Patterns

### Successful Upload
```
🎨 开始后台头像生成...
✅ 后台头像生成成功，保存到 IndexedDB
🗜️ 压缩后大小: 150.2 KB
🔍 [uploadAvatarToSupabase] Blob 验证: {
  userId: "user_xxx",
  blobSize: 1536000,
  isPNG: true,
  isMultipart: false,
  firstBytes: "89 50 4e 47 0d 0a 1a 0a 00 00 00 0d 49 48 44 52"
}
📤 上传头像到 Supabase: user-avatars/user_xxx-1234567890.png
✅ 头像上传成功: https://xxx.supabase.co/storage/v1/object/public/avatars/...
✅ 云端上传成功: https://...
```

### Successful Download (New Device)
```
🔄 从 localStorage 恢复完成，开始智能同步（本地优先）...
📥 用户 {username} 本地无头像，尝试从云端恢复...
🔍 从云端获取到头像: { startsWithHttp: true, ... }
🔍 [从云端下载头像] 验证: {
  username: "...",
  blobSize: 1536000,
  isPNG: true,
  isMultipart: false,
  firstBytes: "89 50 4e 47 0d 0a 1a 0a ..."
}
✅ 头像已缓存到本地 IndexedDB: {username}
✅ 智能同步完成（本地优先）
```

### Multipart Corruption Detected
```
🔍 [从云端下载头像] 验证: {
  isPNG: false,
  isMultipart: true,
  firstBytes: "2d 2d 2d 2d 57 65 62 4b 69 74 46 6f 72 6d 42 6f"
}
❌ 云端文件包含 multipart wrapper，需要修复！
```

---

## Cleanup: Removing Verification Logs

After verification is complete, these temporary logs can be removed:

```typescript
// In frontend/lib/supabase-storage.ts, remove lines ~31-52
// In frontend/stores/user-store.ts, remove lines ~505-525
```

Or keep them for production monitoring with reduced verbosity:

```typescript
// Production version (conditional logging)
if (process.env.NODE_ENV === 'development') {
  console.log('🔍 [uploadAvatarToSupabase]...', { /* data */ });
}
```

---

## Summary

This verification plan ensures:

1. **New uploads are clean** - Current code produces pure PNG files
2. **Cross-device sync works** - Cloud avatars download correctly
3. **Corrupted files can be repaired** - `/fix-avatar` page fixes old issues
4. **Detection prevents future issues** - Logs alert if multipart appears

### Key Takeaways

- ✅ **Current upload code is correct** - No FormData, direct Blob upload
- ✅ **multipart issues are legacy** - Old files, not current code
- ✅ **Verification logs prevent regression** - Alert if format changes
- ✅ **Repair tool available** - `/fix-avatar` fixes existing corruption
