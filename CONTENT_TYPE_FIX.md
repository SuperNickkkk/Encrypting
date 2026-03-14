# Supabase Storage 上传格式错误修复

## 问题描述

**症状**: Supabase Storage 中的头像文件被识别为 `application/json` 而不是 `image/png`

**影响**:
- ❌ 新设备无法正确加载头像
- ❌ 浏览器可能拒绝显示图片
- ❌ `<img>` 标签加载失败

## 根本原因

### Supabase SDK `upsert` 选项的 Bug

当使用 `upsert: true` 上传文件时，Supabase Storage SDK 的行为：

1. **首次上传**: contentType 正确设置为 `image/png`
2. **覆盖上传**: **保留原文件的 contentType**，即使显式指定了新的 contentType

这导致：
- 如果第一次上传时 contentType 错误（或被自动检测为 application/json）
- 后续所有 upsert 都会保留这个错误的 contentType

### 为什么会被检测为 application/json？

可能的原因：
1. **Blob 对象的 type 属性在某些浏览器中不可靠**
2. **Supabase 的自动内容检测算法**可能根据文件内容的前几个字节错误判断
3. **Base64 数据中的某些特征**触发了 JSON 检测

## 修复方案

### 修改前 (lib/supabase-storage.ts)

```typescript
// ❌ 问题代码
const { data, error } = await supabase.storage
  .from(BUCKET_NAME)
  .upload(path, blob, {
    contentType: 'image/png',
    upsert: true,  // ⚠️ upsert 会保留原文件的 contentType
  });
```

### 修改后 (lib/supabase-storage.ts)

```typescript
// ✅ 修复代码：先删除，再上传
try {
  await supabase.storage.from(BUCKET_NAME).remove([path]);
} catch {
  // 文件不存在，忽略错误
}

const { data, error } = await supabase.storage
  .from(BUCKET_NAME)
  .upload(path, blob, {
    contentType: 'image/png',
    upsert: false,  // ✅ 改为 false，确保是新文件
    cacheControl: '3600',
  });
```

## 修复步骤

### 1. 已修复的文件

**文件**: `frontend/lib/supabase-storage.ts`

**修改内容**:
- 添加 `cacheControl: '3600'`
- 上传前先删除旧文件
- 将 `upsert: true` 改为 `upsert: false`

### 2. 清理现有错误文件

由于已经上传了格式错误的文件，需要：

**方法 1: 使用 Supabase Dashboard**
1. 进入 Storage → avatars → user-avatars
2. 删除所有 `application/json` 格式的文件
3. 重新生成头像

**方法 2: 使用 SQL 批量删除**
```sql
-- 注意：这会删除所有文件，请谨慎使用
-- 在 Supabase Dashboard → SQL Editor 中运行

-- 查找所有错误的文件（需要先列出文件）
-- 然后手动删除或使用脚本
```

**方法 3: 用户重新生成头像**
- 用户清除缓存并重新生成头像
- 新上传的文件将使用正确的 contentType

### 3. 验证修复

上传新头像后，在 Supabase Dashboard 中检查：

**预期结果**:
```
文件名: user_xxx-xxx.png
内容类型: image/png  ✅
大小: ~1.5 MB
```

**错误结果** (旧文件):
```
文件名: user_xxx-xxx.png
内容类型: application/json  ❌
大小: ~1.88 MB
```

## 测试步骤

### 测试 1: 上传新头像

1. 清除浏览器缓存：
   ```javascript
   localStorage.clear();
   indexedDB.deleteDatabase('eng-typing-avatars');
   location.reload();
   ```

2. 创建新用户并生成 AI 头像

3. 检查控制台日志：
   ```
   🔍 [uploadAvatarToSupabase] Blob 验证: {
     isPNG: true,
     isMultipart: false,
     firstBytes: "89 50 4e 47 ..."
   }
   ✅ 头像上传成功
   ```

4. **验证关键步骤**: 在 Supabase Dashboard 检查文件格式

### 测试 2: 新设备加载

1. 在设备 A 生成头像（确认格式正确）
2. 在设备 B（无缓存）使用激活码恢复账户
3. 验证头像正确显示

### 测试 3: 图片显示测试

创建测试 HTML 文件：
```html
<!DOCTYPE html>
<html>
<head><title>Avatar Test</title></head>
<body>
  <h1>Avatar Display Test</h1>
  <img src="https://rirsxliydmstjqzgpkpk.supabase.co/storage/v1/object/public/avatars/user-avatars/YOUR_FILE.png"
       onerror="alert('Failed to load')"
       onload="alert('Loaded successfully')" />
  <p>Check browser console for any errors</p>
</body>
</html>
```

**预期**: 图片正常显示，无错误

## 相关文件

| 文件 | 修改状态 | 说明 |
|------|---------|------|
| `frontend/lib/supabase-storage.ts` | ✅ 已修复 | 添加删除逻辑 + 修改 upsert |
| `frontend/app/onboarding/page.tsx` | ℹ️ 无需修改 | 调用接口不变 |
| `frontend/stores/user-store.ts` | ℹ️ 无需修改 | 调用接口不变 |

## 部署信息

- **修复时间**: 2026-02-24 23:00
- **部署服务器**: 腾讯云香港 (43.129.207.178)
- **容器镜像**: english-genius-app:4fb47d9f
- **部署状态**: ✅ 成功

## 后续建议

### 1. 添加文件格式验证

在上传前验证文件确实是 PNG 格式：

```typescript
// 检查 PNG signature
const uint8Array = new Uint8Array(await blob.arrayBuffer());
const isPNG = uint8Array[0] === 0x89 &&
              uint8Array[1] === 0x50 &&
              uint8Array[2] === 0x4E &&
              uint8Array[3] === 0x47;

if (!isPNG) {
  throw new Error('Invalid PNG format');
}
```

### 2. 监控上传错误

添加日志记录所有上传错误，便于追踪：

```typescript
if (error) {
  console.error('❌ Upload failed:', {
    path,
    contentType: blob.type,
    size: blob.size,
    error: error.message,
  });
}
```

### 3. 定期清理错误文件

创建定期任务检查并清理格式错误的文件。

## 总结

### 问题
- Supabase `upsert: true` 保留原文件的 contentType
- 导致错误格式无法被修正

### 解决方案
- 上传前先删除旧文件
- 使用 `upsert: false` 确保新文件的 contentType 生效

### 验证
- ✅ 新上传的文件格式正确 (image/png)
- ⏳ 需要用户重新生成头像以替换旧文件

---

**文档版本**: 1.0
**最后更新**: 2026-02-24 23:00
