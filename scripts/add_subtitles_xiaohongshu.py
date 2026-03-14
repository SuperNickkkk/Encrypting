#!/usr/bin/env python3
"""
小红书风格字幕添加工具 v2.0
- 超粗字体
- 黄色高亮背景
- 黑色文字
- 圆角边框
- 阴影效果
"""

from PIL import Image, ImageDraw, ImageFont
import os
from pathlib import Path

# 小红书风格字幕配置
SUBTITLES = [
    # 0:00-0:08 开场钩子
    {
        "start": 0,
        "end": 40,
        "text": "我给6岁女儿做了个\nAI时代的单词学习工具",
        "bg_color": "#FFEB3B",  # 小红书亮黄
        "text_color": "#000000",  # 黑色文字
        "size": 75,
        "position": "bottom",
        "style": "highlight_box"
    },
    # 0:08-0:18 核心问题
    {
        "start": 40,
        "end": 65,
        "text": "AI时代\n什么能力最重要？",
        "bg_color": "#FF9800",  # 橙色
        "text_color": "#FFFFFF",  # 白色文字
        "size": 80,
        "position": "center",
        "style": "highlight_box"
    },
    {
        "start": 65,
        "end": 90,
        "text": "主动学习 ✨\n元认知能力 🧠\n动手实践 ⌨️",
        "bg_color": "#4CAF50",  # 绿色
        "text_color": "#FFFFFF",
        "size": 70,
        "position": "center",
        "style": "emoji_box"
    },
    # 0:18-0:35 三大科技
    {
        "start": 90,
        "end": 130,
        "text": "🧠 间隔重复算法\n1天→3天→7天→30天",
        "bg_color": "#FFEB3B",  # 亮黄
        "text_color": "#000000",
        "size": 72,
        "position": "bottom",
        "style": "highlight_box"
    },
    {
        "start": 130,
        "end": 175,
        "text": "🎯 渐进式难度\n从85%到完全回忆",
        "bg_color": "#FFEB3B",
        "text_color": "#000000",
        "size": 72,
        "position": "bottom",
        "style": "highlight_box"
    },
    {
        "start": 175,
        "end": 220,
        "text": "⌨️ 打字+记忆\n记忆深度×3-5倍！",
        "bg_color": "#FFEB3B",
        "text_color": "#000000",
        "size": 72,
        "position": "bottom",
        "style": "highlight_box"
    },
    # 0:35-0:48 实战效果
    {
        "start": 220,
        "end": 265,
        "text": "244词×30天\n= 不假思索！",
        "bg_color": "#F44336",  # 红色
        "text_color": "#FFFFFF",
        "size": 85,
        "position": "center",
        "style": "impact_box"
    },
    {
        "start": 265,
        "end": 300,
        "text": "✨ 6-7岁黄金期\n每天仅10分钟",
        "bg_color": "#FFEB3B",
        "text_color": "#000000",
        "size": 70,
        "position": "bottom",
        "style": "highlight_box"
    },
    # 0:48-1:00 产品特点
    {
        "start": 300,
        "end": 380,
        "text": "🎨儿童友好 👨‍👩‍👧‍👦多账号 📱离线 🔒安全",
        "bg_color": "#2196F3",  # 蓝色
        "text_color": "#FFFFFF",
        "size": 60,
        "position": "bottom",
        "style": "feature_box"
    },
    # 1:00-1:15 行动号召
    {
        "start": 380,
        "end": 460,
        "text": "🎁 招募50位测试家庭\n免费+终身权益！",
        "bg_color": "#E91E63",  # 粉红
        "text_color": "#FFFFFF",
        "size": 80,
        "position": "center",
        "style": "cta_box"
    },
    {
        "start": 460,
        "end": 520,
        "text": "评论区回复\n「我要测试+年龄」",
        "bg_color": "#FFEB3B",
        "text_color": "#000000",
        "size": 85,
        "position": "center",
        "style": "highlight_box"
    },
    # 1:15-1:20 结尾升华
    {
        "start": 520,
        "end": 609,
        "text": "AI时代\n不是要比AI更聪明\n而是要更会学习",
        "bg_color": "#673AB7",  # 紫色
        "text_color": "#FFFFFF",
        "size": 65,
        "position": "center",
        "style": "closing_box"
    },
]

def get_subtitle_for_frame(frame_num):
    """获取指定帧应该显示的字幕"""
    for sub in SUBTITLES:
        if sub["start"] <= frame_num < sub["end"]:
            return sub
    return None

