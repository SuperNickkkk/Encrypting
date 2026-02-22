# 头像刷新丢失问题修复 - 验证指南

## 修复的关键问题

### 竞态条件（Race Condition）
**问题**：页面刷新时，Hook 初始化 `avatars` 为空数组，同时 `useEffect` 异步加载数据。如果用户在加载完成前生成新头像，`saveAvatar` 使用 `avatars.length`（此时为 0），导致新头像覆盖旧数据。

**解决方案**：
- 使用独立的 `nextIndex` 计数器和 `nextIndexRef`
- `saveAvatar` 等待加载完成后再执行
- 从 IndexedDB 恢复时，使用 `maxIndex + 1` 更新计数器

### 数据库版本升级
**问题**：旧版本数据库没有 `temp_avatars` store。

**解决方案**：
- 升级 DB_VERSION 从 1 到 2
- 在 `onupgradeneeded` 中创建 `temp_avatars` store
- 添加调试日志确认升级

## 验证步骤

### 1. 基础功能测试
1. 打开 onboarding 页面（开发模式下右下角有 "IndexedDB" 按钮）
2. 点击 "IndexedDB" 按钮打开调试面板
3. 观察初始状态：
   - Stores 应包含 `avatars` 和 `temp_avatars`
   - temp_avatars 数量应该是 0

### 2. 生成头像测试
1. 完成 profile 和 features 选择
2. 点击"生成头像"
3. 头像生成后，查看调试面板：
   - temp_avatars 数量应该是 1
   - 头像列表显示 #0 及其大小

### 3. 刷新测试（关键）
1. 生成第 1 个头像后
2. **刷新浏览器页面**
3. 检查控制台日志：
   ```
   🔍 开始从 IndexedDB 加载临时头像...
   📥 IndexedDB 返回数据: [{...}]
   📦 从 IndexedDB 恢复 1 个临时头像
   🔢 下一个头像 index: 1
   ```
4. 调试面板应显示 1 个头像
5. 主预览区域应显示恢复的头像

### 4. 多头像测试
1. 生成第 2 个头像
2. 调试面板显示 2 个头像（#0, #1）
3. **刷新页面**
4. 应恢复 2 个头像
5. 计数器显示"第 2/3 个头像"

### 5. 生成第 3 个头像
1. 生成第 3 个头像
2. 调试面板显示 3 个头像
3. "重新生成"按钮应被禁用

### 6. 完成测试
1. 点击"完成"
2. 临时头像被清理
3. 调试面板显示 0 个头像

## 控制台日志说明

### 正常流程日志
```
🔍 开始从 IndexedDB 加载临时头像...
📦 Loaded 0 temp avatars from IndexedDB
ℹ️ IndexedDB 中没有临时头像数据
```

### 生成头像日志
```
💾 准备保存头像 #0, 当前头像数: 0, nextIndex: 0
📝 原始头像大小: 234.5 KB
🗜️ Compressed avatar: 234.5 KB → 45.2 KB (80.7% reduction)
✅ 压缩后大小: 45.2 KB
✅ Temp avatar #0 saved to IndexedDB (45.2 KB)
✅ IndexedDB 返回 key: onboarding_temp_1234567890_0
✅ 验证: IndexedDB 中现在有 1 个头像
✅ 临时头像 #0 已压缩并保存到 IndexedDB，下一个 index: 1
```

### 刷新后恢复日志
```
🔍 开始从 IndexedDB 加载临时头像...
📦 Loaded 1 temp avatars from IndexedDB
📥 IndexedDB 返回数据: [{...}]
📦 从 IndexedDB 恢复 1 个临时头像
🔢 下一个头像 index: 1
```

## 调试面板功能

### 实时监控
- 每 2 秒自动刷新 IndexedDB 状态
- 显示所有 store 名称
- 显示 temp_avatars 数量和详情

### 手动操作
- 🔄 刷新：立即检查数据库状态
- 🗑️ 清理：清空 temp_avatars store

## 故障排除

### 问题：刷新后头像仍然丢失
**检查项**：
1. 打开调试面板，检查 temp_avatars store 是否存在
2. 如果不存在，说明数据库升级失败
   - 解决：在控制台运行 `indexedDB.deleteDatabase('EngTypingDB')`，然后刷新

### 问题：头像数量不正确
**检查项**：
1. 查看控制台日志中的 "下一个头像 index"
2. 应该等于已保存的头像数量
3. 如果不匹配，说明计数器有问题

### 问题：压缩失败
**检查项**：
1. 查看是否有 "❌ 压缩头像" 错误
2. 如果压缩失败，会回退保存原始数据
3. 原始数据可能超过 sessionStorage 限制

## 浏览器 DevTools 检查

1. 打开 DevTools (F12)
2. 进入 Application 标签
3. 左侧找到 IndexedDB → EngTypingDB
4. 查看 temp_avatars store
5. 应该能看到所有保存的头像记录

## 预期结果

✅ 刷新页面后，所有已生成的头像完全恢复
✅ 计数器保持正确的数量
✅ 用户可以继续生成更多头像
✅ 体验流畅，无需重新生成
