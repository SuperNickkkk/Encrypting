#!/usr/bin/env python3
"""检查 docx 文件结构"""

from pathlib import Path
from docx import Document

docx_path = Path(__file__).parent.parent / "英语认读小卡片（PDF打印版·超级终极完整版）.docx"

print(f"正在读取: {docx_path}")
print(f"文件存在: {docx_path.exists()}")

doc = Document(docx_path)

print(f"\n文档信息:")
print(f"- 表格数量: {len(doc.tables)}")
print(f"- 段落数量: {len(doc.paragraphs)}")

# 检查前3个表格的结构
for i, table in enumerate(doc.tables[:3]):
    print(f"\n=== 表格 {i+1} ===")
    print(f"行数: {len(table.rows)}")
    print(f"列数: {len(table.columns) if table.rows else 0}")

    # 显示前5行内容
    for row_idx, row in enumerate(table.rows[:5]):
        cells_text = [cell.text.strip()[:50] for cell in row.cells]
        print(f"  行{row_idx+1}: {cells_text}")

# 检查所有段落（可能包含分类标题）
print(f"\n=== 段落内容（前20个）===")
for i, para in enumerate(doc.paragraphs[:20]):
    if para.text.strip():
        print(f"{i+1}: {para.text.strip()[:100]}")
