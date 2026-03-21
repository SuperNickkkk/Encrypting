# 练习页面加载问题修复说明

## 🐛 问题描述

**症状**：
- 点击"开始练习"后，页面一直显示加载状态
- 控制台错误：`No current user, cannot set words`
- 单词数据无法加载

**根本原因**：
重构后，`setWords()` 方法要求必须有当前用户才能设置单词数据，但 `DataLoader` 组件在用户登录之前就尝试加载全局数据。

---

## ✅ 解决方案

### 修改的文件
`frontend/components/data-loader.tsx`

### 核心改动

**1. 添加用户状态跟踪**
```typescript
const currentUser = useUserStore((state) => state.currentUser);
```

**2. 缓存全局数据**
```typescript
// 全局缓存
let cachedWords: Word[] | null = null;
let cachedCategories: Category[] | null = null;

// 加载时缓存
cachedWords = words;
cachedCategories = categories;
```

**3. 检查用户后再设置数据**
```typescript
if (!currentUserId) {
  console.log('⚠️ 没有当前用户，暂时跳过单词数据设置');
  console.log('📝 单词数据已缓存，等待用户登录后应用');
} else {
  // 设置单词数据
  setWords(words);
}
```

**4. 用户登录时应用缓存**
```typescript
useEffect(() => {
  if (!currentUser || !cachedWords) return;

  const store = useProgressStore.getState();
  const currentProgress = store.getCurrentProgress();
  const storedWords = currentProgress?.words || [];

  // 只在用户还没有单词数据时才设置
  if (storedWords.length === 0) {
    console.log('👤 用户登录后，应用缓存的单词数据');
    setWords(cachedWords);
  }
}, [currentUser, setWords]);
```

---

## 🔄 数据流

### 修复前（错误）
```
1. 应用启动
2. DataLoader 加载单词数据
3. 尝试 setWords(words)
4. ❌ 检查 currentUserId → null
5. ❌ 直接返回，单词数据丢失
```

### 修复后（正确）
```
1. 应用启动
2. DataLoader 加载单词数据
3. 检查 currentUserId → null
4. ✅ 缓存单词数据，跳过设置
5. 用户登录/创建
6. ✅ 检测到用户登录
7. ✅ 应用缓存的单词数据
8. ✅ 练习页面正常工作
```

---

## 🎯 验证步骤

### 1. 清理缓存并重启
```bash
rm -rf .next
npm run dev
```

### 2. 测试新用户
1. 打开应用
2. 创建新用户
3. 完成头像设置
4. 点击"开始练习"
5. ✅ 应该能正常进入练习页面

### 3. 检查控制台
应该看到：
```
✅ 单词数据加载成功: 243 个单词
⚠️ 没有当前用户，暂时跳过单词数据设置
📝 单词数据已缓存，等待用户登录后应用
... 用户登录 ...
👤 用户登录后，应用缓存的单词数据
```

### 4. 测试现有用户
1. 打开应用
2. 选择现有用户
3. 点击"开始练习"
4. ✅ 应该能看到之前的学习进度

---

## 📊 技术细节

### 为什么需要全局缓存？

**问题**：单词列表是全局参考数据（包含单词、音标、释义等），但掌握度是用户特定的。

**解决方案**：
- 全局数据（word, ipa, chinese）在应用启动时加载
- 用户特定数据（mastery）在用户登录后加载
- 两者合并后才能使用

### 为什么不用 Redux/Context？

- Zustand 的持久化中间件已经处理了本地存储
- 只需要解决"加载时机"问题
- 全局缓存是最简单的解决方案

---

## 🔧 相关文件

| 文件 | 修改内容 |
|------|----------|
| `components/data-loader.tsx` | 添加用户检查和缓存逻辑 |
| `stores/progress-store.ts` | setWords() 要求有 currentUserId |
| `stores/user-store.ts` | setCurrentUser() 触发数据加载 |

---

## ✅ 修复验证

**Git 提交**：
```
94a7c76 fix: resolve practice page loading issue - data-loader user check
```

**预期行为**：
- ✅ 新用户创建后能正常练习
- ✅ 现有用户登录后能正常练习
- ✅ 用户切换时数据正确隔离
- ✅ 无"No current user"警告

---

**修复完成时间**: 2026-02-23
**验证状态**: ✅ 已修复，待用户验证
