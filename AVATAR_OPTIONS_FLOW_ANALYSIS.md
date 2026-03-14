# AI 头像生成与存储完整数据流分析

## 概述

本文档详细分析用户生成 AI 头像的完整数据链路，包括：
- **三次生成额度**机制
- **多个头像选项**的存储策略
- **本地存储**（IndexedDB）与**云端存储**（Supabase）的协同

---

## 数据架构概览

```
┌─────────────────────────────────────────────────────────────────┐
│                        用户头像数据存储                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                   本地存储（浏览器）                        │  │
│  ├───────────────────────────────────────────────────────────┤  │
│  │  1. IndexedDB (eng-typing-avatars)                        │  │
│  │     - 主存储：user_id → { compressed, original }            │  │
│  │     - 临时存储：user_id_option_N → { avatar, index }        │  │
│  │                                                              │  │
│  │  2. localStorage (eng-typing-users)                         │  │
│  │     - UserStore 状态：avatarOptions[3 个头像]                │  │
│  │     - avatar: '🎨' 占位符（实际数据在 IndexedDB）            │  │
│  └───────────────────────────────────────────────────────────┘  │
│                            ↕ 同步                               │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                   云端存储（Supabase）                       │  │
│  ├───────────────────────────────────────────────────────────┤  │
│  │  1. Supabase Storage (avatars bucket)                      │  │
│  │     - 文件：user-avatars/{userId}-{timestamp}.png          │  │
│  │     - 只存储当前活跃头像（最新生成）                        │  │
│  │                                                              │  │
│  │  2. Supabase Database (users table)                         │  │
│  │     - avatar_url: 'https://...' (单个 URL)                 │  │
│  │     - ❌ 不存储 avatarOptions（仅存储当前头像）              │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 核心数据结构

### UserProfile（用户档案）

```typescript
interface UserProfile {
  id: string;
  username: string;

  // 当前活跃头像（压缩后的 base64）
  avatar?: string;

  // 头像选项数组（最多 3 个，都是压缩后的 base64）
  avatarOptions?: string[];

  // 头像生成特征（用于重新生成）
  avatarFeatures?: ZootopiaFeatures;

  // 标记头像在 IndexedDB 中
  _avatarInIndexedDB?: boolean;

  // 缓存的云端 URL
  _cloudAvatarUrl?: string;
}
```

### IndexedDB 存储结构

#### 主存储 (avatars store)

```typescript
interface AvatarRecord {
  userId: string;
  avatar: string;        // 压缩后的头像（用于显示）
  originalAvatar?: string; // 原始头像（用于下载）
  timestamp: number;
}
```

**特点**：
- 每个用户只有一条记录（按 userId 覆盖）
- 存储当前活跃头像
- 支持压缩版和原始版

#### 临时存储 (temp-avatars store)

```typescript
interface TempAvatarRecord {
  key: string;  // 格式：user_{userId}_option_{index}
  avatar: string;
  timestamp: number;
  index: number;
  features: object;
  style: string;
}
```

**特点**：
- 每个用户的每个选项都有独立记录
- 支持多个头像选项
- 用于刷新后恢复 `avatarOptions`

---

## 完整数据流

### 流程 1：用户首次生成头像

```
用户点击"生成头像"
    ↓
app/onboarding/page.tsx: handleGenerateAvatar()
    ├─ 调用 DALL-E API
    └─ result.avatar = "data:image/png;base64,..." (原始分辨率，~1.5MB)
    ↓
image-compressor.ts: smartCompressAvatar()
    ├─ 压缩到 50% 质量
    └─ compressedAvatar = "data:image/png;base64,..." (~150KB)
    ↓
[user-store.ts:222] IndexedDB 保存
    ├─ indexedDBManager.saveAvatar(userId, compressedAvatar, result.avatar)
    └─ avatars store: userId → { avatar: compressed, original: result }
    ↓
[user-store.ts:225-233] 构建 avatarOptions 数组
    ├─ 过滤掉旧的 SVG/emoji 头像
    ├─ 添加新的 compressedAvatar
    └─ 保留最后 3 个：[avatar1, avatar2, avatar3]
    ↓
[user-store.ts:235] 更新 UserStore
    ├─ avatar: compressedAvatar (当前活跃头像)
    ├─ avatarOptions: [avatar1, avatar2, avatar3]
    └─ _avatarInIndexedDB: true
    ↓
