#!/usr/bin/env python3
"""
PDF OCR 提取脚本
使用 Tesseract OCR 从扫描版 PDF 中提取文字和图片
"""

import os
import sys
import argparse
from pathlib import Path
import subprocess
import json
from typing import List, Dict, Any

# 检查依赖
try:
    from PIL import Image
    import pdf2image
    from pytesseract import image_to_string, image_to_data
except ImportError as e:
    print(f"❌ 缺少依赖库: {e}")
    print("\n请安装依赖:")
    print("  uv pip install pillow pdf2image pytesseract")
    sys.exit(1)


def check_tesseract():
    """检查 tesseract 是否已安装"""
    try:
        result = subprocess.run(['tesseract', '--version'],
                              capture_output=True, text=True)
        if result.returncode == 0:
            version = result.stdout.split('\n')[0]
            print(f"✅ 找到 Tesseract: {version}")
            return True
    except FileNotFoundError:
        pass
    print("❌ 未找到 tesseract，请先安装:")
    print("  brew install tesseract")
    print("  brew install tesseract-lang  # 安装语言包")
    return False


def check_languages():
    """检查可用的语言包"""
    try:
        result = subprocess.run(['tesseract', '--list-langs'],
                              capture_output=True, text=True)
        if result.returncode == 0:
            langs = result.stdout.strip().split('\n')[1:]  # 跳过第一行标题
            print(f"✅ 可用语言包: {len(langs)} 种")
            if 'chi_sim' in langs:
                print("   ✓ chi_sim (简体中文)")
            if 'chi_tra' in langs:
                print("   ✓ chi_tra (繁体中文)")
            if 'eng' in langs:
                print("   ✓ eng (英文)")
            return langs
    except Exception as e:
        print(f"⚠️  无法检查语言包: {e}")
    return []


def pdf_to_images(pdf_path: str, dpi: int = 300) -> List[Image.Image]:
    """将 PDF 转换为图片"""
    print(f"📄 正在转换 PDF: {pdf_path}")
    try:
        images = pdf2image.convert_from_path(pdf_path, dpi=dpi)
        print(f"✅ 转换完成，共 {len(images)} 页")
        return images
    except Exception as e:
        print(f"❌ PDF 转换失败: {e}")
        return []


def ocr_image(image: Image.Image, lang: str = 'eng+chi_sim') -> Dict[str, Any]:
    """对单张图片进行 OCR 识别"""
    try:
        # 获取文本
        text = image_to_string(image, lang=lang)

        # 获取详细数据（包括位置信息）
        data = image_to_data(image, lang=lang, output_type='dict')

        return {
            'text': text,
            'data': data
        }
    except Exception as e:
        print(f"⚠️  OCR 识别失败: {e}")
        return {'text': '', 'data': {}}


def extract_pdf(pdf_path: str, lang: str = 'eng+chi_sim',
                output_format: str = 'markdown') -> str:
    """
    从 PDF 中提取文字

    Args:
        pdf_path: PDF 文件路径
        lang: OCR 语言 (eng, chi_sim, chi_tra, 或组合如 eng+chi_sim)
        output_format: 输出格式 (markdown, json, text)

    Returns:
        提取的文本内容
    """
    pdf_path = Path(pdf_path)

    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF 文件不存在: {pdf_path}")

    # 转换 PDF 为图片
    images = pdf_to_images(str(pdf_path))

    if not images:
        return ""

    # 提取每一页的文字
    results = []

    for i, image in enumerate(images, 1):
        print(f"🔍 正在识别第 {i}/{len(images)} 页...")
        result = ocr_image(image, lang=lang)
        results.append({
            'page': i,
            'text': result['text']
        })

    # 格式化输出
    if output_format == 'json':
        return json.dumps(results, ensure_ascii=False, indent=2)
    elif output_format == 'text':
        return '\n\n'.join([f"--- Page {r['page']} ---\n{r['text']}"
                           for r in results])
    else:  # markdown
        output = []
        output.append(f"# {pdf_path.stem}\n\n")
        output.append(f"> 从 PDF 提取 | 共 {len(results)} 页\n\n")
        output.append("---\n\n")

        for r in results:
            output.append(f"## Page {r['page']}\n\n")
            output.append(r['text'])
            output.append("\n\n---\n\n")

        return ''.join(output)


def save_output(content: str, output_path: str):
    """保存输出内容"""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(content, encoding='utf-8')
    print(f"✅ 已保存到: {output_path}")


def main():
    parser = argparse.ArgumentParser(
        description='从扫描版 PDF 中提取文字（使用 Tesseract OCR）'
    )
    parser.add_argument('pdf_path', nargs='?', help='PDF 文件路径')
    parser.add_argument('-l', '--lang', default='eng+chi_sim',
                       help='OCR 语言 (默认: eng+chi_sim)')
    parser.add_argument('-f', '--format', default='markdown',
                       choices=['markdown', 'json', 'text'],
                       help='输出格式 (默认: markdown)')
    parser.add_argument('-o', '--output', help='输出文件路径')
    parser.add_argument('--dpi', type=int, default=300,
                       help='PDF 转图片的 DPI (默认: 300)')
    parser.add_argument('--check', action='store_true',
                       help='检查 Tesseract 安装和语言包')

    args = parser.parse_args()

    # 检查模式
    if args.check:
        print("🔍 检查 OCR 环境...\n")
        if not check_tesseract():
            sys.exit(1)
        check_languages()
        print("\n✅ OCR 环境检查完成")
        return

    # 提取模式
    print("🚀 开始 OCR 提取...\n")

    try:
        content = extract_pdf(
            args.pdf_path,
            lang=args.lang,
            output_format=args.format
        )

        if args.output:
            save_output(content, args.output)
        else:
            print("\n" + "="*50)
            print(content)
            print("="*50)

        print("\n✅ 提取完成!")

    except Exception as e:
        print(f"\n❌ 错误: {e}")
        sys.exit(1)


if __name__ == '__main__':
    main()
