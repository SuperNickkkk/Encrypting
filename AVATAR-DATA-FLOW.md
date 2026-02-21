# 头像存储和显示完整逻辑梳理

## 📊 数据流概览

```
用户生成头像
    ↓
AI API (DALL-E) → base64 图片
    ↓
存储到 allGeneratedAvatars[] 数组
    ↓
💾 保存到 sessionStorage (防止刷新丢失)
    ↓
用户选择头像 → selectedAvatar
    ↓
创建用户时:
  - avatar: '🎨' (占位符) 或 SVG
  - avatarOptions: ['🎨', '🎨', ...]
  - _avatarInIndexedDB: true
    ↓
IndexedDB:
  - key: `avatar_${userId}`
  - value: base64 图片数据
    ↓
🧹 清理 sessionStorage
```

---

## 🔄 页面刷新处理

### 问题

用户在 Onboarding 过程中生成头像后刷新页面，所有已生成的头像都会丢失。

### 原因

- `allGeneratedAvatars` 和 `avatarCount` 是 React state
- 页面刷新后，所有 state 重置为初始值
- 用户需要重新生成头像

### 解决方案

使用 **sessionStorage** 临时保存头像数据：

**保存时机**:
- 每次生成新头像后
- `avatarCount` 更新时

**恢复时机**:
- 组件初始化时（useState 的函数初始化）
- 页面刷新后自动恢复

**清理时机**:
- 用户完成引导（currentStep === 'complete'）
- session 结束（关闭浏览器标签页）

### 数据结构

```typescript
// sessionStorage
{
  'onboarding_generated_avatars': '["data:image/...base64...", "..."]',
  'onboarding_avatar_count': '2'
}
```

### 注意事项

- ✅ **sessionStorage** vs **localStorage**:
  - sessionStorage: 关闭标签页后自动清除
  - localStorage: 永久保存（不适合临时数据）

- ✅ **不要保存到 localStorage**:
  - base64 图片数据很大（每个 ~100KB）
  - localStorage 限制 5-10MB
  - 会影响其他功能

- ✅ **完成引导后必须清理**:
  - 避免占用存储空间
  - 防止下次引导时恢复旧数据

---

## 🔍 各组件数据传递

### 1. Onboarding Page (`app/onboarding/page.tsx`)

**状态变量**:
```typescript
const [generatedAvatar, setGeneratedAvatar] = useState<string | undefined>();
const [allGeneratedAvatars, setAllGeneratedAvatars] = useState<string[]>(() => {
  // 从 sessionStorage 恢复（防止刷新丢失）
  if (typeof window !== 'undefined') {
    const saved = sessionStorage.getItem('onboarding_generated_avatars');
    return saved ? JSON.parse(saved) : [];
  }
  return [];
});
const [avatarCount, setAvatarCount] = useState(() => {
  // 从 sessionStorage 恢复计数
  if (typeof window !== 'undefined') {
    const saved = sessionStorage.getItem('onboarding_avatar_count');
    return saved ? parseInt(saved, 10) : 0;
  }
  return 0;
});
```

**sessionStorage 持久化**:
```typescript
// 当 allGeneratedAvatars 更新时，自动保存
useEffect(() => {
  if (allGeneratedAvatars.length > 0) {
    sessionStorage.setItem('onboarding_generated_avatars',
      JSON.stringify(allGeneratedAvatars));
  }
}, [allGeneratedAvatars]);

// 当 avatarCount 更新时，自动保存
useEffect(() => {
  sessionStorage.setItem('onboarding_avatar_count', avatarCount.toString());
}, [avatarCount]);

// 完成引导后清理
useEffect(() => {
  if (currentStep === 'complete') {
    sessionStorage.removeItem('onboarding_generated_avatars');
    sessionStorage.removeItem('onboarding_avatar_count');
  }
}, [currentStep]);
```

**生成头像时**:
```typescript
// handleGenerateAvatar 函数中
const result = await generateAvatarWithFeatures({
  photoDataUrl: undefined,
  features: features,
  style: selectedStyle,
  preferences: profileData.preferences,
});

// result.avatar 可能是:
// - "data:image/png;base64,iVBORw..." (AI 生成的图片)
// - "<svg>...</svg>" (默认 SVG 头像，当 AI 失败时)

setGeneratedAvatar(result.avatar);
setAllGeneratedAvatars(prev => [...prev, result.avatar]);
setAvatarCount(prev => prev + 1);

// 传递给预览组件
<AvatarPreviewStep
  avatar={generatedAvatar!}
  allAvatars={allGeneratedAvatars.length > 0 ? allGeneratedAvatars : (generatedAvatar ? [generatedAvatar] : [])}
  avatarCount={avatarCount}
  onConfirm={handleComplete}
/>
```

