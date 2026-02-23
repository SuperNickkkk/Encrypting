# Supabase 数据库修复指南

## 问题诊断

### 错误信息
```
❌ 同步单词进度失败: {code: '22P02', message: 'invalid input syntax for type uuid: "user_1771836691382_qkkm5p"'}
```

### 根本原因

Supabase 数据库表的 `user_id` 字段被定义为 `UUID` 类型，但应用使用 Simple Auth 生成自定义格式的用户 ID：`user_{timestamp}_{random}`，这不符合 PostgreSQL 的 UUID 格式。

### 影响范围

所有涉及 `user_id` 的表：
- `word_progress` - 单词进度
- `user_stats` - 用户统计
- `app_settings` - 应用设置
- `licenses` - 激活码
- `users` - 用户信息

## 修复方案

### 方案 1: 修改数据库表结构（推荐）

将所有 `user_id` 字段从 `UUID` 类型改为 `TEXT` 类型。

#### 重要提示

⚠️ **Supabase RLS 策略问题**

直接修改列类型会失败，因为表上有 Row Level Security (RLS) 策略依赖该列。需要：
1. 先删除所有相关策略
2. 修改列类型
3. 重新创建策略

我已经准备好了完整的脚本，包含策略重建。

#### 步骤

1. **登录 Supabase 控制台**
   - 访问: https://supabase.com/dashboard
   - 选择项目: eng-typing-app

2. **打开 SQL Editor**
   - 左侧菜单 → SQL Editor
   - 点击 "New query"

3. **执行修复脚本**

我已经创建了完整的修复脚本：`supabase-fix-v2.sql`

**或者复制以下完整脚本到 SQL Editor**：

```sql
-- Supabase 数据库修复脚本 v2
-- 处理 RLS 策略依赖问题

-- ====================================================================
-- 1. word_progress 表
-- ====================================================================

-- 删除现有策略
DROP POLICY IF EXISTS "用户可以查看自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以插入自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以更新自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以删除自己的单词进度" ON word_progress;

-- 修改列类型
ALTER TABLE word_progress
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的单词进度"
ON word_progress FOR SELECT
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入自己的单词进度"
ON word_progress FOR INSERT
WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新自己的单词进度"
ON word_progress FOR UPDATE
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以删除自己的单词进度"
ON word_progress FOR DELETE
USING (auth.uid()::TEXT = user_id);

-- ====================================================================
-- 2. user_stats 表
-- ====================================================================

-- 删除现有策略
DROP POLICY IF EXISTS "用户可以查看自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以插入自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以更新自己的统计" ON user_stats;

-- 修改列类型
ALTER TABLE user_stats
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的统计"
ON user_stats FOR SELECT
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入自己的统计"
ON user_stats FOR INSERT
WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新自己的统计"
ON user_stats FOR UPDATE
USING (auth.uid()::TEXT = user_id);

-- ====================================================================
-- 3. app_settings 表
-- ====================================================================

-- 删除现有策略
DROP POLICY IF EXISTS "用户可以查看自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以插入自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以更新自己的设置" ON app_settings;

-- 修改列类型
ALTER TABLE app_settings
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的设置"
ON app_settings FOR SELECT
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入自己的设置"
ON app_settings FOR INSERT
WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新自己的设置"
ON app_settings FOR UPDATE
USING (auth.uid()::TEXT = user_id);

-- ====================================================================
-- 4. licenses 表
-- ====================================================================

-- 删除现有策略（如果存在）
DROP POLICY IF EXISTS "用户可以查看自己的激活码" ON licenses;
DROP POLICY IF EXISTS "用户可以插入激活码" ON licenses;
DROP POLICY IF EXISTS "用户可以更新激活码" ON licenses;

-- 修改列类型
ALTER TABLE licenses
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的激活码"
ON licenses FOR SELECT
USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入激活码"
ON licenses FOR INSERT
WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新激活码"
ON licenses FOR UPDATE
USING (auth.uid()::TEXT = user_id);

-- ====================================================================
-- 5. users 表
-- ====================================================================

-- 删除现有策略（如果存在）
DROP POLICY IF EXISTS "用户可以查看自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以插入自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以更新自己的信息" ON users;
DROP POLICY IF EXISTS "所有人可以查看用户信息" ON users;

-- 修改列类型
ALTER TABLE users
ALTER COLUMN id TYPE TEXT USING id::TEXT;

-- 重新创建策略
CREATE POLICY "用户可以查看自己的信息"
ON users FOR SELECT
USING (auth.uid()::TEXT = id);

CREATE POLICY "用户可以插入自己的信息"
ON users FOR INSERT
WITH CHECK (auth.uid()::TEXT = id);

CREATE POLICY "用户可以更新自己的信息"
ON users FOR UPDATE
USING (auth.uid()::TEXT = id);

CREATE POLICY "所有人可以查看用户信息"
ON users FOR SELECT
USING (true);

-- ====================================================================
-- 验证修改
-- ====================================================================

SELECT
    table_name,
    column_name,
    data_type,
    character_maximum_length
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;

-- 检查策略是否已重新创建
SELECT
    tablename,
    policyname,
    cmd
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;
```

