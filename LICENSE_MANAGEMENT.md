# 卡密管理工具使用指南

## 快速开始

### 方式 1: 使用 Supabase SQL 脚本（最简单）

#### 生成激活码

在 Supabase SQL Editor 中执行：

```sql
-- scripts/generate-licenses.sql
```

这会生成 10 个随机激活码和 5 个测试激活码。

#### 查看未使用的激活码

```sql
-- scripts/list-licenses.sql
```

#### 手动插入特定激活码

```sql
INSERT INTO licenses (code, is_active, created_at, metadata)
VALUES
  ('DADLEARN-MYTEST1', true, NOW(), '{"type": "test"}'::jsonb),
  ('DADLEARN-MYTEST2', true, NOW(), '{"type": "test"}'::jsonb);
```

---

### 方式 2: 使用 Node.js 脚本（推荐）

#### 安装依赖

```bash
npm install @supabase/supabase-js dotenv
```

#### 生成激活码

```bash
# 生成 10 个激活码
node scripts/manage-licenses.mjs generate

# 生成 50 个激活码
node scripts/manage-licenses.mjs generate 50
```

#### 列出所有激活码

```bash
node scripts/manage-licenses.mjs list
```

输出示例：
```
📋 激活码列表:

激活码                              状态          用户ID                    使用时间
────────────────────────────────────────────────────────────────────────────────────────────────────
DADLEARN-A1B2C3D4                  ✅ 未使用      -                        -
DADLEARN-E5F6G7H8                  ❌ 已使用      user_1234567890_abc      2026-02-23 21:30:00
────────────────────────────────────────────────────────────────────────────────────────────────────
总计: 2 | 未使用: 1 | 已使用: 1

📋 未使用的激活码（可直接复制）:

DADLEARN-A1B2C3D4
```

#### 重置激活码

```bash
node scripts/manage-licenses.mjs reset DADLEARN-A1B2C3D4
```

#### 显示统计信息

```bash
node scripts/manage-licenses.mjs stats
```

---

## 测试流程

### 1. 生成激活码

```bash
node scripts/manage-licenses.mjs generate 5
```

输出：
```
✅ 成功生成 5 个激活码:

  1. DADLEARN-A1B2C3D4
  2. DADLEARN-E5F6G7H8
  3. DADLEARN-I9J0K1L2
  4. DADLEARN-M3N4O5P6
  5. DADLEARN-Q7R8S9T0
```

### 2. 在应用中激活

1. 打开应用: http://localhost:3000/english/
2. 创建/登录用户
3. 输入激活码: `DADLEARN-A1B2C3D4`
4. 点击激活

### 3. 验证激活状态

在 Supabase SQL Editor 中：

```sql
SELECT
  code,
  user_id,
  used_at,
  created_at
FROM licenses
WHERE user_id IS NOT NULL
ORDER BY used_at DESC;
```

### 4. 重置激活码（如果需要重新测试）

```bash
node scripts/manage-licenses.mjs reset DADLEARN-A1B2C3D4
```

---

## 激活码格式

- **格式**: `DADLEARN-XXXXXXXX`
- **前缀**: `DADLEARN-`（固定）
- **后缀**: 8 位大写字母或数字
- **示例**: `DADLEARN-A1B2C3D4`

---

## 常用 SQL 查询

### 查看所有激活码

```sql
SELECT
  code,
  CASE
    WHEN user_id IS NULL THEN '✅ 未使用'
    ELSE '❌ 已使用'
  END AS status,
  user_id,
  used_at,
  created_at
FROM licenses
ORDER BY created_at DESC;
```

### 只看未使用的激活码

```sql
SELECT code
FROM licenses
WHERE is_active = true
  AND user_id IS NULL
ORDER BY created_at DESC;
```

### 查看某个用户的激活记录

```sql
SELECT
  l.code,
  l.used_at,
  u.username
FROM licenses l
LEFT JOIN users u ON l.user_id = u.id
WHERE l.user_id = 'user_xxx'
ORDER BY l.used_at DESC;
```

### 统计信息

```sql
SELECT
  COUNT(*) AS total,
  COUNT(*) FILTER (WHERE user_id IS NULL) AS unused,
  COUNT(*) FILTER (WHERE user_id IS NOT NULL) AS used
FROM licenses
WHERE is_active = true;
```

---

## 故障排除

### 激活失败

1. **检查激活码是否存在**
   ```sql
   SELECT * FROM licenses WHERE code = 'DADLEARN-XXX';
   ```

2. **检查是否已被使用**
   ```sql
   SELECT user_id, used_at FROM licenses WHERE code = 'DADLEARN-XXX';
   ```

3. **检查 RLS 策略**
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'licenses';
   ```

### API 404 错误

如果 `/api/activate` 返回 404，检查：

1. 文件是否存在: `frontend/app/api/activate/route.ts`
2. 是否重启了开发服务器

### 数据库插入失败

检查 RLS 策略是否允许插入：

```sql
-- 应该有允许插入的策略
SELECT policyname, cmd FROM pg_policies WHERE tablename = 'licenses';
```

---

## 生产环境注意事项

1. **使用 Service Role Key** - 生成激活码时使用服务端密钥
2. **保护 Service Role Key** - 不要泄露到前端
3. **限制激活次数** - 考虑每个用户只能激活一次
4. **记录激活日志** - 保存激活记录用于审计
5. **定期清理** - 清理过期的未使用激活码

---

## 环境变量

确保 `.env.local` 包含：

```env
# Supabase 配置
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# License 系统开关
NEXT_PUBLIC_LICENSE_ENABLED=true

# Service Role Key（用于管理操作，可选）
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```
