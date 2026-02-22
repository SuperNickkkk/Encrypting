# Supabase 数据库设置完整指南

## ✅ 已完成的工作

### 1. 环境变量配置
已更新 `frontend/.env.local`：
```env
NEXT_PUBLIC_SUPABASE_URL=https://rirsxliydmstjqzgpkpk.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 2. 云端存储代码
已创建以下文件：
- `lib/supabase-storage.ts` - Supabase Storage 操作
- `lib/supabase-avatar-sync.ts` - 用户数据同步
- `app/onboarding/page.tsx` - 已集成云端上传

### 3. 本地备份机制
- IndexedDB 作为本地备份
- 自动降级（网络失败时使用本地）

## 🚀 快速设置（3 步）

### 方式 A：自动化脚本（推荐）

#### 步骤 1：在浏览器控制台运行验证脚本

1. 打开你的应用或新标签页
2. 按 F12 打开开发者工具
3. 切换到 Console 标签
4. 复制并运行 `verify-supabase-setup.js` 的内容

或直接运行：

```javascript
fetch('/verify-supabase-setup.js')
  .then(r => r.text())
  .then(eval);
```

#### 步骤 2：按提示创建 bucket

如果验证失败，脚本会自动：
1. 打开 Supabase Dashboard
2. 显示需要执行的 SQL
3. 复制 SQL 到 SQL Editor 执行

#### 步骤 3：重新验证

再次运行验证脚本，确认所有测试通过。

---

### 方式 B：手动设置

#### 步骤 1：访问 Supabase Dashboard

打开：https://rirsxliydmstjqzgpkpk.supabase.co

登录后进入项目。

#### 步骤 2：打开 SQL Editor

在左侧菜单找到 "SQL Editor"，点击进入。

#### 步骤 3：执行设置 SQL

点击 "New query"，粘贴以下 SQL 并点击 "Run"：

```sql
-- ============================================
-- Supabase 头像存储设置
-- ============================================

-- 1. 创建 avatars storage bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'avatars'
  ) THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('avatars', 'avatars', true);
    RAISE NOTICE '✅ avatars bucket 已创建';
  ELSE
    UPDATE storage.buckets SET public = true WHERE id = 'avatars';
    RAISE NOTICE '✅ avatars bucket 已更新为 public';
  END IF;
END $$;

-- 2. 设置 RLS policies
DROP POLICY IF EXISTS "Allow public avatar uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public avatar viewing" ON storage.objects;

CREATE POLICY "Allow public avatar uploads"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "Allow public avatar viewing"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'avatars');

-- 3. 验证
SELECT '✅ 设置完成！' as status;
```

#### 步骤 4：验证 bucket

1. 在左侧菜单找到 "Storage"
2. 点击进入
3. 应该看到 `avatars` bucket
4. 点击进入，确认是 public 的

#### 步骤 5：验证 policies

在 SQL Editor 运行：

```sql
SELECT
  policy_name,
  table_name,
  operation
FROM pg_policies
WHERE tablename = 'objects';
```

应该看到：
- Allow public avatar uploads
- Allow public avatar viewing

## ✅ 验证设置

### 测试上传

在浏览器控制台运行：

```javascript
// 测试上传
const testData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

fetch('/api/test-upload', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify { avatar: testData }
})
.then(r => r.json())
.then(console.log);
```

或在 onboarding 页面直接测试：
1. 生成头像
2. 完成引导
3. 检查 Supabase Dashboard → Storage → avatars
4. 应该看到上传的头像文件

## 📊 数据流程

### Onboarding 流程

```
1. 用户生成头像
   ↓
2. 保存到 IndexedDB（临时）
   ↓
3. 用户点击"完成"
   ↓
4. 上传到 Supabase Storage
   ↓
5. 获取 avatar_url
   ↓
6. 创建 Supabase 用户记录
   ↓
7. 更新本地用户 avatar 字段
   ↓
8. 清理 IndexedDB 临时数据
```

### 刷新页面流程

```
1. 从 localStorage 快速加载（占位符）
   ↓
2. 从 Supabase 加载完整数据
   ↓
3. 用 avatar_url 替换占位符
   ↓
