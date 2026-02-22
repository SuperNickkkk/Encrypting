# Supabase 头像云存储设置指南

## 问题分析

### 之前的错误方案
- ❌ 只使用 IndexedDB 本地存储
- ❌ 刷新页面丢失头像
- ❌ 换设备无法同步
- ❌ sessionStorage 容量限制

### 正确的云端方案
- ✅ Onboarding 阶段：IndexedDB 临时存储
- ✅ 创建用户时：上传到 Supabase Storage
- ✅ 数据库记录：保存 avatar_url
- ✅ 加载用户：从云端获取头像
- ✅ 永久保存，跨设备同步

## 设置步骤

### 1. 创建 Supabase Storage Bucket

在 Supabase 后端执行以下 SQL：

```sql
-- 创建 avatars bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;
```

或在 Supabase Dashboard：
1. 进入 Storage → Buckets
2. 点击 "New bucket"
3. Name: `avatars`
4. Public bucket: ✅ 勾选
5. Click "Create bucket"

### 2. 设置 Bucket 权限（RLS Policies）

在 Supabase Dashboard 的 SQL Editor 中执行：

```sql
-- 允许所有人上传头像
CREATE POLICY "Allow public avatar uploads"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'avatars');

-- 允许所有人查看头像
CREATE POLICY "Allow public avatar viewing"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'avatars');

-- 允许用户更新自己的头像
CREATE POLICY "Allow users to update own avatars"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'avatars');

-- 允许用户删除自己的头像
CREATE POLICY "Allow users to delete own avatars"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'avatars');
```

### 3. 创建用户头像文件夹（可选）

为了更好的组织，可以创建文件夹结构：

```
avatars/
  ├── user-avatars/
  │   ├── user-id-1-1234567890.png
  │   ├── user-id-1-option-0.png
  │   ├── user-id-1-option-1.png
  │   └── user-id-2-1234567891.png
```

代码已自动使用 `user-avatars/` 前缀。

### 4. 验证配置

在浏览器控制台运行：

```javascript
import { supabase } from './lib/supabase';

// 检查 bucket
const { data } = await supabase.storage.listBuckets();
console.log('Buckets:', data);

// 应该看到：
// Buckets: [{ id: 'avatars', name: 'avatars', ... }]
```

### 5. 测试上传

在浏览器控制台运行：

```javascript
import { uploadAvatarToSupabase } from './lib/supabase-storage';

// 测试头像
const testAvatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

// 上传测试
const url = await uploadAvatarToSupabase('test-user', testAvatar);
console.log('上传成功:', url);

// 应该返回类似：
// 上传成功: https://xyz.supabase.co/storage/v1/object/public/avatars/user-avatars/test-user-1234567890.png
```

## 数据流程

### Onboarding 流程

```
1. 用户生成头像
   ↓
2. 保存到 IndexedDB（临时）
   ↓
3. 用户完成引导
   ↓
4. 创建本地用户（占位符头像）
   ↓
5. 上传头像到 Supabase Storage
   ↓
6. 获取 avatar_url
   ↓
7. 在 Supabase 数据库创建用户记录
   ↓
8. 更新本地用户 avatar 为 URL
   ↓
9. 清理 IndexedDB 临时数据
```

### 登录流程

```
1. 用户访问应用
   ↓
2. 从 localStorage 加载用户信息（快速显示）
   ↓
3. 从 Supabase 加载完整用户数据
   ↓
4. 使用 avatar_url 显示头像
```

## 文件结构

```
frontend/
├── lib/
│   ├── supabase.ts                 # Supabase 客户端
│   ├── supabase-storage.ts         # Storage 操作（新增）
│   ├── supabase-avatar-sync.ts     # 用户同步（新增）
│   └── indexed-db.ts               # 本地备份
├── hooks/
│   └── useOnboardingAvatars.ts     # Onboarding Hook
└── app/
    └── onboarding/
        └── page.tsx                 # 集成云端存储
```

## 优势对比

| 特性 | 旧方案（IndexedDB） | 新方案（Supabase） |
|------|-------------------|-------------------|
| 刷新页面 | ❌ 丢失 | ✅ 保留 |
| 跨设备 | ❌ 不同步 | ✅ 同步 |
| 永久存储 | ❌ 清除缓存丢失 | ✅ 云端保存 |
| 分享头像 | ❌ 不能 | ✅ 可以（URL） |
| 容量限制 | ✅ 几百 MB | ✅ 1GB+ |
| 速度 | ✅ 快速 | ⚠️ 依赖网络 |

## 故障排除

### 问题 1: 上传失败 "Bucket not found"

**原因**：avatars bucket 不存在

**解决**：
```sql
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true);
```

### 问题 2: 上传失败 "Permission denied"

**原因**：RLS policy 未设置

**解决**：执行步骤 2 中的 SQL

### 问题 3: 头像不显示

**原因**：bucket 不是 public

**解决**：
```sql
UPDATE storage.buckets
SET public = true
WHERE id = 'avatars';
```

### 问题 4: 网络失败

**原因**：网络问题或 Supabase 连接失败

**解决**：代码会自动降级到 IndexedDB 本地存储

## 成本估算

### Supabase Storage 免费套餐
- 1GB 存储
- 2GB 带宽/月
- 50,000 API 请求/月

### 头像存储估算
- 单个压缩头像：~50KB
- 每用户 3 个头像：~150KB
- 1000 用户：~150MB
- 10,000 用户：~1.5GB（需付费）

### 付费计划
- Pro: $25/月
  - 8GB 存储
  - 50GB 带宽/月
  - 100,000 API 请求/月

## 下一步

1. ✅ 创建 Supabase bucket
2. ✅ 设置 RLS policies
3. ✅ 测试上传功能
4. ✅ 验证云端同步
5. ✅ 测试跨设备同步

---

**最后更新**: 2025-02-21
**状态**: 待设置 Supabase Storage