[user-store.ts:245] 保存 avatarOptions 到 IndexedDB
    ├─ indexedDBManager.saveAvatarOptions(userId, avatarOptions)
    └─ temp-avatars store: { userId_option_0, userId_option_1, userId_option_2 }
    ↓
[user-store.ts:250] 后台上传到 Supabase（不阻塞）
    ├─ uploadAvatarToSupabase(userId, result.avatar)  ← 上传原始版
    ├─ Supabase Storage: user-avatars/{userId}-{timestamp}.png
    └─ 返回 public URL
    ↓
[user-store.ts:254] 更新云端 URL 缓存
    ├─ _cloudAvatarUrl: "https://..."
    └─ _lastSyncTime: Date.now()
    ↓
[user-store.ts:261] 更新 Supabase 数据库
    ├─ UPDATE users SET avatar_url = 'https://...'
    └─ WHERE local_user_id = userId
```

### 流程 2：用户第二次生成头像

```
用户再次点击"生成头像"（修改特征后）
    ↓
app/onboarding/page.tsx: handleGenerateAvatar()
    ├─ 生成新的 result.avatar (原始版)
    └─ 压缩得到 compressedAvatar
    ↓
[user-store.ts:445-450] 更新 avatarOptions
    ├─ 获取当前选项：[avatar1] (假设第一次只有1个)
    ├─ 过滤 AI 头像：[avatar1]
    ├─ 添加新头像：[avatar1, avatar2]
    └─ 保留最后 3 个：[avatar1, avatar2]
    ↓
[user-store.ts:222] IndexedDB 覆盖保存
    └─ avatars store: userId → { avatar: avatar2, original: result2 }
    ↓
[user-store.ts:461] avatarOptions 保存到 IndexedDB
    └─ temp-avatars store: { userId_option_0, userId_option_1 }
    ↓
[user-store.ts:468] 上传新头像到 Supabase
    └─ Supabase Storage: user-avatars/{userId}-newTimestamp.png (覆盖)
```

### 流程 3：用户第三次生成头像

```
用户第三次点击"生成头像"
    ↓
avatarOptions 更新为：[avatar1, avatar2, avatar3]
    ↓
IndexedDB 保存最新头像
    ↓
Supabase 上传最新头像
```

### 流程 4：用户第四次生成头像（超过额度）

```
用户第四次尝试生成
    ↓
[user-store.ts:450] avatarOptions 逻辑
    ├─ 当前选项：[avatar1, avatar2, avatar3]
    ├─ 添加新头像：[avatar1, avatar2, avatar3, avatar4]
    └─ slice(-3) → [avatar2, avatar3, avatar4]  ← 移除最旧的 avatar1
    ↓
IndexedDB 覆盖为 avatar4
    ↓
Supabase 上传 avatar4
```

---

## 存储策略详解

### 1. 本地存储（三层架构）

#### 第一层：UserStore（Zustand）

**位置**：`localStorage['eng-typing-users']`

**存储内容**：
```javascript
{
  currentUser: {
    avatar: '🎨',  // 占位符，实际数据在 IndexedDB
    avatarOptions: ['🎨', '🎨', '🎨'],  // 占位符
    _avatarInIndexedDB: true,
  }
}
```

**特点**：
- 使用占位符减少 localStorage 体积
- `avatarOptions` 也被替换为占位符（通过 partialize）

#### 第二层：IndexedDB 主存储

**位置**：`eng-typing-avatars` 数据库，`avatars` object store

**存储内容**：
```javascript
{
  userId: 'user_123',
  avatar: 'data:image/png;base64,...',  // 当前活跃头像（压缩版）
  originalAvatar: 'data:image/png;base64,...',  // 原始版（用于下载）
  timestamp: 1771945551686
}
```

**特点**：
- 每个用户只有一条记录（按 userId 覆盖）
- 存储最新生成的头像
- 支持双版本（压缩版显示 + 原始版下载）

#### 第三层：IndexedDB 临时存储

**位置**：`eng-typing-avatars` 数据库，`temp-avatars` object store

**存储内容**：
```javascript
[
  {
    key: 'user_123_option_0',
    avatar: 'data:image/png;base64,...',
    index: 0,
    timestamp: 1771945551000
  },
  {
    key: 'user_123_option_1',
    avatar: 'data:image/png;base64,...',
    index: 1,
    timestamp: 1771945552000
  },
  {
    key: 'user_123_option_2',
    avatar: 'data:image/png;base64,...',
    index: 2,
    timestamp: 1771945553000
  }
]
```

**特点**：
- 存储所有头像选项（最多 3 个）
- 刷新后恢复 `avatarOptions` 数组

### 2. 云端存储（两层架构）

#### 第一层：Supabase Storage

**位置**：`avatars` bucket，`user-avatars` 文件夹

**存储内容**：
```
user-avatars/
  ├─ user_123-1771945551000.png  (第一次生成的头像)
  ├─ user_123-1771945552000.png  (第二次生成的头像，覆盖)
  └─ user_123-1771945553000.png  (第三次生成的头像，覆盖)
