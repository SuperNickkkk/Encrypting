#!/usr/bin/env python3
"""
测试 MLX OCR 功能
"""

import os
import sys
from pathlib import Path

# 添加项目路径
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root / "tools/ocr/mlx_ocr"))

from mlx_ocr import MLXOCR


def test_ocr(image_path: str, det_lang: str = "eng", rec_lang: str = "eng"):
    """
    测试MLX OCR

    Args:
        image_path: 图片路径
        det_lang: 检测语言 (eng, zho, ml)
        rec_lang: 识别语言 (eng, zho, kor, jpn等)
    """
    from PIL import Image

    print(f"🔍 测试 MLX OCR")
    print(f"   图片: {image_path}")
    print(f"   检测语言: {det_lang}")
    print(f"   识别语言: {rec_lang}")
    print()

    # 加载图片
    print("📷 正在加载图片...")
    image = Image.open(image_path)
    print(f"✅ 图片已加载: {image.size}")
    print()

    # 初始化OCR
    print("⏳ 正在初始化OCR模型（首次会自动下载模型）...")
    ocr = MLXOCR(det_lang=det_lang, rec_lang=rec_lang)
    print(f"✅ OCR初始化完成")
    print(f"   文本检测: TextDetector")
    print(f"   文本识别: TextRecognizer")
    print()

    # 执行OCR
    print("🔍 正在识别文字...")
    result = ocr(image)

    # 打印结果
    print()
    print("="*60)
    print("识别结果：")
    print("="*60)
    print(result)
    print("="*60)


def test_with_sample():
    """使用示例图片测试"""
    # 创建一个简单的测试图片
    from PIL import Image, ImageDraw, ImageFont

    # 创建测试图片
    img = Image.new('RGB', (400, 100), color='white')
    draw = ImageDraw.Draw(img)

    # 绘制文字
    text = "Hello World! This is a test."
    try:
        # 尝试使用系统字体
        font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 32)
    except:
        font = ImageFont.load_default()

    draw.text((20, 30), text, fill='black', font=font)

    # 保存
    test_img_path = "/tmp/test_ocr.png"
    img.save(test_img_path)
    print(f"✅ 创建测试图片: {test_img_path}")

    # 测试OCR
    test_ocr(test_img_path)


def test_with_pdf_page(pdf_path: str, page_num: int = 0):
    """测试PDF页面"""
    from PIL import Image
    from pdf2image import convert_from_path

    print(f"📄 正在处理PDF: {pdf_path}")
    print(f"   页码: {page_num + 1}")

    # 转换PDF页面为图片
    images = convert_from_path(pdf_path, first_page=page_num + 1, last_page=page_num + 1, dpi=300)
    img = images[0]

    # 保存临时图片
    temp_img_path = f"/tmp/pdf_page_{page_num}.png"
    img.save(temp_img_path)

    # 测试OCR
    test_ocr(temp_img_path, det_lang="eng", rec_lang="eng")

    # 删除临时文件
    os.remove(temp_img_path)


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description='测试MLX OCR')
    parser.add_argument('--sample', action='store_true', help='使用示例图片测试')
    parser.add_argument('--image', help='图片文件路径')
    parser.add_argument('--pdf', help='PDF文件路径')
    parser.add_argument('--page', type=int, default=0, help='PDF页码（从0开始）')
    parser.add_argument('--det-lang', default='eng', help='检测语言')
    parser.add_argument('--rec-lang', default='eng', help='识别语言')

    args = parser.parse_args()

    if args.sample:
        test_with_sample()
    elif args.pdf:
        test_with_pdf_page(args.pdf, args.page)
    elif args.image:
        test_ocr(args.image, args.det_lang, args.rec_lang)
    else:
        print("使用示例图片测试...")
        test_with_sample()
