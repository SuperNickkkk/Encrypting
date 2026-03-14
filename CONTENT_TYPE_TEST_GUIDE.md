# Content Type 修复验证指南

## 修复内容

根据 Supabase 官方文档，已修复 `contentType` 传递问题。

### 修改点

**文件**: `frontend/lib/supabase-storage.ts`

1. **添加详细日志**:
   ```typescript
   console.log(`🔍 Blob 信息: type=${blob.type}, size=${blob.size}`);
   console.log('📤 上传选项:', uploadOptions);
   ```

2. **先删除后上传**（避免 upsert 保留旧的 contentType）

3. **显式传递 contentType**（符合官方文档要求）

## 验证步骤

### 步骤 1: 清除缓存

在浏览器控制台执行：
```javascript
localStorage.clear();
indexedDB.deleteDatabase('eng-typing-avatars');
location.reload();
```

### 步骤 2: 创建新用户并生成头像

1. 访问 http://43.129.207.178/english/
2. 创建新用户
3. 生成 AI 头像
4. 打开浏览器控制台

### 步骤 3: 检查日志

**预期日志**:
```
📤 上传头像到 Supabase: user-avatars/user_xxx-xxx.png
🔍 Blob 信息: type=image/png, size=1536000
🗑️ 旧文件已删除（如果存在）
📤 上传选项: { contentType: 'image/png', upsert: false, cacheControl: '3600' }
✅ 头像上传成功: https://...
```

**关键点**:
- ✅ `Blob.type` 应该是 `image/png`
- ✅ `contentType` 应该是 `image/png`
- ✅ `upsert` 应该是 `false`

### 步骤 4: 验证 Supabase Storage

1. 登录 Supabase Dashboard
2. 进入 Storage → avatars → user-avatars
3. 找到刚上传的文件
4. 检查文件属性

**预期结果**:
```
文件名: user_xxx-xxx.png
内容类型: image/png  ✅ (不是 application/json)
大小: ~1.5 MB
```

### 步骤 5: 测试图片显示

创建测试 HTML 文件：

```html
<!DOCTYPE html>
<html>
<head><title>Avatar Test</title></head>
<body>
  <h1>Avatar Display Test</h1>
  <p>Testing avatar URL: <span id="url"></span></p>
  <img id="avatar" style="max-width: 200px;" />
  <p id="status"></p>

  <script>
    // 替换为你的实际 URL
    const avatarUrl = 'https://rirsxliydmstjqzgpkpk.supabase.co/storage/v1/object/public/avatars/user-avatars/YOUR_FILE.png';

    document.getElementById('url').textContent = avatarUrl;
    document.getElementById('avatar').src = avatarUrl;

    document.getElementById('avatar').onload = function() {
      document.getElementById('status').textContent = '✅ Avatar loaded successfully!';
      document.getElementById('status').style.color = 'green';
    };

    document.getElementById('avatar').onerror = function() {
      document.getElementById('status').textContent = '❌ Failed to load avatar';
      document.getElementById('status').style.color = 'red';
      console.error('Avatar load failed. Check:');
      console.error('- URL is correct');
      console.error('- File exists in Supabase Storage');
      console.error('- Content type is image/png (not application/json)');
    };
  </script>
</body>
</html>
```

### 步骤 6: 测试跨设备加载

1. 在设备 A 完成步骤 1-3
2. 在设备 B（无缓存）使用激活码恢复账户
3. 检查控制台日志

**预期日志**:
```
📥 用户 {username} 本地无头像，尝试从云端恢复...
🔍 从云端获取到头像: { startsWithHttp: true, ... }
✅ 头像已缓存到本地 IndexedDB
```

## 故障排查

### 问题 1: 日志显示 `Blob.type` 不是 `image/png`

**可能原因**:
- base64 数据格式错误
- DALL-E API 返回格式变化

**解决方案**:
检查 `base64ToBlob` 函数是否正确解析 data URI

### 问题 2: Supabase 中仍显示 `application/json`

**可能原因**:
- 旧文件未删除
- 上传了错误的文件

**解决方案**:
1. 在 Supabase Dashboard 手动删除错误的文件
2. 清除本地缓存
3. 重新生成头像

### 问题 3: 图片无法显示

**检查清单**:
- [ ] URL 正确（可以在浏览器直接访问）
- [ ] Content type 是 `image/png`
- [ ] 文件大小正常（~1.5 MB）
- [ ] 浏览器控制台无 CORS 错误

## 技术细节

### Supabase 官方文档引用

```javascript
// 官方推荐方式
await supabase.storage
  .from('bucket_name')
  .upload('file_path', file, {
    contentType: 'image/jpeg',  // ✅ 显式指定
  });
```

### 我们的实现

```typescript
// ✅ 正确实现
const uploadOptions = {
  contentType: 'image/png',  // 显式指定
  upsert: false,             // 先删除后上传
  cacheControl: '3600',
};

await supabase.storage
  .from(BUCKET_NAME)
  .upload(path, blob, uploadOptions);
```

### 为什么之前会失败？

1. **`upsert: true` 的副作用**:
   - Supabase 可能保留原文件的 metadata
   - 包括错误的 contentType

2. **Blob 对象的 type 属性**:
   - 某些浏览器可能不正确传递 Blob.type
   - Supabase 可能忽略 Blob.type 而使用自动检测

3. **自动检测失败**:
   - 如果文件内容特征类似 JSON
   - Supabase 可能错误识别为 `application/json`

## 部署信息

- **部署时间**: 2026-02-24 23:15
- **服务器**: 香港服务器 (43.129.207.178)
- **容器镜像**: english-genius-app:81585fd
- **测试地址**: http://43.129.207.178/english/

## 下一步

请按上述步骤测试，并反馈：
1. 控制台日志内容
2. Supabase Storage 中的文件属性
3. 图片是否能正常显示

---

**文档版本**: 2.0
**最后更新**: 2026-02-24 23:15