```

**特点**：
- ⚠️ **只保留最新一个头像**
- 旧文件会被覆盖（通过先删除再上传）
- 每个用户只有一个文件

#### 第二层：Supabase Database

**位置**：`users` 表

**存储内容**：
```sql
{
  local_user_id: 'user_123',
  avatar_url: 'https://.../user-avatars/user_123-1771945553000.png',
  -- ⚠️ 没有 avatarOptions 字段
}
```

**特点**：
- 只存储当前头像的 URL
- ❌ **不存储 avatarOptions**
- ⚠️ **跨设备同步时只能恢复一个头像**

---

## 关键发现与潜在问题

### ⚠️ 问题 1：云端不保存 avatarOptions

**当前行为**：
- 本地：`avatarOptions` 存储在 IndexedDB 和 UserStore
- 云端：只存储当前头像 URL，不存储 `avatarOptions`

**影响**：
```
设备 A（生成3个头像）
  ├─ 本地：avatarOptions = [头像1, 头像2, 头像3]
  └─ 云端：avatar_url = 头像3
    ↓
设备 B（恢复账户）
  ├─ 本地：avatarOptions = [] (空数组)
  └─ 只能下载头像3
```

### ⚠️ 问题 2：Supabase Storage 覆盖机制

**当前行为**：
```typescript
// lib/supabase-storage.ts:69-73
try {
  await supabase.storage.from(BUCKET_NAME).remove([path]);
} catch {
  // 文件不存在，忽略
}
await supabase.storage.from(BUCKET_NAME).upload(path, blob, {
  upsert: false,  // 因为已删除，所以用 false
});
```

**影响**：
- 每次生成新头像都会删除旧文件
- 历史头像永久丢失
- 无法恢复之前生成的头像

### ⚠️ 问题 3：avatarOptions 的持久化策略

**当前行为**：
```typescript
// user-store.ts:407-424 (partialize 配置)
partialize: (state) => ({
  users: state.users.map(user => ({
    ...user,
    avatar: user._avatarInIndexedDB ? '🎨' : user.avatar,
    avatarOptions: undefined,  // ⚠️ 不保存到 localStorage
  })),
  currentUser: state.currentUser ? {
    ...state.currentUser,
    avatar: state.currentUser._avatarInIndexedDB ? '🎨' : state.currentUser.avatar,
    avatarOptions: undefined,  // ⚠️ 不保存到 localStorage
  } : null,
}),
```

**为什么这样做**：
- `avatarOptions` 可能包含 3 个大头像（每个 ~150KB）
- 存储到 localStorage 会超出 5MB 限制
- 因此只存占位符，实际数据在 IndexedDB

**恢复流程**：
```typescript
// user-store.ts:430-605 (onRehydrateStorage)
// 1. 从 localStorage 恢复用户档案（avatar: '🎨'）
// 2. 从 IndexedDB 加载实际头像
// 3. 从 IndexedDB temp-avatars 恢复 avatarOptions
```

---

## 数据流图总结

### 生成头像时的数据流

```
┌──────────────────────────────────────────────────────────────────┐
│                   用户生成头像的数据流                            │
└──────────────────────────────────────────────────────────────────┘

1. DALL-E API 生成
   result.avatar (原始 base64, ~1.5MB)
       ↓
2. 压缩
   compressedAvatar (~150KB)
       ↓
3. IndexedDB 主存储
   userId → { avatar: compressed, original: result }
       ↓
4. 构建 avatarOptions
   [old1, old2, compressed].slice(-3)
       ↓
5. IndexedDB 临时存储
   [userId_option_0, userId_option_1, userId_option_2]
       ↓
