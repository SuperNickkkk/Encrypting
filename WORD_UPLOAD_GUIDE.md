# 单词上传功能使用指南

## 功能概述

单词上传功能允许用户通过两种方式添加新单词到学习库：

1. **模板填写** - 适合添加少量单词，通过可视化表单逐个填写
2. **JSON 批量导入** - 适合批量导入，支持从 Excel 等工具导出的 JSON 格式

## 首次使用配置

### 步骤 1: 执行数据库迁移

在 Supabase SQL Editor 中执行迁移脚本：

```bash
# 在项目中找到迁移脚本
scripts/migrate-word-upload.sql
```

1. 登录 Supabase Dashboard
2. 进入 SQL Editor
3. 复制并执行 `migrate-word-upload.sql` 脚本内容
4. 验证表创建成功

### 步骤 2: 启动开发服务器

```bash
# 进入前端目录
cd frontend

# 安装依赖（如果还没安装）
npm install

# 启动开发服务器
npm run dev
```

### 步骤 3: 访问上传页面

打开浏览器访问：`http://localhost:3000/upload`

---

## 使用模板填写

### 操作步骤

1. 打开上传页面，点击"📝 模板填写"标签
2. 填写单元信息：
   - **单元名称**（必填）：例如"第一课 - 动物单词"
   - **单元描述**（可选）：简要描述内容
3. 添加单词：
   - 点击"+ 添加单词"按钮
   - 填写每个单词的信息：
     - 单词（必填）
     - 音标（可选）
     - 中文释义（必填）
     - 例句（可选）
     - 难度等级（1-3星）
   - 可以删除不需要的单词
4. 点击"上传"按钮

### 示例

```
单元名称：第一课 - 水果单词
单元描述：学习常见水果的英文名称

单词 1：
- 单词：apple
- 音标：/ˈæpl/
- 中文：苹果
- 例句：I like to eat apples.
- 难度：⭐

单词 2：
- 单词：banana
- 音标：/bəˈnɑːnə/
- 中文：香蕉
- 例句：Monkeys love bananas.
- 难度：⭐
```

---

## 使用 JSON 批量导入

### 操作步骤

1. 打开上传页面，点击"📋 JSON 导入"标签
2. 准备 JSON 数据（见下方格式）
3. 将 JSON 数据粘贴到文本框
4. 系统会自动验证并显示预览
5. 确认无误后点击"上传"

### JSON 格式模板

```json
{
  "unitName": "第一课 - 水果单词",
  "description": "学习常见水果的英文名称",
  "categoryId": "food",
  "words": [
    {
      "word": "apple",
      "ipa": "/ˈæpl/",
      "chinese": "苹果",
      "example": "I like to eat apples.",
      "difficultyLevel": 1
    },
    {
      "word": "banana",
      "ipa": "/bəˈnɑːnə/",
      "chinese": "香蕉",
      "example": "Monkeys love bananas.",
      "difficultyLevel": 1
    },
    {
      "word": "orange",
      "ipa": "/ˈɒrɪndʒ/",
      "chinese": "橙子",
      "example": "This orange is sweet.",
      "difficultyLevel": 2
    }
  ]
}
```

### 字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| unitName | string | ✅ | 单元名称 |
| description | string | ❌ | 单元描述 |
| categoryId | string | ❌ | 分类ID（如 food, animals） |
| words | array | ✅ | 单词数组 |
| word | string | ✅ | 单词文本 |
| ipa | string | ❌ | 音标 |
| chinese | string | ✅ | 中文释义 |
| example | string | ❌ | 例句 |
| difficultyLevel | number | ❌ | 难度（1/2/3，默认1） |

---

## 从 Excel 转换为 JSON

如果你有 Excel 中的单词列表，可以按照以下步骤转换：

### Excel 格式示例

| 单词 | 音标 | 中文 | 例句 | 难度 |
|------|------|------|------|------|
| apple | /ˈæpl/ | 苹果 | I like apples. | 1 |
| banana | /bəˈnɑːnə/ | 香蕉 | Eat a banana. | 1 |

### 转换步骤

**方法 1: 使用在线工具**
1. 访问 https://www.convertcsv.com/json-to-excel.htm
2. 上传 Excel 文件
3. 下载 JSON 格式
4. 添加 `unitName` 和其他必需字段

**方法 2: 使用 ChatGPT/Claude**
1. 复制 Excel 内容
2. 提示 AI："将以下表格转换为 JSON 格式，并添加 unitName 字段"
3. 粘贴结果到上传页面

---

## 上传历史管理

### 查看历史

右侧边栏显示最近 10 次上传记录，包括：
- 单元名称
- 上传方式（模板/JSON）
- 单词数量
- 上传时间

### 单元管理

上传的单词会作为独立单元保存，每个单元：
- 有独立的统计信息
- 可以单独练习
- 不会影响其他单元的记忆算法

---

## 常见问题

### Q: 上传失败怎么办？
A: 检查以下几点：
- JSON 格式是否正确（可以用 https://jsonlint.com 验证）
- 必填字段是否都已填写
- 网络连接是否正常
- Supabase 数据库是否已执行迁移脚本

### Q: 如何修改已上传的单词？
A: 当前版本暂不支持编辑。建议删除后重新上传，或直接在数据库中修改。

### Q: 单词数量有限制吗？
A: 单次上传建议不超过 100 个单词。超过可以分多次上传。

### Q: 可以上传相同的单词吗？
A: 可以。系统允许重复单词，每个单词都有独立的 ID 和学习进度。

### Q: 如何删除一个单元？
A: 在 Supabase Dashboard 的 Table Editor 中，找到 `word_units` 表，删除对应行即可。

---

## 技术架构

### 数据库表结构

**word_units** - 单元表
```
- id: 单元唯一标识
- name: 单元名称
- description: 单元描述
- upload_method: 上传方式（template/json）
- uploaded_by: 上传者ID
- word_count: 单词数量
- category_id: 分类ID
- status: 状态（active/archived）
- created_at: 创建时间
```

**upload_history** - 上传历史
```
- id: 记录ID
- unit_id: 单元ID
- unit_name: 单元名称
- upload_method: 上传方式
- word_count: 单词数量
- user_id: 用户ID
- timestamp: 上传时间
```

**words** - 单词表（新增字段）
```
- unit_id: 关联的单元ID（外键）
```

### API 端点

- `POST /api/words` - 创建新单元和单词
- `GET /api/words` - 获取所有单元
- `GET /api/words/history` - 获取上传历史

---

## 开发相关

### 文件结构

```
frontend/
├── app/
│   └── upload/page.tsx          # 上传页面
├── components/upload/
│   ├── TemplateForm.tsx         # 模板表单
│   ├── JsonImporter.tsx         # JSON导入器
│   └── UploadHistory.tsx        # 历史记录
├── app/api/words/
│   ├── route.ts                 # 单词API
│   └── history/route.ts         # 历史API
└── types/upload.ts              # 类型定义
```

### 本地开发

```bash
# 启动前端
cd frontend
npm run dev

# 访问上传页面
open http://localhost:3000/upload
```

---

## 更新日志

### v1.0.0 (2025-03-22)
- ✨ 初始版本
- 支持模板填写上传
- 支持 JSON 批量导入
- 上传历史记录
- 单元独立统计

---

如有问题或建议，请提交 Issue。
