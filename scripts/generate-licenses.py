#!/usr/bin/env python3
"""
奶爸学习工具 - 激活码生成器
生成格式: DADLEARN-XXXXXXXX (14位)
价格: ¥20 永久使用
"""

import random
import string
import sys
from typing import List


def generate_license_code() -> str:
    """
    生成一个激活码
    格式: DADLEARN-XXXXXXXX
    - 前缀: DADLEARN (奶爸学习)
    - 后8位: 随机大写字母和数字
    """
    prefix = "DADLEARN"
    # 生成8位随机字符（大写字母+数字）
    suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
    return f"{prefix}-{suffix}"


def generate_multiple_codes(count: int) -> List[str]:
    """
    生成多个激活码（确保不重复）
    """
    codes = set()
    while len(codes) < count:
        codes.add(generate_license_code())
    return sorted(list(codes))


def print_codes_for_sql(codes: List[str]) -> None:
    """
    打印SQL INSERT语句格式
    """
    print("\n-- ============================================================================")
    print(f"-- 生成 {len(codes)} 个激活码")
    print("-- ============================================================================\n")
    print("INSERT INTO public.licenses (code) VALUES")

    for i, code in enumerate(codes):
        if i < len(codes) - 1:
            print(f"  ('{code}'),")
        else:
            print(f"  ('{code}');")

    print("\n-- ============================================================================")
    print("-- 完成！请复制上面的SQL语句到Supabase SQL Editor执行")
    print("-- ============================================================================\n")


def print_codes_as_list(codes: List[str]) -> None:
    """
    打印纯文本列表格式（用于手动分发）
    """
    print("\n" + "="*60)
    print(f"激活码列表 (共 {len(codes)} 个)")
    print("="*60 + "\n")

    for i, code in enumerate(codes, 1):
        print(f"{i:3d}. {code}")

    print("\n" + "="*60)
    print("提示: 每个激活码售价 ¥20，永久使用")
    print("="*60 + "\n")


def save_to_file(codes: List[str], filename: str = "licenses.txt") -> None:
    """
    保存激活码到文件
    """
    with open(filename, 'w', encoding='utf-8') as f:
        f.write("奶爸学习工具 - 激活码列表\n")
        f.write("="*60 + "\n")
        f.write(f"生成时间: {__import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        f.write(f"数量: {len(codes)}\n")
        f.write(f"价格: ¥20/个\n")
        f.write("="*60 + "\n\n")

        for i, code in enumerate(codes, 1):
            f.write(f"{i:3d}. {code}\n")

        f.write("\n" + "="*60 + "\n")
        f.write("使用说明:\n")
        f.write("1. 将激活码发送给用户\n")
        f.write("2. 用户在应用中输入激活码\n")
        f.write("3. 激活后永久使用所有功能\n")
        f.write("="*60 + "\n")

    print(f"\n✅ 激活码已保存到文件: {filename}")


def main():
    """
    主函数
    """
    print("\n" + "="*60)
    print("奶爸学习工具 - 激活码生成器")
    print("="*60 + "\n")

    # 获取生成数量
    if len(sys.argv) > 1:
        try:
            count = int(sys.argv[1])
            if count <= 0:
                print("❌ 错误: 数量必须大于0")
                sys.exit(1)
        except ValueError:
            print("❌ 错误: 请输入有效的数字")
            print("用法: python generate-licenses.py [数量]")
            sys.exit(1)
    else:
        # 默认生成50个
        count = 50

    print(f"正在生成 {count} 个激活码...\n")

    # 生成激活码
    codes = generate_multiple_codes(count)

    # 打印纯文本列表
    print_codes_as_list(codes)

    # 询问是否需要SQL格式
    print("\n是否需要生成SQL INSERT语句？(y/n): ", end='')
    try:
        choice = input().strip().lower()
        if choice == 'y':
            print_codes_for_sql(codes)
    except (EOFError, KeyboardInterrupt):
        print("\n")

    # 询问是否保存到文件
    print("\n是否保存到文件？(y/n): ", end='')
    try:
        choice = input().strip().lower()
        if choice == 'y':
            filename = f"licenses_{__import__('datetime').datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
            save_to_file(codes, filename)
    except (EOFError, KeyboardInterrupt):
        print("\n")

    print("\n✅ 完成！\n")


if __name__ == "__main__":
    main()