6. UserStore 更新
   avatar: compressed
   avatarOptions: [opt1, opt2, opt3]
       ↓
7. Supabase Storage 上传
   user-avatars/{userId}-{timestamp}.png (只上传原始版)
       ↓
8. Supabase Database 更新
   avatar_url: 'https://...'
```

### 跨设备同步时的数据流

```
┌──────────────────────────────────────────────────────────────────┐
│                   新设备恢复头像的数据流                          │
└──────────────────────────────────────────────────────────────────┘

1. 设备 A（源设备）
   IndexedDB: {
     avatars: { userId → { avatar: compressed, original } }
     temp-avatars: [option_0, option_1, option_2]
   }
   Supabase: {
     Storage: user-avatars/{userId}-{timestamp}.png
     Database: { avatar_url: 'https://...' }
   }
       ↓
2. 设备 B（新设备，无缓存）
   ├── 从 localStorage 恢复用户档案（avatar: '🎨'）
   ├── 从 IndexedDB 尝试加载 → ❌ 不存在
   ├── 从 Supabase Database 查询 → ✅ 找到 avatar_url
   ├── 从 Supabase Storage 下载 → ✅ 获得原始头像
   ├── 保存到 IndexedDB 主存储 → ✅ avatar
   └── avatarOptions → ❌ 空（云端没有存储）
```

---

## 优化建议

### 建议 1：云端存储所有头像选项

**方案 A**：Supabase Storage 多文件存储
```typescript
// 上传所有选项
for (let i = 0; i < avatarOptions.length; i++) {
  const path = `user-avatars/${userId}-option-${i}.png`;
  await uploadAvatarToSupabase(userId, avatarOptions[i], path);
}

// Supabase Database 存储所有 URL
{
  avatar_url: 'https://.../option-0.png',
  avatar_options: [
    'https://.../option-0.png',
    'https://.../option-1.png',
    'https://.../option-2.png'
  ]
}
```

**方案 B**：合并为单个文件
```typescript
// 将多个头像合并为一张图（类似 sprite sheet）
const mergedImage = mergeAvatarImages(avatarOptions);
await uploadAvatarToSupabase(userId, mergedImage);
```

### 建议 2：保留历史头像

```typescript
// 不删除旧文件，改为保留历史
const path = `user-avatars/${userId}/${Date.now()}.png`;
await supabase.storage.from(BUCKET_NAME).upload(path, blob);

// 数据库存储所有头像 URL
{
  current_avatar_url: 'https://...',
  avatar_history: [
    { url: 'https://...', timestamp: 1771945551000 },
    { url: 'https://...', timestamp: 1771945552000 },
    { url: 'https://...', timestamp: 1771945553000 }
  ]
}
```

### 建议 3：元数据存储优化

```sql
-- 创建 avatar_options 表
CREATE TABLE avatar_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  avatar_url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_user_id (user_id)
);

-- 存储所有头像选项
INSERT INTO avatar_options (user_id, avatar_url)
VALUES
  (user_id, 'https://.../option-0.png'),
  (user_id, 'https://.../option-1.png'),
  (user_id, 'https://.../option-2.png');
```

---

## 总结

### 当前架构优点

1. ✅ **本地存储完善**：三层架构确保数据可靠
2. ✅ **压缩优化**：压缩版显示 + 原始版下载
3. ✅ **性能优化**：占位符减少 localStorage 体积
4. ✅ **用户体验**：最多 3 个选项，避免选择困难

### 当前架构限制

1. ❌ **云端只存储最新头像**：`avatarOptions` 无法跨设备同步
2. ❌ **历史头像丢失**：每次生成都会覆盖旧文件
3. ❌ **单点故障**：如果 Supabase Storage 挂了，新设备无法恢复

### 数据链路完整性

| 存储位置 | 当前头像 | avatarOptions | 原始头像 | 历史记录 |
|---------|---------|---------------|---------|---------|
| UserStore | ✅ | ✅ | ❌ | ❌ |
| IndexedDB 主存储 | ✅ | ❌ | ✅ | ❌ |
| IndexedDB 临时存储 | ❌ | ✅ | ❌ | ❌ |
| Supabase Storage | ✅ | ❌ | ✅ | ❌ |
| Supabase Database | ✅ | ❌ | ❌ | ❌ |

---

**文档版本**: 1.0
**最后更新**: 2026-02-24 23:30
**分析者**: Claude (Sonnet 4.6)
