#!/usr/bin/env python3
"""
从 docx 文件转换单词数据到 JSON 格式
修复编码问题并添加间隔重复算法所需的元数据
"""

from pathlib import Path
from docx import Document
import json
import re
from datetime import datetime, timedelta
from typing import Dict, List, Any

# 分类元数据（图标和颜色）
CATEGORY_METADATA = {
    "【动物类】": {"icon": "🐾", "color": "bg-green-500", "id": "animals"},
    "【学习类】": {"icon": "📚", "color": "bg-blue-500", "id": "study"},
    "【食物类】": {"icon": "🍎", "color": "bg-red-500", "id": "food"},
    "【身体类】": {"icon": "👤", "color": "bg-orange-500", "id": "body"},
    "【衣服类】": {"icon": "👕", "color": "bg-purple-500", "id": "clothes"},
    "【家庭类】": {"icon": "🏠", "color": "bg-yellow-500", "id": "family"},
    "【交通类】": {"icon": "🚗", "color": "bg-indigo-500", "id": "transport"},
    "【自然类】": {"icon": "🌳", "color": "bg-emerald-500", "id": "nature"},
    "【颜色类】": {"icon": "🎨", "color": "bg-pink-500", "id": "colors"},
    "【数字类】": {"icon": "🔢", "color": "bg-cyan-500", "id": "numbers"},
    "【方位类】": {"icon": "🧭", "color": "bg-amber-500", "id": "directions"},
    "【时间类】": {"icon": "⏰", "color": "bg-rose-500", "id": "time"},
    "【动作类】": {"icon": "🏃", "color": "bg-lime-500", "id": "actions"},
    "【形容词类】": {"icon": "✨", "color": "bg-teal-500", "id": "adjectives"},
}


def calculate_initial_difficulty(word: str) -> int:
    """
    根据单词长度计算初始难度等级
    3-4字母: Level 1
    5-8字母: Level 2
    9+字母: Level 3
    """
    word_length = len(word.strip())
    if word_length <= 4:
        return 1
    elif word_length <= 8:
        return 2
    else:
        return 3


def parse_word_cell(cell_text: str) -> tuple[str, str, str]:
    """
    解析单词单元格，提取序号、单词和音标
    例如: "1. gold /ɡəʊld/" → ("1", "gold", "/ɡəʊld/")
    """
    cell_text = cell_text.strip()

    # 提取序号
    num_match = re.match(r'^(\d+)\.\s*', cell_text)
    num = num_match.group(1) if num_match else ''

    # 移除序号
    text = re.sub(r'^\d+\.\s*', '', cell_text)

    # 提取音标（格式: /xxx/）
    ipa_match = re.search(r'/[^/]+/', text)
    ipa = ipa_match.group(0) if ipa_match else ''

    # 移除音标得到单词
    word = text.replace(ipa, '').strip() if ipa else text.strip()

    return num, word, ipa


def parse_chinese_cell(cell_text: str) -> tuple[str, str]:
    """
    解析中文单元格，提取中文释义和例句
    例如: "金子 → I like gold." → ("金子", "I like gold.")
    """
    cell_text = cell_text.strip()

    # 尝试不同的分隔符
    if ' → ' in cell_text:
        parts = cell_text.split(' → ', 1)
    elif '→' in cell_text:
        parts = cell_text.split('→', 1)
    else:
        # 没有例句，只有中文
        return cell_text, ''

    chinese = parts[0].strip()
    example = parts[1].strip() if len(parts) > 1 else ''

    return chinese, example


def create_word_mastery(word: str, difficulty_level: int) -> Dict[str, Any]:
    """
    创建单词的初始掌握度数据（用于间隔重复算法）
    """
    return {
        "attempts": 0,
        "correctCount": 0,
        "averageTime": None,
        "lastAttempt": None,
        "difficultyLevel": difficulty_level,
        "nextReview": None,  # 新单词未设置复习时间
        "easeFactor": 2.5,   # SM-2 算法初始难度系数
        "interval": 0,       # 当前间隔天数
    }