**完成引导时**:
```typescript
// handleComplete 函数
const avatarsToSave = allGeneratedAvatars.length > 0
  ? allGeneratedAvatars
  : (generatedAvatar ? [generatedAvatar] : []);

const finalAvatar = selectedAvatar || generatedAvatar;
const isAIAvatar = finalAvatar && !finalAvatar.startsWith('<svg');

// 创建用户
const newUser = createUser({
  avatar: isAIAvatar ? '🎨' : finalAvatar,  // AI 头像用占位符
  avatarOptions: avatarsToSave.map(av => (av && !av.startsWith('<svg')) ? '🎨' : av),
  _avatarInIndexedDB: isAIAvatar ? true : undefined,
});

// 保存到 IndexedDB
if (isAIAvatar && finalAvatar) {
  await indexedDBManager.saveAvatar(newUser.id, finalAvatar);
}
```

---

### 2. AvatarPreviewStep (`components/onboarding/AvatarPreviewStep.tsx`)

**接收的 props**:
```typescript
interface AvatarPreviewStepProps {
  avatar: string;           // 当前生成的头像
  allAvatars: string[];     // 所有生成的头像数组
  avatarCount: number;      // 已生成数量 (0-3)
  features: ZootopiaFeatures;
  onConfirm: (selectedAvatar: string) => void;
}
```

**内部状态**:
```typescript
const [selectedIndex, setSelectedIndex] = useState(0);

// 当 allAvatars 更新时，自动选中最新的
useEffect(() => {
  if (allAvatars.length > 0) {
    setSelectedIndex(allAvatars.length - 1);
  }
}, [allAvatars]);

const displayAvatar = allAvatars.length > 0
  ? allAvatars[selectedIndex]
  : avatar;
```

**渲染逻辑**:
```typescript
// 主预览图
{displayAvatar?.startsWith('<svg') ? (
  <div dangerouslySetInnerHTML={{ __html: displayAvatar }} />
) : displayAvatar?.startsWith('data:') ? (
  <img src={displayAvatar} onError={handleError} />
) : (
  <div>{gender === 'male' ? '👦' : '👧'}</div>
)}

// 缩略图列表
{allAvatars.map((avatarOption, index) => (
  <button onClick={() => setSelectedIndex(index)}>
    {avatarOption?.startsWith('<svg') ? (
      <div dangerouslySetInnerHTML={{ __html: avatarOption }} />
    ) : avatarOption?.startsWith('data:') ? (
      <img src={avatarOption} onError={handleError} />
    ) : (
      <div>{gender === 'male' ? '👦' : '👧'}</div>
    )}
  </button>
))}
```

---

### 3. IndexedDB Manager (`lib/indexed-db.ts`)

**存储结构**:
```typescript
// 只存储一个头像（当前使用的）
await db.put('avatars', {
  id: `avatar_${userId}`,
  data: base64Image,  // "data:image/png;base64,..."
  timestamp: Date.now(),
});
```

**读取逻辑**:
```typescript
async function loadAvatar(userId: string): Promise<string | undefined> {
  const result = await db.get('avatars', `avatar_${userId}`);
  return result?.data;
}
```

---

### 4. AvatarImage Component (`components/AvatarImage.tsx`)

**用于显示用户的头像（在设置、主页等）**

```typescript
interface AvatarImageProps {
  avatar: string;              // '🎨', '<svg>...', 或 'data:...'
  userId?: string;
  gender: 'male' | 'female';
  inIndexedDB?: boolean;       // avatar === '🎨' && _avatarInIndexedDB
}

// 逻辑
const { avatar: indexedDBAvatar } = useIndexedDBAvatar(
  inIndexedDB ? userId : undefined
);

const displayAvatar = indexedDBAvatar || avatar;

// 渲染
{displayAvatar?.startsWith('<svg') ? (
  <div dangerouslySetInnerHTML={{ __html: displayAvatar }} />
) : displayAvatar && displayAvatar !== '🎨' ? (
  <img src={displayAvatar} />
) : (
  <div>{gender === 'male' ? '👦' : '👧'}</div>
)}
```

---

## 🐛 可能的问题和调试方法

### 问题 1: 缩略图显示 emoji

**原因**:
- `allAvatars` 数组包含无效数据（空字符串、undefined）
- 或图片加载失败但没有错误处理

**调试**:
```javascript
console.log('allAvatars:', allAvatars.map(av => ({
  type: av?.startsWith('<svg') ? 'SVG' : av?.startsWith('data:') ? 'base64' : 'other',
  length: av?.length,
  preview: av?.substring(0, 50),
})));
```

**解决**:
- 检查 AI 生成失败时是否返回了正确的 fallback
- 添加 `onError` 处理显示 emoji 回退

