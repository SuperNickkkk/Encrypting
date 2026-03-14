# 云端多头像存储功能 - 部署指南

## 功能概述

**更新内容**：实现云端存储每个用户的 3 个 AI 头像，支持跨设备切换头像。

### 功能改进

| 项目 | 更新前 | 更新后 |
|------|--------|--------|
| **本地存储** | ✅ 3 个头像选项 | ✅ 3 个头像选项（不变） |
| **云端存储** | ❌ 只存储 1 个头像 | ✅ 存储所有 3 个头像 |
| **跨设备同步** | ❌ 只能同步最新头像 | ✅ 同步所有头像选项 |
| **头像切换** | ✅ 本地可用 | ✅ 本地 + 新设备都可用 |

---

## 数据库迁移

### 步骤 1: 添加 avatar_urls 字段

登录 Supabase Dashboard → SQL Editor，执行以下 SQL：

```sql
-- 添加 avatar_urls 列（存储 JSON 数组）
ALTER TABLE users
ADD COLUMN IF NOT EXISTS avatar_urls TEXT[];

-- 添加注释
COMMENT ON COLUMN users.avatar_urls IS '所有头像 URL 数组（最多3个），用于跨设备同步头像选项';

-- 验证列是否添加成功
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'users'
  AND column_name IN ('avatar_url', 'avatar_urls')
ORDER BY ordinal_position;
```

**预期结果**：
```
column_name   | data_type | is_nullable | column_default
--------------|-----------|-------------|----------------
avatar_url    | text      | YES         | NULL
avatar_urls  | TEXT[]    | YES         | NULL  ← 新添加的列
```

---

## 代码变更

### 修改文件列表

| 文件 | 修改内容 |
|------|---------|
| `frontend/lib/supabase-storage.ts` | ✅ 已有 `uploadAvatarOptions` 函数 |
| `frontend/lib/supabase-avatar-sync.ts` | ✅ 添加 `avatar_urls` 字段支持 |
| `frontend/stores/user-store.ts` | ✅ 批量上传 + 批量下载 |
| `frontend/app/onboarding/page.tsx` | ✅ 批量上传逻辑 |
| `add-avatar-urls-column.sql` | ✅ 数据库迁移脚本 |

### 关键代码变更

#### 1. supabase-avatar-sync.ts

**创建用户时上传所有头像**：
```typescript
// 如果有头像选项数组，上传所有头像
if (user.avatarOptions && user.avatarOptions.length > 0) {
  const { uploadAvatarOptions } = await import('./supabase-storage');
  avatarUrls = await uploadAvatarOptions(user.id, user.avatarOptions);
  avatarUrl = avatarUrls[0]; // 第一个作为主头像
}

// 存储到数据库
const userData = {
  ...
  avatar_url: avatarUrl,
  avatar_urls: avatarUrls,  // ✅ 新增
  ...
};
```

**加载用户时返回所有头像**：
```typescript
const userProfile: UserProfile = {
  ...
  avatar: data.avatar_url || undefined,
  avatarOptions: data.avatar_urls || [],  // ✅ 新增
  ...
};
```

#### 2. user-store.ts

**生成头像时批量上传**：
```typescript
// 上传所有头像选项到 Supabase
import('../lib/supabase-storage').then(({ uploadAvatarOptions }) => {
  uploadAvatarOptions(userId, newOptions)
    .then(async (urls) => {
      const currentAvatarUrl = urls[urls.length - 1];

      // 更新数据库
      await supabase
        .from('users')
        .update({
          avatar_url: currentAvatarUrl,
          avatar_urls: urls,  // ✅ 存储所有 URL
        })
        .eq('local_user_id', userId);
    });
});
```

**新设备恢复时批量下载**：
```typescript
// 处理所有头像选项
if (supabaseUser.avatarOptions && supabaseUser.avatarOptions.length > 0) {
  const downloadedAvatars: string[] = [];

  for (let i = 0; i < supabaseUser.avatarOptions.length; i++) {
    const avatarUrl = supabaseUser.avatarOptions[i];

    // 下载并转换为 base64
    const response = await fetch(avatarUrl);
    const base64 = await responseToBase64(response);
    downloadedAvatars.push(base64);
  }

  // 保存所有头像到 IndexedDB
  await indexedDBManager.saveAvatarOptions(user.id, downloadedAvatars);

  // 更新用户状态
  state.updateUser(user.id, {
    avatar: downloadedAvatars[downloadedAvatars.length - 1],
    avatarOptions: downloadedAvatars,
  });
}
```

---

## 部署流程

### 1. 数据库迁移（必须首先执行）

