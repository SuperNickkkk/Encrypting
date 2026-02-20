# 激活系统设置指南

## 问题诊断

激活失败的原因：Supabase 数据库中还没有创建 `licenses` 表。

错误信息：
```
Could not find the table 'public.licenses' in the schema cache
```

## 解决步骤

### 步骤 1: 在 Supabase 中创建 licenses 表

1. 打开 Supabase Dashboard: https://supabase.com/dashboard
2. 选择你的项目
3. 点击左侧菜单的 **SQL Editor**
4. 点击 **New Query**
5. 复制并粘贴 `supabase-license-schema.sql` 文件的全部内容
6. 点击 **Run** 执行 SQL

### 步骤 2: 插入测试激活码

在 SQL Editor 中执行以下 SQL：

```sql
-- 插入测试激活码
INSERT INTO public.licenses (code, is_active)
VALUES ('DADLEARN-E6HLL3YL', TRUE)
ON CONFLICT (code) DO NOTHING;

-- 验证插入成功
SELECT code, is_active, created_at, user_id
FROM public.licenses
WHERE code = 'DADLEARN-E6HLL3YL';
```

### 步骤 3: 测试激活

1. 在应用中访问激活页面: http://localhost:3000/activate
2. 输入测试激活码: `DADLEARN-E6HLL3YL`
3. 点击"激活"按钮
4. 应该显示"激活成功！"

## 测试激活码

```
DADLEARN-E6HLL3YL
```

## 常见问题

### Q1: 提示"激活码不存在"
**原因**: 没有在 Supabase 中插入激活码
**解决**: 执行步骤 2 的 SQL 语句

### Q2: 提示"激活码已被使用"
**原因**: 该激活码已经被其他用户使用过
**解决**: 生成新的激活码或清空该激活码的 user_id

```sql
-- 重置激活码（仅用于测试）
UPDATE public.licenses
SET user_id = NULL, used_at = NULL
WHERE code = 'DADLEARN-E6HLL3YL';
```

### Q3: 提示"该用户已经激活过了"
**原因**: 当前用户已经使用过其他激活码
**解决**: 如果是测试，可以清空该用户的激活记录

```sql
-- 查看用户的激活记录
SELECT * FROM public.licenses WHERE user_id = '你的用户ID';

-- 清空激活记录（仅用于测试）
UPDATE public.licenses
SET user_id = NULL, used_at = NULL
WHERE user_id = '你的用户ID';
```

### Q4: 网络错误或连接失败
**原因**: Supabase 配置问题
**解决**: 检查 `frontend/lib/supabase.ts` 中的配置是否正确

## 生成更多激活码

如需生成更多激活码用于测试或销售：

```bash
# 生成 10 个激活码
python3 scripts/generate-licenses.py 10

# 生成 50 个激活码（默认）
python3 scripts/generate-licenses.py
```

生成后会显示 SQL INSERT 语句，复制到 Supabase SQL Editor 执行即可。

## 验证系统是否正常

在 Supabase SQL Editor 中执行：

```sql
-- 1. 检查表是否存在
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name = 'licenses';

-- 2. 查看所有激活码
SELECT code, is_active, user_id, created_at, used_at
FROM public.licenses
ORDER BY created_at DESC;

-- 3. 测试验证函数
SELECT validate_license_code('DADLEARN-E6HLL3YL');
```

## 下一步

激活系统设置完成后，你可以：
1. 在应用中测试激活流程
2. 生成正式的激活码用于销售
3. 设置激活码的价格和销售渠道