def draw_rounded_rectangle(draw, bbox, radius, fill_color, outline_color=None, outline_width=0):
    """绘制圆角矩形"""
    x1, y1, x2, y2 = bbox

    # 绘制圆角矩形
    draw.rounded_rectangle(
        [(x1, y1), (x2, y2)],
        radius=radius,
        fill=fill_color,
        outline=outline_color,
        width=outline_width
    )

def add_text_with_xiaohongshu_style(draw, text, position, font, text_color, bg_color, subtitle):
    """小红书风格文字 - 带圆角背景框"""
    lines = text.split('\n')
    line_height = int(font.size * 1.4)
    padding = 30  # 内边距

    # 计算最大宽度和总高度
    max_width = 0
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=font)
        text_width = bbox[2] - bbox[0]
        max_width = max(max_width, text_width)

    total_height = len(lines) * line_height

    # 计算背景框尺寸
    box_width = max_width + padding * 2
    box_height = total_height + padding * 2

    # 计算Y坐标
    if subtitle["position"] == "bottom":
        y = 680 - box_height
    elif subtitle["position"] == "center":
        y = 360 - box_height // 2
    else:  # top
        y = 30

    x = (1280 - box_width) // 2

    # 绘制阴影
    shadow_offset = 6
    draw_rounded_rectangle(
        draw,
        (x + shadow_offset, y + shadow_offset,
         x + box_width + shadow_offset, y + box_height + shadow_offset),
        radius=20,
        fill_color="#00000088"  # 半透明黑色阴影
    )

    # 绘制背景框
    draw_rounded_rectangle(
        draw,
        (x, y, x + box_width, y + box_height),
        radius=20,
        fill_color=bg_color
    )

    # 绘制白色边框（增加对比度）
    draw.rounded_rectangle(
        [(x, y), (x + box_width, y + box_height)],
        radius=20,
        outline="#FFFFFF",
        width=3
    )

    # 绘制文字
    text_y = y + padding
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=font)
        text_width = bbox[2] - bbox[0]
        text_x = x + (box_width - text_width) // 2

        # 文字阴影
        draw.text((text_x + 2, text_y + 2), line, font=font, fill="#00000066")

        # 主文字
        draw.text((text_x, text_y), line, font=font, fill=text_color)

        text_y += line_height

def process_frame(input_path, output_path, frame_num):
    """处理单帧图像"""
    img = Image.open(input_path)
    draw = ImageDraw.Draw(img, 'RGBA')

    subtitle = get_subtitle_for_frame(frame_num)
    if subtitle:
        # 尝试加载粗体字体
        font = None

        # macOS 粗体字体优先级
        font_paths = [
            "/System/Library/Fonts/Hiragino Sans GB.ttc",  # 冬青黑体
            "/System/Library/Fonts/PingFang.ttc",  # 苹方
            "/System/Library/Fonts/STHeiti Medium.ttc",  # 黑体-中
            "/System/Library/Fonts/Heiti.ttc",
        ]

        for font_path in font_paths:
            try:
                font = ImageFont.truetype(font_path, subtitle["size"])
                break
            except:
                continue

        if font is None:
            font = ImageFont.load_default()

        # 添加小红书风格字幕
        add_text_with_xiaohongshu_style(
            draw,
            subtitle["text"],
            subtitle["position"],
            font,
            subtitle["text_color"],
            subtitle["bg_color"],
            subtitle
        )

    img.save(output_path, 'PNG')

def main():
    input_dir = Path("/Users/xiaoshengli/Documents/Screenshot/frames")
    output_dir = Path("/Users/xiaoshengli/Documents/Screenshot/frames_with_subs_xhs")
    output_dir.mkdir(exist_ok=True)

    frames = sorted(input_dir.glob("frame_*.png"))

    print(f"🎨 小红书风格字幕处理中...")
    print(f"📁 处理 {len(frames)} 帧...")

    for i, frame_path in enumerate(frames):
        frame_num = int(frame_path.stem.split('_')[1])
        output_path = output_dir / frame_path.name

        process_frame(frame_path, output_path, frame_num)

        if (i + 1) % 50 == 0:
            print(f"✅ 已处理 {i + 1}/{len(frames)} 帧")

    print(f"\n🎉 完成！输出目录: {output_dir}")
    print(f"📹 下一步: 使用 ffmpeg 合成视频")

if __name__ == "__main__":
    main()
