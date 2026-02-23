# UPSERT 修复执行指南

**问题**: 数据同步失败，返回 409 冲突错误
**原因**: RLS 策略缺少 `WITH CHECK` 子句，导致 UPSERT 操作被阻止
**修复时间**: 2026-02-23

---

## 快速修复步骤

### 步骤 1: 诊断当前状态

在 Supabase SQL Editor 中执行：

```bash
cat scripts/diagnose-upsert-issue.sql | pbcopy  # 复制到剪贴板
```

然后粘贴到 Supabase SQL Editor 执行。

**关键检查**:
- ✅ `DIAGNOSIS_1` 显示策略是否包含 `WITH CHECK`
- ✅ `DIAGNOSIS_2` 显示唯一约束配置
- ✅ `DIAGNOSIS_3` 确认列类型为 TEXT

### 步骤 2: 执行修复脚本

```bash
cat scripts/fix-upsert-rls-policies.sql | pbcopy  # 复制到剪贴板
```

粘贴到 Supabase SQL Editor 执行。

**修复内容**:
1. 删除所有旧策略
2. 创建新策略（同时包含 USING 和 WITH CHECK）
3. 验证策略创建成功

### 步骤 3: 验证修复结果

执行 `scripts/03-verify-fix.sql` 检查：
- ✅ 所有列类型为 TEXT
- ✅ RLS 策略包含 WITH CHECK
- ✅ 外键约束正常

### 步骤 4: 测试前端应用

1. 刷新前端应用
2. 练习一个单词
3. 检查控制台：
   - ❌ 之前：`❌ 同步单词进度失败: duplicate key...`
   - ✅ 现在：`✅ 同步单词进度成功`

---

## 技术细节

### 问题根源

PostgreSQL RLS 策略有两个部分：

```sql
-- USING: 控制 SELECT/UPDATE/DELETE
USING (auth.uid()::TEXT = user_id)

-- WITH CHECK: 控制 INSERT/UPDATE 的检查
WITH CHECK (auth.uid()::TEXT = user_id)
```

**UPSERT 操作** (INSERT ... ON CONFLICT ... UPDATE):
1. **INSERT 阶段**: 需要 `WITH CHECK` 验证新行
2. **UPDATE 阶段**: 需要 `USING` 验旧行，`WITH CHECK` 验证新值

**旧策略问题**: 只有 `USING`，缺少 `WITH CHECK`
- INSERT 被阻止 → 尝试插入新记录失败
- 触发唯一约束冲突 → 返回 409 错误

### 修复方案

```sql
-- 旧策略（错误）
CREATE POLICY "..." ON table FOR ALL
USING (auth.uid()::TEXT = user_id);  -- ❌ 缺少 WITH CHECK

-- 新策略（正确）
CREATE POLICY "..." ON table FOR ALL
USING (auth.uid()::TEXT = user_id OR user_id LIKE 'user_%')
WITH CHECK (auth.uid()::TEXT = user_id OR user_id LIKE 'user_%');
```

---

## 文件清单

| 文件 | 用途 |
|------|------|
| `scripts/diagnose-upsert-issue.sql` | 诊断脚本（执行前运行） |
| `scripts/fix-upsert-rls-policies.sql` | **修复脚本（主要执行）** |
| `scripts/03-verify-fix.sql` | 验证脚本（执行后运行） |
| `scripts/fix-rls-policies.sql` | 旧版修复（已过时） |

---

## 故障排除

### 问题 1: 执行修复后仍然报错

**检查**:
```sql
-- 查看当前策略
SELECT tablename, policyname, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'word_progress';
```

**验证**: `with_check` 列应该非 NULL

### 问题 2: 验证脚本显示列类型为 UUID

**解决**: 重新执行 UUID→TEXT 转换脚本
```bash
cat scripts/02-fix-uuid-to-text-auto.sql | pbcopy
```

### 问题 3: 前端仍然显示 409 错误

**检查步骤**:
1. 确认数据库修复已执行
2. 清除浏览器缓存
3. 检查前端代码是否使用了 `upsert`
4. 查看 Supabase Logs > API 获取详细错误

---

## 后续监控

修复后，持续监控以下指标：

1. **控制台日志**: 不应再有 409 错误
2. **数据同步**: 练习后应该显示 `✅ 同步单词进度成功`
3. **Supabase Dashboard**: 监控 API 错误率

---

**执行完成后，请更新 Obsidian 笔记**:
`Development/eng-typing-app/项目运行状态分析报告-20260223.md`