4. **验证结果**
   - 执行后应该看到所有字段类型都变成了 `text`
   - 示例输出：
   ```
   table_name     | column_name | data_type | character_maximum_length
   ---------------+-------------+-----------+--------------------------
   word_progress  | user_id     | text      | null
   user_stats     | user_id     | text      | null
   app_settings   | user_id     | text      | null
   licenses       | user_id     | text      | null
   users          | id          | text      | null
   ```

### 方案 2: 重新生成表（备选）

如果方案 1 执行失败，可以删除并重新创建表。

#### 注意事项
⚠️ **此方案会删除所有现有数据**

```sql
-- 删除现有表
DROP TABLE IF EXISTS word_progress CASCADE;
DROP TABLE IF EXISTS user_stats CASCADE;
DROP TABLE IF EXISTS app_settings CASCADE;
DROP TABLE IF EXISTS licenses CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 重新创建表（使用 TEXT 类型）
-- 请参考你的原始建表脚本，将所有 UUID 类型改为 TEXT
```

## 验证修复

### 1. 在 SQL Editor 中验证列类型

执行以下查询，确认所有字段类型都变成了 `text`：

```sql
SELECT
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;
```

**预期结果**：
```
table_name     | column_name | data_type
---------------+-------------+----------
word_progress  | user_id     | text
user_stats     | user_id     | text
app_settings   | user_id     | text
licenses       | user_id     | text
users          | id          | text
```

### 2. 验证 RLS 策略已重建

```sql
SELECT
    tablename,
    policyname,
    cmd
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings')
ORDER BY tablename, policyname;
```

**预期结果**：每个表应该有 SELECT、INSERT、UPDATE 策略。

### 3. 测试数据插入

```sql
-- 测试插入 Simple Auth 格式的用户 ID
INSERT INTO word_progress (user_id, word_id, attempts, correct_count)
VALUES ('user_test_123', 'test_word', 1, 1)
ON CONFLICT (user_id, word_id) DO NOTHING;

-- 查询验证
SELECT * FROM word_progress WHERE user_id = 'user_test_123';
```

如果成功插入，说明修改成功。

### 4. 测试应用同步

1. 刷新应用页面: http://43.129.207.178/english/
2. 打开浏览器控制台（F12）
3. 用用户 "05" 完成一个单词练习
4. 查看控制台日志，应该看到：
   ```
   ☁️ 同步单词进度: userId=user_1771837149382_e061rp, wordId=xxx, attempts=1
   ✅ 同步单词进度成功
   ```

### 3. 验证数据库

```sql
-- 查看新同步的数据
SELECT * FROM word_progress WHERE user_id = 'user_1771837149382_e061rp';
```

## 常见问题

### Q: 执行时报错 "cannot alter type of a column used in a policy definition"

A: 这是正常的，说明表上有 RLS 策略。请使用 v2 版本的脚本，它会先删除策略、修改列类型、然后重新创建策略。

### Q: 为什么要在策略中使用 `auth.uid()::TEXT`？

A: Supabase Auth 的 `auth.uid()` 返回 UUID 类型，但我们的 `user_id` 现在是 TEXT 类型。需要将 UUID 转换为 TEXT 进行比较。

### Q: 这会影响数据安全吗？

A: 不会。我们只是改变了列的数据类型，没有改变 RLS 策略的逻辑。用户仍然只能访问自己的数据。

### Q: 为什么要改为 TEXT 而不是 VARCHAR？

A: PostgreSQL 中 `TEXT` 和 `VARCHAR(n)` 在性能上没有区别，但 `TEXT` 更灵活，不需要预设长度限制。

### Q: 这会影响现有数据吗？

A: 不会。`UUID` 类型可以安全地转换为 `TEXT`，数据内容不会丢失。

### Q: 修改后还能使用 Supabase Auth 吗？

A: 可以。Supabase Auth 的用户 ID 是标准 UUID 格式，存储在 `TEXT` 字段中完全没问题。

### Q: 需要修改索引吗？

A: 不需要。UUID 类型的索引会自动转换为 TEXT 索引，功能不变。

## 相关文件

- 数据库同步代码: `frontend/lib/supabase-sync.ts`
- 用户 ID 生成: `frontend/lib/user-utils.ts`
- 部署日志: `/Users/xiaoshengli/Library/Mobile Documents/iCloud~md~obsidian/Documents/kepano-obsidian/Development/腾讯云轻量服务器-部署手册.md`

## 更新日志

**2026-02-23 - 发现并修复 Supabase UUID 类型问题（第二版）**
- 🔍 **问题诊断**: 数据库字段类型不匹配 + RLS 策略依赖
- 🛠️ **修复方案**: 删除策略 → 修改列类型 → 重建策略
- 📋 **脚本版本**: v2 (包含 RLS 策略处理)
- 📝 **文档**: supabase-fix-v2.sql
- ⏳ **待执行**: 等待用户在 Supabase 控制台执行 SQL 脚本

**2026-02-23 - 发现并修复 Supabase UUID 类型问题（第一版）**
- 🔍 **问题诊断**: 数据库字段类型不匹配导致同步失败
- 🛠️ **修复方案**: 将所有 user_id 字段从 UUID 改为 TEXT
- ❌ **遇到问题**: RLS 策略阻止直接修改列类型
- 🔄 **解决方案**: 需要先删除策略，修改列类型后重建
