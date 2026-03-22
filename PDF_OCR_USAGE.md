# PDF OCR 提取工具使用说明

## 📋 工具信息

- **脚本位置**: `pdf_ocr_extractor.py`
- **OCR 引擎**: Tesseract 5.5.2
- **支持语言**: 163种，包括英文、简体中文、繁体中文

---

## ✅ 环境检查

运行以下命令检查 OCR 环境：

```bash
uv run python pdf_ocr_extractor.py --check
```

输出示例：
```
🔍 检查 OCR 环境...

✅ 找到 Tesseract: tesseract 5.5.2
✅ 可用语言包: 163 种
   ✓ chi_sim (简体中文)
   ✓ chi_tra (繁体中文)
   ✓ eng (英文)

✅ OCR 环境检查完成
```

---

## 🚀 基本使用

### 1. 提取 PDF 为 Markdown 格式

```bash
uv run python pdf_ocr_extractor.py "/path/to/your/file.pdf"
```

输出会直接显示在终端。

### 2. 保存到文件

```bash
uv run python pdf_ocr_extractor.py "/path/to/your/file.pdf" -o output.md
```

### 3. 指定语言

```bash
# 只识别英文
uv run python pdf_ocr_extractor.py "file.pdf" -l eng

# 英文 + 简体中文
uv run python pdf_ocr_extractor.py "file.pdf" -l "eng+chi_sim"

# 英文 + 繁体中文
uv run python pdf_ocr_extractor.py "file.pdf" -l "eng+chi_tra"
```

### 4. 选择输出格式

```bash
# Markdown 格式（默认）
uv run python pdf_ocr_extractor.py "file.pdf" -f markdown

# JSON 格式
uv run python pdf_ocr_extractor.py "file.pdf" -f json

# 纯文本格式
uv run python pdf_ocr_extractor.py "file.pdf" -f text
```

### 5. 调整 DPI（提高清晰度）

```bash
# 默认 300 DPI
uv run python pdf_ocr_extractor.py "file.pdf" --dpi 300

# 更高清晰度（文件更大，速度更慢）
uv run python pdf_ocr_extractor.py "file.pdf" --dpi 600
```

---

## 📖 实际例子

### 提取剑桥KET词汇 PDF

```bash
uv run python pdf_ocr_extractor.py \
  "/Users/xiaoshengli/Documents/【小乔独家】剑桥KET词汇一本通.pdf" \
  -l "eng+chi_sim" \
  -o "/Users/xiaoshengli/PROJECTs/eng-typing/ket_vocabulary_extracted.md" \
  -f markdown
```

### 只提取前几页测试

先测试看看效果：

```bash
# 提取并查看前几页
uv run python pdf_ocr_extractor.py "test.pdf" | head -100
```

---

## ⚙️ 参数说明

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `pdf_path` | PDF 文件路径 | 必需 |
| `-l, --lang` | OCR 语言 | `eng+chi_sim` |
| `-f, --format` | 输出格式 | `markdown` |
| `-o, --output` | 输出文件路径 | 终端输出 |
| `--dpi` | PDF 转图片的 DPI | `300` |
| `--check` | 检查 OCR 环境 | - |

---

## 💡 提示

1. **语言选择**：
   - 如果PDF只有英文，使用 `-l eng` 速度更快
   - 中英文混合使用 `-l "eng+chi_sim"`

2. **DPI 设置**：
   - `300` DPI：平衡质量和速度（推荐）
   - `600` DPI：更高质量，但更慢

3. **输出格式**：
   - `markdown`：适合阅读和编辑
   - `json`：适合程序处理
   - `text`：最简单的纯文本

4. **处理大文件**：
   - OCR 需要时间，请耐心等待
   - 可以先用小文件测试

---

## 🔧 故障排除

### 问题：未找到 tesseract

```bash
# 安装 tesseract
brew install tesseract

# 安装语言包
brew install tesseract-lang
```

### 问题：识别不准确

- 提高 DPI：`--dpi 600`
- 检查语言设置：`-l eng` 或 `-l "eng+chi_sim"`
- 确保 PDF 图片质量足够高

### 问题：速度太慢

- 降低 DPI：`--dpi 200`
- 减少语言数量：`-l eng`

---

## 📚 相关资源

- [Tesseract OCR 文档](https://tesseract-ocr.github.io/)
- [pytesseract 文档](https://pypi.org/project/pytesseract/)
- [pdf2image 文档](https://pdf2image.readthedocs.io/)
