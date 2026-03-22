#!/usr/bin/env python3
"""
使用 MLX OCR 提取PDF中的词汇
专为剑桥KET词汇书籍设计
"""

import os
import sys
from pathlib import Path
from PIL import Image
from pdf2image import convert_from_path
import tqdm

# 添加项目路径
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root / "tools/ocr/mlx_ocr"))

from mlx_ocr import MLXOCR


def extract_pdf_to_markdown(pdf_path: str, output_path: str = None,
                             lang: str = "eng", start_page: int = 0,
                             end_page: int = None):
    """
    从PDF提取文字到Markdown格式

    Args:
        pdf_path: PDF文件路径
        output_path: 输出文件路径（可选）
        lang: 语言 (eng, zho, ml)
        start_page: 起始页码
        end_page: 结束页码
    """
    print(f"📄 正在处理PDF: {pdf_path}")
    print(f"   语言: {lang}")
    print(f"   起始页: {start_page + 1}")
    if end_page:
        print(f"   结束页: {end_page}")
    print()

    # 初始化OCR
    print("⏳ 正在初始化OCR模型...")
    ocr = MLXOCR(det_lang=lang, rec_lang=lang)
    print("✅ OCR初始化完成")
    print()

    # 转换PDF为图片
    print("📷 正在转换PDF为图片...")
    images = convert_from_path(
        pdf_path,
        first_page=start_page + 1,
        last_page=end_page,
        dpi=300
    )
    print(f"✅ 转换完成，共 {len(images)} 页")
    print()

    # 处理每一页
    results = []
    for i, image in enumerate(tqdm.tqdm(images, desc="OCR识别")):
        page_num = start_page + i + 1
        print(f"\r🔍 正在识别第 {page_num}/{len(images) + start_page} 页...", end="")

        # 执行OCR
        detections = ocr(image)

        # 提取文字
        texts = []
        for det in detections:
            text = det['text']
            score = det.get('rec_score', 0)
            texts.append(text)

        page_text = '\n'.join(texts)
        results.append({
            'page': page_num,
            'content': page_text
        })

    print()  # 换行
    print()

    # 格式化为Markdown
    output = []
    output.append(f"# {Path(pdf_path).stem}\n\n")
    output.append(f"> 从PDF提取 | 共 {len(results)} 页\n\n")
    output.append(f"> 使用MLX OCR | 语言: {lang}\n\n")
    output.append("---\n\n")

    for result in results:
        output.append(f"## Page {result['page']}\n\n")
        output.append(result['content'])
        output.append("\n\n---\n\n")

    markdown_content = ''.join(output)

    # 保存或返回
    if output_path:
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(markdown_content, encoding='utf-8')
        print(f"✅ 已保存到: {output_path}")
    else:
        print("="*60)
        print(markdown_content)
        print("="*60)

    return markdown_content


def extract_vocabulary_pdf(pdf_path: str, output_path: str = None):
    """
    提取词汇PDF的特殊处理
    """
    print("="*60)
    print("剑桥KET词汇PDF提取工具")
    print("="*60)
    print()

    # 使用英文模型
    content = extract_pdf_to_markdown(
        pdf_path=pdf_path,
        output_path=output_path,
        lang="eng",
        start_page=0,
        end_page=None  # 处理所有页面
    )

    # 后处理：清理和格式化
    print()
    print("📝 正在后处理内容...")

    lines = content.split('\n')
    cleaned_lines = []

    for line in lines:
        # 移除空行
        if not line.strip():
            continue

        # 清理多余的空白字符
        cleaned = ' '.join(line.split())

        # 跳过太短的行（可能是噪点）
        if len(cleaned) < 3:
            continue

        cleaned_lines.append(cleaned)

    cleaned_content = '\n'.join(cleaned_lines)

    # 保存清理后的内容
    if output_path:
        output_path = Path(output_path)
        clean_output_path = output_path.parent / (output_path.stem + "_cleaned" + output_path.suffix)
        clean_output_path.write_text(cleaned_content, encoding='utf-8')
        print(f"✅ 清理后的内容已保存到: {clean_output_path}")

    return cleaned_content


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description='使用MLX OCR提取PDF词汇',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  # 提取整个PDF
  python tools/ocr/extract_pdf_mlx_ocr.py input.pdf

  # 提取并保存到文件
  python tools/ocr/extract_pdf_mlx_ocr.py input.pdf -o output.md

  # 只提取前5页
  python tools/ocr/extract_pdf_mlx_ocr.py input.pdf --end 4
        """
    )

    parser.add_argument('pdf_path', help='PDF文件路径')
    parser.add_argument('-o', '--output', help='输出Markdown文件路径')
    parser.add_argument('-l', '--lang', default='eng',
                       choices=['eng', 'zho', 'ml'],
                       help='OCR语言 (默认: eng)')
    parser.add_argument('--start', type=int, default=0,
                       help='起始页码（从0开始，默认0）')
    parser.add_argument('--end', type=int,
                       help='结束页码（不包含，默认处理到最后一页）')
    parser.add_argument('--vocab', action='store_true',
                       help='词汇提取模式（应用特殊清理）')

    args = parser.parse_args()

    if args.vocab:
        extract_vocabulary_pdf(args.pdf_path, args.output)
    else:
        extract_pdf_to_markdown(
            args.pdf_path,
            args.output,
            args.lang,
            args.start,
            args.end
        )
