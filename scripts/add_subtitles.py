#!/usr/bin/env python3
"""
小红书风格字幕添加工具
夸张字体 + 鲜艳颜色 + 动态效果
"""

from PIL import Image, ImageDraw, ImageFont
import os
from pathlib import Path

# 字幕配置 - 按时间顺序
SUBTITLES = [
    # 0:00-0:08 开场钩子
    {
        "start": 0,
        "end": 40,  # 0-8秒 (5fps × 8 = 40帧)
        "text": "我给6岁女儿做了个\nAI时代的单词学习工具",
        "color": "#FF1493",  # 亮粉色
        "size": 80,
        "position": "bottom",
        "style": "bold"
    },
    # 0:08-0:18 核心问题
    {
        "start": 40,
        "end": 90,  # 8-18秒
        "text": "在AI时代\n什么能力最重要？",
        "color": "#FFD700",  # 金色
        "size": 70,
        "position": "center",
        "style": "bold"
    },
    {
        "start": 50,
        "end": 85,
        "text": "主动学习 ✨\n元认知 🧠\n动手实践 ⌨️",
        "color": "#00CED1",  # 青色
        "size": 60,
        "position": "center",
        "style": "emoji"
    },
    # 0:18-0:35 三大科技
    {
        "start": 90,
        "end": 130,
        "text": "🧠 间隔重复算法\n1天→3天→7天→30天",
        "color": "#FF6347",  # 番茄红
        "size": 65,
        "position": "bottom",
        "style": "highlight"
    },
    {
        "start": 130,
        "end": 175,
        "text": "🎯 渐进式难度\n从85%提示到完全回忆",
        "color": "#32CD32",  # 鲜绿色
        "size": 65,
        "position": "bottom",
        "style": "highlight"
    },
    {
        "start": 175,
        "end": 220,
        "text": "⌨️ 打字+记忆\n记忆深度提升3-5倍！",
        "color": "#9400D3",  # 紫罗兰
        "size": 65,
        "position": "bottom",
        "style": "highlight"
    },
    # 0:35-0:48 实战效果
    {
        "start": 220,
        "end": 265,
        "text": "244个单词 × 30天\n= 不假思索",
        "color": "#FF4500",  # 橙红色
        "size": 70,
        "position": "center",
        "style": "impact"
    },
    {
        "start": 265,
        "end": 300,
        "text": "✨ 6-7岁黄金期\n每天10分钟",
        "color": "#FF69B4",  # 热粉色
        "size": 65,
        "position": "bottom",
        "style": "emoji"
    },
    # 0:48-1:00 产品特点
    {
        "start": 300,
        "end": 380,
        "text": "🎨 儿童友好 👨‍👩‍👧‍👦 多账号\n📱 离线可用 🔒 安全",
        "color": "#4169E1",  # 皇家蓝
        "size": 55,
        "position": "bottom",
        "style": "feature"
    },
    # 1:00-1:15 行动号召
    {
        "start": 380,
        "end": 460,
        "text": "🎁 招募50位测试家庭\n免费使用 + 终身权益",
        "color": "#FF1493",  # 亮粉色
        "size": 70,
        "position": "center",
        "style": "cta"
    },
    {
        "start": 460,
        "end": 520,
        "text": '评论区回复\n"我要测试"+孩子年龄',
        "color": "#FFD700",  # 金色
        "size": 75,
        "position": "center",
        "style": "impact"
    },
    # 1:15-1:20 结尾升华
    {
        "start": 520,
        "end": 609,
        "text": "AI时代\n不是要比AI更聪明\n而是要更会学习",
        "color": "#FFFFFF",  # 白色
        "size": 60,
        "position": "center",
        "style": "closing"
    },
]

def get_subtitle_for_frame(frame_num):
    """获取指定帧应该显示的字幕"""
    for sub in SUBTITLES:
        if sub["start"] <= frame_num < sub["end"]:
            return sub
    return None

def add_text_with_style(draw, text, position, font, color, subtitle):
    """添加带样式的文字"""
    lines = text.split('\n')
    line_height = font.size * 1.3

    # 计算总高度
    total_height = len(lines) * line_height

    # 计算Y坐标
    if subtitle["position"] == "bottom":
        y = 650 - total_height
    elif subtitle["position"] == "center":
        y = 355 - total_height // 2
    else:  # top
        y = 50

    for i, line in enumerate(lines):
        # 计算文字宽度
        bbox = draw.textbbox((0, 0), line, font=font)
        text_width = bbox[2] - bbox[0]
        x = (1280 - text_width) // 2

        # 绘制阴影/描边
        shadow_offset = 4
        draw.text((x + shadow_offset, y + shadow_offset), line,
                 font=font, fill="#000000")

        # 绘制主文字
        draw.text((x, y), line, font=font, fill=color)

        y += line_height

def process_frame(input_path, output_path, frame_num):
    """处理单帧图像"""
    img = Image.open(input_path)

    # 创建绘制对象
    draw = ImageDraw.Draw(img, 'RGBA')

    # 获取字幕
    subtitle = get_subtitle_for_frame(frame_num)
    if subtitle:
        # 尝试加载字体
        try:
            # macOS 中文字体
            font_paths = [
                "/System/Library/Fonts/PingFang.ttc",
                "/System/Library/Fonts/STHeiti Light.ttc",
                "/System/Library/Fonts/Heiti.ttc",
            ]

            font = None
            for font_path in font_paths:
                try:
                    font = ImageFont.truetype(font_path, subtitle["size"])
                    break
                except:
                    continue

            if font is None:
                font = ImageFont.load_default()

            # 添加文字
            add_text_with_style(draw, subtitle["text"],
                              subtitle["position"],
                              font, subtitle["color"], subtitle)

        except Exception as e:
            print(f"字体加载失败: {e}")
            # 使用默认字体
            font = ImageFont.load_default()
            add_text_with_style(draw, subtitle["text"],
                              subtitle["position"],
                              font, subtitle["color"], subtitle)

    # 保存
    img.save(output_path, 'PNG')

def main():
    input_dir = Path("/Users/xiaoshengli/Documents/Screenshot/frames")
    output_dir = Path("/Users/xiaoshengli/Documents/Screenshot/frames_with_subs")
    output_dir.mkdir(exist_ok=True)

    # 获取所有帧
    frames = sorted(input_dir.glob("frame_*.png"))

    print(f"开始处理 {len(frames)} 帧...")

    for i, frame_path in enumerate(frames):
        # 提取帧号
        frame_num = int(frame_path.stem.split('_')[1])

        output_path = output_dir / frame_path.name

        process_frame(frame_path, output_path, frame_num)

        # 显示进度
        if (i + 1) % 50 == 0:
            print(f"已处理 {i + 1}/{len(frames)} 帧")

    print(f"✅ 完成！输出目录: {output_dir}")
    print(f"📹 下一步: 使用 ffmpeg 合成视频")

if __name__ == "__main__":
    main()