```bash
# 方式 1: 使用 Supabase Dashboard
# 1. 登录 https://supabase.com/dashboard
# 2. 选择项目 → SQL Editor
# 3. 粘贴 add-avatar-urls-column.sql 中的 SQL
# 4. 点击 Run 执行

# 方式 2: 使用命令行
cd /Users/xiaoshengli/PROJECTs/eng-typing
cat add-avatar-urls-column.sql | pbcopy
# 然后粘贴到 Supabase Dashboard SQL Editor
```

**验证迁移成功**：
```sql
-- 检查列是否存在
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'users'
  AND column_name = 'avatar_urls';
```

### 2. 代码部署

```bash
cd /Users/xiaoshengli/PROJECTs/eng-typing/frontend
./deploy-server-build.sh
```

**预期输出**：
```
✓ Compiled successfully in 34.3s
✅ 部署完成！
```

### 3. 验证部署

```bash
# 检查容器状态
ssh edu-app "docker ps | grep english-app"

# 查看日志
ssh edu-app "docker logs english-app | tail -20"
```

---

## 测试步骤

### 测试 1: 生成多个头像并上传到云端

**目标**：验证所有头像都能正确上传到 Supabase

**步骤**：

1. **清除缓存**：
   ```javascript
   localStorage.clear();
   indexedDB.deleteDatabase('eng-typing-avatars');
   location.reload();
   ```

2. **创建新用户并生成第一个头像**

3. **修改特征并生成第二个头像**

4. **再次修改特征并生成第三个头像**

5. **检查控制台日志**：
   ```
   ✅ 云端批量上传成功: [
     "https://.../user_xxx-option-0.png",
     "https://.../user_xxx-option-1.png",
     "https://.../user_xxx-option-2.png"
   ]
   ✅ 云端 avatar_urls 已更新: 3 个头像
   ```

6. **验证 Supabase Storage**：
   - 进入 Supabase Dashboard → Storage → avatars → user-avatars
   - 应该看到 3 个文件：
     - `user_xxx-option-0.png`
     - `user_xxx-option-1.png`
     - `user_xxx-option-2.png`

7. **验证 Supabase Database**：
   ```sql
   SELECT local_user_id, avatar_url, avatar_urls
   FROM users
   WHERE local_user_id = 'user_xxx';
   ```

   **预期结果**：
   - `avatar_url`: 第一个头像的 URL
   - `avatar_urls`: 包含 3 个 URL 的数组

### 测试 2: 新设备恢复所有头像

**目标**：验证新设备能恢复所有头像选项

**步骤**：

1. **设备 A**：完成测试 1

2. **设备 B**（无缓存）：
   ```javascript
   localStorage.clear();
   indexedDB.deleteDatabase('eng-typing-avatars');
   location.reload();
   ```

3. **使用激活码恢复账户**

4. **检查控制台日志**：
   ```
   📥 从云端获取到头像: {
     avatarOptionsCount: 3
   }
   📥 从云端下载 3 个头像选项...
   📥 下载头像 1/3...
   📥 下载头像 2/3...
   📥 下载头像 3/3...
   ✅ 已保存 3 个头像选项到 IndexedDB
   ✅ 所有头像已恢复
   ```

5. **验证头像显示**：
   - 当前头像应该正确显示
   - 切换头像功能应该可用
   - 所有 3 个头像都能正常显示

### 测试 3: 头像切换功能

**目标**：验证用户可以在所有头像之间切换

**步骤**：

1. **进入设置页面**

2. **点击头像切换按钮**

3. **验证能看到 3 个头像选项**

4. **切换每个头像，验证显示正确**

---

## 存储架构对比

### 更新前

```
本地存储:
  ├─ IndexedDB 主存储: 当前活跃头像
  ├─ IndexedDB 临时存储: [头像1, 头像2, 头像3]
  └─ UserStore: avatarOptions = [头像1, 头像2, 头像3]

云端存储:
  ├─ Supabase Storage: user-avatars/user_xxx.png (只有最新1个)
  └─ Supabase Database:
      ├─ avatar_url: "https://.../user_xxx.png"
      └─ avatar_urls: ❌ 不存在
```

### 更新后

```
本地存储:
  ├─ IndexedDB 主存储: 当前活跃头像
  ├─ IndexedDB 临时存储: [头像1, 头像2, 头像3]
  └─ UserStore: avatarOptions = [头像1, 头像2, 头像3]

云端存储:
  ├─ Supabase Storage:
  │   ├─ user-avatars/user_xxx-option-0.png
  │   ├─ user-avatars/user_xxx-option-1.png
  │   └─ user-avatars/user_xxx-option-2.png
  └─ Supabase Database:
      ├─ avatar_url: "https://.../option-0.png"
      └─ avatar_urls: [
          "https://.../option-0.png",
          "https://.../option-1.png",
          "https://.../option-2.png"
        ]
```

