# Supabase 数据库修复 - 快速执行指南

## 方法 1: 通过 Supabase Web 控制台（推荐，最简单）

### 步骤

1. **登录 Supabase**
   - 访问: https://supabase.com/dashboard
   - 选择项目: `eng-typing-app`

2. **打开 SQL Editor**
   - 左侧菜单 → SQL Editor
   - 点击 "New query"

3. **复制并执行脚本**
   - 打开文件: `supabase-fix-v2.sql`
   - 复制全部内容
   - 粘贴到 SQL Editor
   - 点击 "Run" 按钮

4. **验证结果**
   - 查看执行结果，确认没有错误
   - 验证查询应显示所有字段类型为 `text`

---

## 方法 2: 使用自动化脚本（需要 DATABASE_URL）

### 获取 DATABASE_URL

1. 访问 https://supabase.com/dashboard
2. 选择项目 → Settings → Database
3. 找到 "Connection String" (URI format)
4. 复制并替换 `[YOUR-PASSWORD]` 为你的数据库密码

格式示例：
```
postgresql://postgres:[YOUR-PASSWORD]@db.rirsxliydmstjqzgpkpk.supabase.co:5432/postgres
```

### 执行脚本

```bash
cd /Users/xiaoshengli/PROJECTs/eng-typing

# 设置 DATABASE_URL 环境变量
export DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.xxx.supabase.co:5432/postgres"

# 执行修复脚本
./scripts/run-supabase-fix.sh
```

或者直接作为参数传入：

```bash
./scripts/run-supabase-fix.sh "postgresql://postgres:[YOUR-PASSWORD]@db.xxx.supabase.co:5432/postgres"
```

---

## 方法 3: 使用 psql 命令

```bash
# 安装 psql（如果未安装）
# macOS:   brew install postgresql
# Ubuntu:  sudo apt-get install postgresql-client

# 执行脚本
psql "postgresql://postgres:[YOUR-PASSWORD]@db.xxx.supabase.co:5432/postgres" \
  -f /Users/xiaoshengli/PROJECTs/eng-typing/supabase-fix-v2.sql
```

---

## 验证修复成功

### 在 SQL Editor 中执行：

```sql
-- 检查列类型
SELECT
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;
```

**预期结果** - 所有 `data_type` 应该是 `text`

### 在应用中验证：

1. 刷新应用: http://43.129.207.178/english/
2. 完成一个单词练习
3. 打开浏览器控制台（F12）
4. 查看日志，应该看到：
   ```
   ☁️ 同步单词进度: userId=user_xxx, wordId=xxx, attempts=1
   ✅ 同步单词进度成功
   ```

5. 在 Supabase SQL Editor 中验证：
   ```sql
   SELECT * FROM word_progress WHERE user_id LIKE 'user_%';
   ```
   应该能看到练习记录。

---

## 文件位置

- SQL 脚本: `/Users/xiaoshengli/PROJECTs/eng-typing/supabase-fix-v2.sql`
- 执行脚本: `/Users/xiaoshengli/PROJECTs/eng-typing/scripts/run-supabase-fix.sh`
- 详细文档: `/Users/xiaoshengli/PROJECTs/eng-typing/SUPABASE_FIX.md`

---

## 常见问题

### Q: 我不知道数据库密码怎么办？

A:
1. 访问 Supabase Dashboard → Settings → Database
2. 找到 "Database Password" 部分
3. 点击 "Reset Database Password" 设置新密码
4. 使用新密码连接

### Q: 脚本执行失败怎么办？

A:
1. 检查是否有语法错误
2. 确认你有足够的权限
3. 尝试在 Supabase SQL Editor 中手动执行

### Q: 需要多长时间？

A: 通常 5-10 秒即可完成。

---

## 支持

如果遇到问题，请提供：
1. 错误信息截图
2. 执行的命令
3. Supabase 项目名称
