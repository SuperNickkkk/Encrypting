# 头像存储和显示逻辑梳理

## 📊 数据流分析

### 1. 头像数据存储

```
用户创建/更新
    ↓
user 对象 {
  avatar: '🎨',                    // 占位符，表示在 IndexedDB 中
  avatarOptions: ['🎨', '🎨'],    // 历史头像列表（可能有占位符）
  _avatarInIndexedDB: true,        // 标记：IndexedDB 中有真实头像
  avatarFeatures: {...},           // 生成特征
  isAvatarGenerating: false        // 生成状态
}
    ↓
IndexedDB
    ↓
key: `avatar_${userId}`
value: base64 image data
```

### 2. 头像显示规则

| 条件 | 显示内容 | 使用的值 |
|------|---------|----------|
| `avatar === '🎨'` && `_avatarInIndexedDB === true` | IndexedDB 头像 | 从 IndexedDB 加载 |
| `avatar.startsWith('<svg')` | SVG 默认头像 | 直接显示 SVG |
| `avatar` 是其他 URL | 外部图片 | 直接显示图片 |
| `avatar` 是 '👦'/'👧' | Emoji 占位符 | 显示 emoji |

### 3. AvatarImage 组件逻辑

```typescript
// 判断是否需要从 IndexedDB 加载
const needsIndexedDB = inIndexedDB && avatar === '🎨' && userId;

if (needsIndexedDB) {
  // 从 IndexedDB 加载
  const indexedDBAvatar = await loadFromIndexedDB(userId);
  if (indexedDBAvatar) {
    return <img src={indexedDBAvatar} />
  }
}

// 否则使用原始 avatar 值
return <img src={avatar} />
```

---

## 🔧 需要修复的问题

### 问题 1: Onboarding 创建用户时未初始化 avatarOptions

**位置**: `app/onboarding/page.tsx` handleComplete 函数

**当前代码**:
```typescript
const newUser = createUser({
  username: profileData.username!,
  gender: profileData.gender!,
  age: profileData.age!,
  preferences: profileData.preferences,
  avatar: isAIAvatar ? '🎨' : generatedAvatar,
  avatarStyle: selectedStyle,
  avatarFeatures: features,
  _avatarInIndexedDB: isAIAvatar ? true : undefined,
});
// ❌ 缺少 avatarOptions 初始化
```

**修复**:
```typescript
const newUser = createUser({
  username: profileData.username!,
  gender: profileData.gender!,
  age: profileData.age!,
  preferences: profileData.preferences,
  avatar: isAIAvatar ? '🎨' : generatedAvatar,
  avatarOptions: [isAIAvatar ? '🎨' : generatedAvatar], // ✅ 初始化
  avatarStyle: selectedStyle,
  avatarFeatures: features,
  _avatarInIndexedDB: isAIAvatar ? true : undefined,
});
```

---

### 问题 2: Onboarding 预览步骤缺少生成限制提示 ✅

**位置**: `components/onboarding/AvatarPreviewStep.tsx`

**已修复**:
- 添加 `avatarCount` 参数，显示"这是第 X/3 个头像"
- 当 `avatarCount >= 3` 时禁用重新生成按钮
- 显示"还可以再生成 X 个"的提示

**修复代码**:
```typescript
// 生成次数提示
<div className="text-center">
  <p className="text-sm text-blue-600 font-semibold">
    💡 这是第 {avatarCount}/3 个头像
    {avatarCount < 3 && ` (还可以再生成 ${3 - avatarCount} 个)`}
  </p>
</div>

// 按钮禁用逻辑
<button
  onClick={onRegenerate}
  disabled={avatarCount >= 3}
  className={avatarCount >= 3 ?
    'bg-gray-100 text-gray-400 cursor-not-allowed' :
    'text-gray-700 bg-gray-200 hover:bg-gray-300'
  }
>
  {avatarCount >= 3 ? '✅ 已生成3个头像' : '🔄 重新生成'}
</button>
```

---

### 问题 3: OnboardingCompleteStep 头像显示问题 ✅

**位置**: `components/onboarding/OnboardingCompleteStep.tsx`

**问题**: 使用基础 `<img>` 标签，无法正确显示：
- SVG 默认头像
- AI 生成的 base64 图片
- IndexedDB 占位符 '🎨'