4. 显示完整头像
```

## 🧪 完整测试

### 测试 1：基础上传

1. 访问 `/english/onboarding`
2. 完成 profile 设置
3. 生成头像
4. 完成引导
5. 检查控制台：应该看到 "上传成功"
6. 打开 Supabase Dashboard → Storage → avatars
7. 应该看到上传的头像文件

### 测试 2：刷新恢复

1. 在测试 1 的基础上
2. 刷新页面
3. 应该看到头像从云端恢复
4. 控制台显示："从 Supabase 恢复用户头像"

### 测试 3：跨设备同步

1. 在设备 A 生成头像
2. 打开 Supabase Dashboard
3. 查看 users 表，找到 avatar_url
4. 在设备 B 登录
5. 应该自动加载相同的头像

## 📁 文件结构

```
eng-typing/
├── frontend/
│   ├── .env.local                          ✅ 已配置
│   ├── lib/
│   │   ├── supabase-storage.ts             ✅ 新建
│   │   ├── supabase-avatar-sync.ts         ✅ 新建
│   │   └── indexed-db.ts                   ✅ 已修改
│   ├── hooks/
│   │   └── useOnboardingAvatars.ts         ✅ 已修改
│   ├── stores/
│   │   └── user-store.ts                   ✅ 已修改
│   └── app/
│       └── onboarding/
│           └── page.tsx                    ✅ 已修改
├── setup-supabase-browser.js               📝 设置脚本
├── verify-supabase-setup.js                📝 验证脚本
└── SUPABASE-SETUP-GUIDE.md                 📝 本文档
```

## 🔧 故障排除

### 问题 1: 上传失败 "Bucket not found"

**解决**：
```sql
-- 在 Supabase SQL Editor 执行
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true);
```

### 问题 2: 上传失败 "Permission denied"

**解决**：
```sql
-- 在 Supabase SQL Editor 执行
CREATE POLICY "Allow public avatar uploads"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'avatars');
```

### 问题 3: 头像不显示

**检查**：
1. bucket 是否是 public 的？
   ```sql
   SELECT public FROM storage.buckets WHERE id = 'avatars';
   -- 应该返回 true
   ```

2. avatar_url 是否正确？
   ```sql
   SELECT id, username, avatar_url FROM users;
   ```

3. 网络是否可以访问 URL？
   ```javascript
   fetch(avatarUrl).then(r => console.log(r.status));
   // 应该返回 200
   ```

## 📈 成本估算

### Supabase 免费套餐
- 500 MB 存储
- 1 GB 带宽/月
- 50,000 API 请求/月

### 头像存储估算
- 单个压缩头像：~50 KB
- 每用户 3 个头像：~150 KB
- **100 用户**：~15 MB ✅ 免费套餐
- **1000 用户**：~150 MB ✅ 免费套餐
- **3000 用户**：~450 MB ✅ 免费套餐

### 何时需要付费
- 超过 500 MB 存储
- Pro 套餐：$25/月
  - 8 GB 存储
  - 50 GB 带宽/月

## ✅ 设置检查清单

- [ ] `.env.local` 已配置 Supabase 凭证
- [ ] `avatars` bucket 已创建
- [ ] bucket 是 public 的
- [ ] RLS policies 已设置
- [ ] 可以成功上传测试文件
- [ ] 可以通过 URL 访问上传的文件
- [ ] Onboarding 流程上传成功
- [ ] 刷新页面后头像恢复
- [ ] 控制台无错误

## 🎉 完成后的效果

设置完成后，你的应用将实现：

1. ✅ **永久存储**：头像保存在云端，不会丢失
2. ✅ **刷新恢复**：刷新页面自动从云端加载
3. ✅ **跨设备同步**：在不同设备上显示相同头像
4. ✅ **本地备份**：IndexedDB 作为离线备份
5. ✅ **自动降级**：网络失败时使用本地存储

---

## 🚀 下一步

设置完成后，你可以：

1. 测试完整的 onboarding 流程
2. 验证头像上传和恢复
3. 添加头像编辑功能
4. 实现头像历史记录
5. 添加头像相册功能

**需要帮助？** 查看 `CLOUD-AVATAR-SOLUTION.md` 了解详细架构。
