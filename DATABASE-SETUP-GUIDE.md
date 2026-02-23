# 数据库设置指南

## 🚨 紧急修复：应用数据库架构

当前错误：`Could not find the table 'public.licenses' in the schema cache`

**原因**：licenses 表还未在 Supabase 中创建

## 📋 修复步骤

### 步骤 1: 打开 Supabase Dashboard

1. 访问 [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. 登录你的账号
3. 选择你的项目（eng-typing 或相应的项目名称）

### 步骤 2: 打开 SQL Editor

1. 在左侧菜单中点击 **SQL Editor**
2. 点击 **New query** 创建新查询

### 步骤 3: 执行数据库脚本

1. 打开文件：`supabase-setup-complete.sql`
2. 复制整个文件内容
3. 粘贴到 Supabase SQL Editor 中
4. 点击 **Run** 按钮执行脚本

### 步骤 4: 验证安装

执行成功后，你应该看到：

```
✅ licenses 表已创建
✅ 索引已创建
✅ RLS 策略已启用
✅ 辅助函数已创建
✅ 10 个测试激活码已导入
```

在查询结果中，你应该看到 10 行数据，显示所有测试激活码。

### 步骤 5: 重启开发服务器

数据库设置完成后，重启你的 Next.js 开发服务器：

```bash
# 停止当前服务器 (Ctrl+C)
# 然后重新启动
cd frontend
npm run dev
```

## 🧪 测试激活码

以下是可用的测试激活码（任选一个）：

```
DADLEARN-329JFLMG
DADLEARN-AM6Z3GF7
DADLEARN-EK624C6H
DADLEARN-KM3VMC2P
DADLEARN-O91TTDKS
DADLEARN-OOR6QHHG
DADLEARN-PO504BEN
DADLEARN-RIK64ZQS
DADLEARN-ULL5KJKA
DADLEARN-ZCJHD8MT
```

## ✅ 验证修复

1. 打开浏览器访问 `http://localhost:3000`
2. 进入激活页面
3. 输入任意一个测试激活码
4. 应该能够成功激活，不再出现数据库错误

## 🔍 故障排查

### 如果仍然出现错误：

1. **检查环境变量**：确认 `.env.local` 中有正确的 Supabase 配置
2. **检查 Supabase 连接**：确认 `NEXT_PUBLIC_SUPABASE_URL` 和 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 正确
3. **清除浏览器缓存**：按 Cmd+Shift+R (Mac) 或 Ctrl+Shift+R (Windows) 强制刷新
4. **检查 Supabase 日志**：在 Supabase Dashboard > Logs 中查看错误信息

## 📝 下一步

数据库设置完成后，你可以：

1. 测试激活流程
2. 测试跨浏览器恢复功能
3. 查看学习进度同步

---

**注意**：此脚本是幂等的，可以安全地多次执行。如果表已存在，会跳过创建步骤。