**已修复**:
- 添加 `gender` 参数用于 emoji 回退
- 实现智能渲染逻辑：
  1. 检测 `<svg` 开头 → 渲染 SVG
  2. 检测 `'🎨'` 占位符 → 显示性别 emoji
  3. 其他情况 → 渲染 img 标签

**修复代码**:
```typescript
{(() => {
  // 情况 1: SVG 默认头像
  if (avatar?.startsWith('<svg')) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-blue-50"
        dangerouslySetInnerHTML={{ __html: avatar }}
      />
    );
  }

  // 情况 2: 占位符且无实际数据
  if (avatar === '🎨' || !avatar) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-blue-100">
        <span className="text-6xl">
          {gender === 'male' ? '👦' : '👧'}
        </span>
      </div>
    );
  }

  // 情况 3: 图片 URL 或 base64 数据
  return <img src={avatar} alt={username} className="w-full h-full object-cover" />;
})()}
```

---

### 问题 4: 头像选项列表已修复 ✅

**位置**: `app/settings/profile/page.tsx`

已在之前的修复中解决。

---

## ✅ 已完成修复清单

### 1. Onboarding 流程修复

**文件**: `app/onboarding/page.tsx`

- ✅ 添加 `allGeneratedAvatars` 状态追踪所有生成的头像
- ✅ 添加 `avatarCount` 状态追踪已生成头像数量（从 0 开始）
- ✅ 每次生成头像后保存到 `allGeneratedAvatars` 数组
- ✅ `handleComplete()` 保存所有头像到 `avatarOptions` 数组
- ✅ `handleSkipGeneration()` 初始化 `avatarOptions` 数组
- ✅ 传递 `allGeneratedAvatars` 给 `AvatarPreviewStep`
- ✅ 传递 `gender` 给 `OnboardingCompleteStep`
- ✅ `handleComplete()` 接受 `selectedAvatar` 参数支持用户选择

### 2. 预览步骤修复

**文件**: `components/onboarding/AvatarPreviewStep.tsx`

- ✅ 添加 `allAvatars` 参数接收所有生成的头像
- ✅ 添加头像选择缩略图 UI（多头像时可切换）
- ✅ 添加 `selectedIndex` 状态追踪选中的头像
- ✅ 显示"第 X/3 个头像"提示
- ✅ 显示"还可以再生成 X 个"提示
- ✅ 达到限制后禁用重新生成按钮
- ✅ `onConfirm` 回调传递选中的头像
- ✅ 支持 SVG 默认头像渲染

### 3. 完成步骤修复

**文件**: `components/onboarding/OnboardingCompleteStep.tsx`

- ✅ 添加 `gender` 参数
- ✅ 实现 SVG 默认头像渲染
- ✅ 实现 emoji 占位符回退
- ✅ 支持 base64 AI 头像显示

### 4. 设置页面修复（之前完成）

**文件**: `app/settings/profile/page.tsx`

- ✅ 头像选项列表使用 `AvatarImage` 组件
- ✅ 正确显示 IndexedDB 中的 AI 头像
- ✅ 生成限制和提示逻辑

---

## 🔍 已知限制

### 限制 1: Onboarding 后无法切换多 AI 头像

**问题描述**：
- 用户在 Onboarding 阶段生成多个 AI 头像
- 可以选择其中一个完成引导
- 但在设置页面无法切换到其他 AI 头像

**原因**：
- IndexedDB 目前只存储单个头像：`key: avatar_${userId}`
- `avatarOptions` 数组只保存占位符 `'🎨'`
- AvatarImage 组件从 IndexedDB 读取时使用同一个 key

**临时解决方案**：
- 用户可以在设置页面重新生成新头像
- 新头像会添加到 `avatarOptions` 数组
- 但早期生成的头像数据已丢失

**未来改进方向**：
1. 修改 IndexedDB 存储结构支持多头像：
   ```
   avatar_${userId}          // 当前头像
   avatar_${userId}_0        // 头像选项 1
   avatar_${userId}_1        // 头像选项 2
   avatar_${userId}_2        // 头像选项 3
   ```

2. 修改 `AvatarImage` 组件支持根据索引读取：
   ```typescript
   const key = optionIndex !== undefined ?
     `avatar_${userId}_option_${optionIndex}` :
     `avatar_${userId}`;
   ```

3. 更新 `handleComplete` 保存所有 AI 头像到 IndexedDB

---

## 🎯 完整修复方案