def convert_docx_to_json(docx_path: Path, output_json_path: Path, output_categories_path: Path):
    """
    从 docx 文件读取并转换为 JSON 格式
    """
    print(f"📖 正在读取: {docx_path}")

    doc = Document(docx_path)

    if not doc.tables:
        raise ValueError("文档中没有找到表格！")

    table = doc.tables[0]
    words = []
    categories = {}
    current_category = ""
    word_count = 0

    print(f"📊 表格行数: {len(table.rows)}")

    # 跳过表头（第1行）
    for row_idx, row in enumerate(table.rows[1:], start=2):
        if len(row.cells) < 2:
            continue

        word_cell = row.cells[0].text.strip()
        chinese_cell = row.cells[1].text.strip()

        # 检测分类标题（格式: 【分类名】）
        if word_cell.startswith('【') and word_cell.endswith('】'):
            current_category = word_cell

            # 初始化分类统计
            if current_category not in categories:
                metadata = CATEGORY_METADATA.get(current_category, {
                    "icon": "📝",
                    "color": "bg-gray-500",
                    "id": f"category_{len(categories)}"
                })
                categories[current_category] = {
                    **metadata,
                    "name": current_category,
                    "wordCount": 0
                }

            # 检查是否有内容在第二列
            if chinese_cell:
                print(f"  ⚠️  分类行 {row_idx} 有额外内容: {chinese_cell[:50]}")
            continue

        # 如果还没有设置分类，跳过
        if not current_category:
            print(f"  ⚠️  行 {row_idx}: 在分类之前的单词，跳过")
            continue

        # 检查是否是有效的单词行
        if not word_cell or word_cell.isspace():
            continue

        # 解析单词数据
        num, word, ipa = parse_word_cell(word_cell)
        chinese, example = parse_chinese_cell(chinese_cell)

        # 验证数据完整性
        if not word:
            print(f"  ⚠️  行 {row_idx}: 无法提取单词，原始内容: '{word_cell}'")
            continue

        # 计算初始难度
        difficulty_level = calculate_initial_difficulty(word)

        # 创建单词对象
        word_obj = {
            "id": f"{categories[current_category]['id']}_{num}",
            "category": current_category,
            "categoryId": categories[current_category]['id'],
            "order": int(num) if num.isdigit() else 0,
            "word": word,
            "ipa": ipa,
            "chinese": chinese,
            "example": example,
            "difficultyLevel": difficulty_level,
            "mastery": create_word_mastery(word, difficulty_level),
        }

        words.append(word_obj)
        categories[current_category]["wordCount"] += 1
        word_count += 1

        # 调试：显示前3个单词
        if word_count <= 3:
            print(f"  ✓ 单词 {word_count}: {word} ({ipa}) - {chinese}")

    # 保存单词数据
    print(f"\n💾 正在保存单词数据到: {output_json_path}")
    with open(output_json_path, 'w', encoding='utf-8') as f:
        json.dump(words, f, ensure_ascii=False, indent=2)

    # 保存分类数据
    print(f"💾 正在保存分类数据到: {output_categories_path}")
    categories_list = list(categories.values())
    with open(output_categories_path, 'w', encoding='utf-8') as f:
        json.dump(categories_list, f, ensure_ascii=False, indent=2)

    # 统计信息
    print(f"\n✅ 转换完成！")
    print(f"📊 统计信息:")
    print(f"  - 总单词数: {len(words)}")
    print(f"  - 分类数: {len(categories)}")

    print(f"\n📚 分类详情:")
    for cat_name, cat_data in categories.items():
        icon = cat_data['icon']
        count = cat_data['wordCount']
        print(f"  {icon} {cat_name}: {count} 个单词")

    # 验证关键单词
    print(f"\n🔍 验证关键单词:")
    test_words = ["gold", "silver", "dinosaur", "butterfly"]
    for test_word in test_words:
        found = next((w for w in words if w["word"].lower() == test_word.lower()), None)
        if found:
            print(f"  ✅ {found['word']} ({found['ipa']}) - {found['chinese']}")
        else:
            print(f"  ❌ {test_word} - 未找到")

    return words, categories_list


if __name__ == "__main__":
    # 文件路径
    base_path = Path(__file__).parent.parent
    docx_file = base_path / "英语认读小卡片（PDF打印版·超级终极完整版）.docx"

    # 创建输出目录
    output_dir = base_path / "data"
    output_dir.mkdir(exist_ok=True)

    json_file = output_dir / "words.json"
    categories_file = output_dir / "categories.json"

    # 执行转换
    try:
        words, categories = convert_docx_to_json(docx_file, json_file, categories_file)

        # 显示生成的文件大小
        print(f"\n📁 生成的文件:")
        print(f"  - {json_file.name}: {json_file.stat().st_size / 1024:.1f} KB")
        print(f"  - {categories_file.name}: {categories_file.stat().st_size / 1024:.1f} KB")

    except Exception as e:
        print(f"\n❌ 转换失败: {e}")
        import traceback
        traceback.print_exc()