---

### 问题 2: 点击缩略图不切换

**原因**:
- `selectedIndex` 状态没有正确更新
- 或 `displayAvatar` 计算错误

**调试**:
```javascript
console.log('点击缩略图:', { index, selectedIndex, displayAvatar: displayAvatar?.substring(0, 50) });
```

**解决**:
- 检查 `setSelectedIndex` 是否被调用
- 检查 `displayAvatar` 是否使用了正确的索引

---

### 问题 3: 确认后保存了错误的头像

**原因**:
- `onConfirm` 传递的 `selectedAvatar` 不是当前选中的

**调试**:
```javascript
const handleConfirm = () => {
  console.log('确认选择:', {
    displayAvatar: displayAvatar?.substring(0, 50),
    selectedIndex,
    allAvatarsLength: allAvatars.length,
  });
  onConfirm(displayAvatar || '');
};
```

**解决**:
- 确保 `displayAvatar` 是基于当前 `selectedIndex` 计算的
- 在按钮点击时使用最新的 `displayAvatar`

---

## 📋 数据类型总结

| 值 | 类型 | 含义 | 存储位置 |
|---|---|---|---|
| `data:image/png;base64,...` | AI 生成的图片 | OpenAI DALL-E 生成的头像 | IndexedDB |
| `<svg>...</svg>` | SVG 默认头像 | 降级方案，AI 失败时使用 | user.avatar |
| `🎨` | 占位符 | 表示头像在 IndexedDB 中 | user.avatar |
| `👦`/`👧` | Emoji | 性别占位符，无头像时显示 | 无（仅显示） |

---

## 🔧 修复检查清单

### AvatarPreviewStep 组件

- [x] 添加 `useEffect` 自动选中新头像
- [x] 添加调试日志
- [x] 添加图片 `onError` 处理
- [x] 区分 SVG、base64、emoji 三种类型
- [x] 缩略图点击更新 `selectedIndex`
- [x] 确认按钮传递 `displayAvatar`

### Onboarding Page

- [x] `allGeneratedAvatars` 正确保存每个生成的头像
- [x] `avatarCount` 从 0 开始计数
- [x] 传递 `allAvatars` 给 AvatarPreviewStep
- [x] `handleComplete` 接收 `selectedAvatar` 参数
- [x] 保存所有头像到 `avatarOptions`

### IndexedDB

- [x] 只保存当前使用的头像
- [ ] TODO: 支持保存多个头像选项（使用后缀 `_opt_0`, `_opt_1`）

---

## 🎯 测试步骤

### 1. 生成第一个头像

**期望**:
- `avatarCount` = 1
- `allGeneratedAvatars.length` = 1
- 显示缩略图：只有 1 个（不显示缩略图列表）
- 主预览显示：头像 1

### 2. 重新生成（第二个头像）

**期望**:
- `avatarCount` = 2
- `allGeneratedAvatars.length` = 2
- 显示缩略图：2 个
- `selectedIndex` 自动更新为 1（最新）
- 主预览显示：头像 2
- 点击缩略图 1：主预览切换为头像 1

### 3. 再次生成（第三个头像）

**期望**:
- `avatarCount` = 3
- `allGeneratedAvatars.length` = 3
- 显示缩略图：3 个
- 重新生成按钮禁用

### 4. 确认选择

**期望**:
- 传递 `displayAvatar`（当前选中的）给 `handleComplete`
- 创建用户时 `avatar` = '🎨'（如果是 AI 头像）
- `avatarOptions` = ['🎨', '🎨', '🎨']（3 个占位符）
- IndexedDB 保存当前选中的头像 base64

---

## 📊 控制台日志示例

**生成头像时**:
```
🎨 开始生成头像...
📝 特征: { gender: 'male', age: 6 }
🎭 风格: zootopia-cute
✅ 头像生成成功
📝 使用降级方案: false
📸 头像数据类型: base64
📸 头像数据长度: 123456
💾 保存头像到数组，当前总数: 1
🔢 头像计数: 0 → 1
```

**预览组件渲染**:
```
🔄 头像列表更新，自动选中第 1 个头像
📸 AvatarPreview 渲染: {
  allAvatarsCount: 1,
  selectedIndex: 0,
  displayAvatarType: 'base64',
  avatarCount: 1
}
```

**点击缩略图**:
```
点击缩略图: index=0, selectedIndex=1 → 0
📸 AvatarPreview 渲染: {
  allAvatarsCount: 2,
  selectedIndex: 0,
  displayAvatarType: 'base64',
  avatarCount: 2
}
```

**确认选择**:
```
✅ 用户创建成功
📸 保存了 2 个头像选项
```