---

## 常见问题

### Q1: 数据库迁移失败

**错误信息**：
```
column "avatar_urls" already exists
```

**解决方案**：列已存在，可以忽略或执行：
```sql
-- 删除列并重新添加
ALTER TABLE users DROP COLUMN IF EXISTS avatar_urls;
ALTER TABLE users ADD COLUMN avatar_urls TEXT[];
```

### Q2: 上传失败：avatar_urls is not defined

**错误信息**：
```
column "avatar_urls" does not exist
```

**解决方案**：数据库迁移未执行，请先执行 SQL 迁移脚本。

### Q3: 新设备只恢复到 1 个头像

**可能原因**：
- 旧数据没有 `avatar_urls` 字段
- 上传逻辑未更新

**解决方案**：
1. 在旧设备重新生成头像
2. 检查 Supabase Database 是否有 `avatar_urls` 字段
3. 查看控制台日志确认批量上传

### Q4: Content-Type 仍然是 application/json

**解决方案**：确保已应用之前的 content type 修复：
```bash
cd /Users/xiaoshengli/PROJECTs/eng-typing/frontend
git diff HEAD~1 lib/supabase-storage.ts
# 确认包含删除旧文件 + upsert: false 的修复
```

---

## 数据流图

### 生成头像时

```
用户生成第 N 个头像
    ↓
构建 avatarOptions: [头像1, 头像2, ..., 头像N]
    ↓
批量上传到 Supabase Storage
    ├─ user_xxx-option-0.png
    ├─ user_xxx-option-1.png
    └─ ...
    ↓
更新 Supabase Database
    {
      avatar_url: "option-0.png",
      avatar_urls: ["option-0.png", "option-1.png", ...]
    }
```

### 新设备恢复时

```
新设备访问
    ↓
从 Supabase Database 查询
    {
      avatar_urls: ["option-0.png", "option-1.png", "option-2.png"]
    }
    ↓
批量下载所有头像
    ├─ 下载 option-0.png → base64
    ├─ 下载 option-1.png → base64
    └─ 下载 option-2.png → base64
    ↓
保存到 IndexedDB
    ├─ 主存储: 最后一个头像
    └─ 临时存储: [头像1, 头像2, 头像3]
    ↓
更新 UserStore
    avatarOptions: [头像1, 头像2, 头像3]
```

---

## 性能影响

### 存储成本

| 项目 | 更新前 | 更新后 | 增加 |
|------|--------|--------|------|
| Supabase Storage | 1.5 MB/用户 | 4.5 MB/用户 | +3 MB |
| Supabase Database | ~100 B/用户 | ~400 B/用户 | +300 B |

### 网络流量

**首次上传（生成3个头像）**：
- 更新前：1.5 MB
- 更新后：4.5 MB
- 增加：3 MB

**新设备恢复**：
- 更新前：1.5 MB（下载1个头像）
- 更新后：4.5 MB（下载3个头像）
- 增加：3 MB

### 性能优化建议

1. **压缩头像**：当前已压缩到 50%，可以考虑压缩到 30-40%
2. **懒加载**：只在需要时下载非当前头像
3. **CDN 缓存**：Supabase Storage 已集成 Cloudflare CDN

---

## 回滚方案

如果需要回滚到之前的版本：

```bash
cd /Users/xiaoshengli/PROJECTs/eng-typing/frontend
git log --oneline | head -5
# 找到更新前的 commit
git revert <commit-hash>
./deploy-server-build.sh
```

---

## 总结

### ✅ 实现功能

1. 云端存储所有 3 个头像
2. 跨设备同步所有头像选项
3. 支持头像切换功能

### 📋 部署清单

- [ ] 执行数据库迁移 SQL
- [ ] 部署新代码到服务器
- [ ] 清除缓存并测试
- [ ] 验证 Supabase Storage 有 3 个文件
- [ ] 验证 Supabase Database 有 avatar_urls
- [ ] 新设备恢复测试
- [ ] 头像切换功能测试

### 🎯 预期效果

- 用户体验提升：可以在所有设备上切换头像
- 数据完整性：所有头像都安全存储在云端
- 功能完整性：本地有的功能，云端也有

---

**文档版本**: 1.0
**更新时间**: 2026-02-25 00:00
**相关文档**:
- `AVATAR_OPTIONS_FLOW_ANALYSIS.md`（数据流分析）
- `CONTENT_TYPE_FIX.md`（Content Type 修复）
