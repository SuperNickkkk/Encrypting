# 浏览器缓存恢复指南

## 如果浏览器正在运行应用

### 步骤 1：获取缓存的源代码

1. 打开 http://localhost:3000
2. 打开开发者工具（F12）
3. 切换到 "Network" 标签
4. 刷新页面（Cmd+R 或 F5）
5. 在请求列表中找到 `.js` 或 `.tsx` 文件
6. 点击文件 → 查看 "Response" 标签
7. 复制源代码

### 步骤 2：从源代码映射恢复

1. 在开发者工具中切换到 "Sources" 标签
2. 展开 webpack:// 或 _N_E/ 目录
3. 查找以下文件：
   - progress-store.ts
   - user-store.ts
   - user.ts
   - profile/page.tsx

### 步骤 3：保存恢复的内容

将找到的文件内容保存到对应位置。

## 如果开发服务器已停止

启动服务器：
```bash
npm run dev
```

然后访问页面，按上述步骤操作。

## 关键需要恢复的文件

1. `stores/progress-store.ts` - 今天添加的云同步功能
2. `stores/user-store.ts` - 可能的修改
3. `types/user.ts` - 可能的修改
4. `app/settings/profile/page.tsx` - 可能的修改
