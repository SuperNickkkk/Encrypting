# 奶爸学习工具 - License激活系统实施指南

## 📋 概述

本文档说明如何部署和使用License激活系统。该系统用于管理软件激活码，售价 ¥20/个，永久使用。

## 🗂️ 文件结构

```
eng-typing/
├── supabase-license-schema.sql          # 数据库表结构
├── scripts/
│   └── generate-licenses.py             # 激活码生成器
└── frontend/
    ├── lib/
    │   ├── supabase.ts                  # Supabase客户端（已更新类型）
    │   └── license-check.ts             # License工具函数
    ├── app/
    │   ├── page.tsx                     # 主页（已添加激活检查）
    │   ├── activate/
    │   │   └── page.tsx                 # 激活页面
    │   └── api/
    │       ├── activate/
    │       │   └── route.ts             # 激活API
    │       └── check-license/
    │           └── route.ts             # 检查激活状态API
    └── package.json                     # 依赖（@supabase/supabase-js已安装）
```

## 🚀 部署步骤

### 步骤1: 创建数据库表

1. 登录 [Supabase Dashboard](https://app.supabase.com)
2. 选择你的项目
3. 进入 SQL Editor
4. 复制 `supabase-license-schema.sql` 的内容
5. 粘贴并执行

验证：
```sql
SELECT * FROM public.licenses LIMIT 1;
```

### 步骤2: 配置环境变量

确保 `frontend/.env.local` 包含：

```bash
# Supabase配置
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 步骤3: 生成激活码

```bash
# 进入项目目录
cd /Users/xiaoshengli/PROJECTs/eng-typing

# 生成50个激活码（默认）
python3 scripts/generate-licenses.py

# 生成指定数量
python3 scripts/generate-licenses.py 100
```

脚本会：
1. 生成激活码列表（格式: DADLEARN-XXXXXXXX）
2. 询问是否生成SQL INSERT语句
3. 询问是否保存到文件

### 步骤4: 导入激活码到数据库

方法A: 使用SQL Editor
1. 复制生成的SQL INSERT语句
2. 在Supabase SQL Editor中执行

方法B: 使用脚本（推荐批量导入）
```sql
INSERT INTO public.licenses (code) VALUES
  ('DADLEARN-AB12CD34'),
  ('DADLEARN-EF56GH78'),
  ('DADLEARN-IJ90KL12');
```

### 步骤5: 测试激活流程

1. 启动开发服务器：
```bash
cd frontend
npm run dev
```

2. 访问 http://localhost:3000
3. 创建或选择用户账号
4. 应该看到"需要激活"提示
5. 点击"立即激活"
6. 输入激活码（从生成的列表中选一个）
7. 点击"激活"按钮
8. 激活成功后自动跳转到主页

## 📱 用户使用流程

### 首次使用

```
用户打开应用
    ↓
创建账号（onboarding）
    ↓
进入主页
    ↓
看到"需要激活"提示 🔒
    ↓
点击"立即激活"
    ↓
输入激活码: DADLEARN-XXXXXXXX
    ↓
激活成功 ✅
    ↓
可以使用所有功能
```

### 已激活用户

```
用户打开应用
    ↓
自动检查激活状态（本地缓存 + 服务器验证）
    ↓
直接进入主页，所有功能可用
```

## 🔧 API接口说明

### 1. 激活API

**端点**: `POST /api/activate`

**请求体**:
```json
{
  "code": "DADLEARN-AB12CD34",
  "userId": "user-uuid-here"
}
```

**成功响应**:
```json
{
  "success": true,
  "message": "激活成功！",
  "data": {
    "licenseId": "license-uuid",
    "code": "DADLEARN-AB12CD34",
    "activatedAt": "2026-02-20T10:30:00Z"
  }
}
```

**错误响应**:
```json
{
  "success": false,
  "error": "激活码已被使用"
}
```

### 2. 检查激活状态API

**端点**: `GET /api/check-license?userId=xxx`

**成功响应**:
```json
{
  "success": true,
  "hasLicense": true,
  "licenseCode": "DADLEARN-AB12CD34",
  "activatedAt": "2026-02-20T10:30:00Z"
}
```

## 🛡️ 安全机制

### 1. 数据库层面（RLS）

- 任何人可以验证激活码是否有效（只读）
- 用户只能查看自己的激活记录
- 激活操作必须通过API（不允许客户端直接INSERT）

### 2. 应用层面

- 激活码格式验证（DADLEARN-XXXXXXXX）
- 防止重复激活（一个用户只能激活一次）
- 防止激活码重复使用
- 本地缓存 + 服务器验证双重检查

### 3. 用户体验

- 本地缓存激活状态，减少服务器请求
- 优雅的错误提示
- 清晰的激活流程引导

## 📊 数据库查询示例

### 查看所有激活码

```sql
SELECT
  code,
  user_id,
  is_active,
  created_at,
  used_at
FROM public.licenses
ORDER BY created_at DESC;
```

### 查看已使用的激活码

```sql
SELECT
  l.code,
  u.username,
  l.used_at
FROM public.licenses l
JOIN public.users u ON l.user_id = u.id
WHERE l.user_id IS NOT NULL
ORDER BY l.used_at DESC;
```

### 查看未使用的激活码

```sql
SELECT code
FROM public.licenses
WHERE user_id IS NULL
  AND is_active = TRUE
ORDER BY created_at DESC;
```

### 统计激活情况

```sql
SELECT
  COUNT(*) as total,
  COUNT(user_id) as used,
  COUNT(*) - COUNT(user_id) as available
FROM public.licenses
WHERE is_active = TRUE;
```

## 🔍 故障排查

### 问题1: 激活码无效

**可能原因**:
- 激活码格式错误
- 激活码不存在于数据库
- 激活码已被使用
- 激活码已失效

**解决方法**:
```sql
-- 检查激活码是否存在
SELECT * FROM public.licenses WHERE code = 'DADLEARN-XXXXXXXX';

-- 检查激活码状态
SELECT
  code,
  user_id IS NOT NULL as is_used,
  is_active
FROM public.licenses
WHERE code = 'DADLEARN-XXXXXXXX';
```

### 问题2: 用户已激活但仍提示需要激活

**可能原因**:
- 本地缓存失效
- 数据库连接问题

**解决方法**:
```javascript
// 清除本地缓存
localStorage.removeItem('license_' + userId);

// 刷新页面重新检查
window.location.reload();
```

### 问题3: 激活API返回500错误

**可能原因**:
- Supabase连接失败
- 环境变量未配置
- 数据库表未创建

**解决方法**:
1. 检查 `.env.local` 配置
2. 验证Supabase连接
3. 检查数据库表是否存在

## 💰 销售管理

### 激活码分发流程

1. **生成激活码**
   ```bash
   python3 scripts/generate-licenses.py 50
   ```

2. **导入数据库**
   - 使用生成的SQL语句
   - 或手动导入到Supabase

3. **记录销售**
   - 保存生成的激活码文件
   - 标记已售出的激活码

4. **发送给用户**
   - 微信/小红书私信
   - 格式: `您的激活码是: DADLEARN-XXXXXXXX`

### 销售记录模板

```
激活码销售记录
================
日期: 2026-02-20
激活码: DADLEARN-AB12CD34
售价: ¥20
渠道: 小红书/微信
用户: [用户昵称]
备注: [可选]
```

## 📈 数据分析

### 激活率统计

```sql
SELECT
  DATE(created_at) as date,
  COUNT(*) as generated,
  COUNT(user_id) as activated,
  ROUND(COUNT(user_id)::NUMERIC / COUNT(*) * 100, 2) as activation_rate
FROM public.licenses
GROUP BY DATE(created_at)
ORDER BY date DESC;
```

### 收入统计

```sql
SELECT
  COUNT(user_id) * 20 as total_revenue_cny,
  COUNT(user_id) as total_activations
FROM public.licenses
WHERE user_id IS NOT NULL;
```

## 🔄 未来扩展

### 可能的功能增强

1. **多档位定价**（当前不需要）
   - 修改licenses表添加price字段
   - 修改激活逻辑支持不同价格

2. **激活码批次管理**
   - 添加batch_id字段
   - 跟踪不同批次的销售情况

3. **推荐奖励**（当前不需要）
   - 添加referral_code字段
   - 实现推荐返利逻辑

4. **管理后台**
   - 可视化激活码管理
   - 销售数据统计
   - 用户管理

## 📞 技术支持

如遇到问题：

1. 检查本文档的故障排查部分
2. 查看浏览器控制台错误信息
3. 检查Supabase日志
4. 联系开发者（微信/小红书）

## ✅ 检查清单

部署前确认：

- [ ] 数据库表已创建
- [ ] 环境变量已配置
- [ ] 激活码已生成并导入
- [ ] 测试激活流程成功
- [ ] 前端页面显示正常
- [ ] API接口响应正常

## 📝 更新日志

### 2026-02-20
- ✅ 创建License激活系统
- ✅ 实现激活码生成器
- ✅ 实现激活API和检查API
- ✅ 更新主页添加激活检查
- ✅ 创建激活页面UI
- ✅ 完成文档编写

---

**祝运营顺利！🎉**
