#!/usr/bin/env python3
"""将英语认读小卡片 docx 文件提取为 CSV 格式"""

from pathlib import Path
from docx import Document
import csv
import re

def parse_row(word_cell: str, chinese_cell: str) -> dict:
    """解析单词行，提取各个字段"""
    # 格式:
    # word_cell: "1. gold /ɡəʊld/"
    # chinese_cell: "金子 → I like gold."

    # 解析第一列：提取序号、单词、音标
    word_cell = word_cell.strip()

    # 提取序号
    num_match = re.match(r'^(\d+)\.\s*', word_cell)
    num = num_match.group(1) if num_match else ''

    # 移除序号
    text = re.sub(r'^\d+\.\s*', '', word_cell)

    # 提取音标 /.../
    ipa_match = re.search(r'/([^/]+)/', text)
    ipa = ipa_match.group(0) if ipa_match else ''

    # 提取单词（去掉音标）
    word = text.replace(ipa, '').strip() if ipa else text.strip()

    # 解析第二列：提取中文和例句
    chinese_cell = chinese_cell.strip()

    # 分割中文和例句（使用箭头 →）
    if ' → ' in chinese_cell:
        chinese, example = chinese_cell.split(' → ', 1)
        chinese = chinese.strip()
        example = example.strip()
    elif '→' in chinese_cell:
        chinese, example = chinese_cell.split('→', 1)
        chinese = chinese.strip()
        example = example.strip()
    else:
        chinese = chinese_cell
        example = ''

    return {
        'num': num,
        'word': word,
        'ipa': ipa,
        'chinese': chinese,
        'example': example
    }

def extract_docx_to_csv(docx_path: Path, output_path: Path):
    """提取 docx 内容并保存为结构化 CSV"""
    doc = Document(docx_path)

    data = []

    # 提取表格内容（主要数据在表格中）
    if doc.tables:
        for table_idx, table in enumerate(doc.tables, 1):
            # 跳过表头行（Row 0）
            for row in table.rows[1:]:  # 从第2行开始
                if len(row.cells) >= 1:
                    # 第一列：单词 + 音标
                    word_cell = row.cells[0].text.strip()
                    # 第二列：中文 + 例句
                    chinese_cell = row.cells[1].text.strip() if len(row.cells) > 1 else ''

                    # 检查是否是分类标题行（如【动物类】）
                    if '【' in word_cell and '】' in word_cell:
                        data.append({
                            '分类': word_cell,
                            '序号': '',
                            '单词': '',
                            '音标': '',
                            '中文': '',
                            '例句': ''
                        })
                    elif word_cell and not word_cell.startswith('Table'):
                        parsed = parse_row(word_cell, chinese_cell)
                        data.append({
                            '分类': '',
                            '序号': parsed['num'],
                            '单词': parsed['word'],
                            '音标': parsed['ipa'],
                            '中文': parsed['chinese'],
                            '例句': parsed['example']
                        })

    # 写入 CSV
    with open(output_path, 'w', newline='', encoding='utf-8-sig') as f:
        fieldnames = ['分类', '序号', '单词', '音标', '中文', '例句']
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(data)

    print(f"✅ 成功提取 {len(data)} 条记录到 {output_path}")
    return len(data)

if __name__ == "__main__":
    docx_file = Path(__file__).parent / "英语认读小卡片（PDF打印版·超级终极完整版）.docx"
    csv_file = Path(__file__).parent / "英语认读小卡片.csv"

    if not docx_file.exists():
        print(f"❌ 文件不存在: {docx_file}")
        exit(1)

    extract_docx_to_csv(docx_file, csv_file)
