#!/bin/bash

# Supabase 数据库修复脚本执行器
#
# 使用方法：
#   方法 1: 使用 DATABASE_URL
#     export DATABASE_URL="postgresql://postgres:[password]@db.xxx.supabase.co:5432/postgres"
#     ./run-supabase-fix.sh
#
#   方法 2: 交互式输入
#     ./run-supabase-fix.sh
#
#   方法 3: 命令行参数
#     ./run-supabase-fix.sh "postgresql://..."
#

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
SQL_FILE="$PROJECT_ROOT/supabase-fix-v2.sql"

echo "🔧 Supabase 数据库修复脚本执行器"
echo "===================================="
echo ""

# 检查 SQL 文件是否存在
if [ ! -f "$SQL_FILE" ]; then
    echo "❌ 错误: 找不到 SQL 脚本文件: $SQL_FILE"
    exit 1
fi

echo "📄 SQL 脚本: $SQL_FILE"
echo ""

# 获取 DATABASE_URL
if [ -z "$1" ]; then
    if [ -z "$DATABASE_URL" ]; then
        echo "📝 请输入 DATABASE_URL:"
        echo "格式: postgresql://postgres:[password]@db.xxx.supabase.co:5432/postgres"
        echo ""
        read -s -p "DATABASE_URL: " DB_URL
        echo ""
        DATABASE_URL="$DB_URL"
    fi
else
    DATABASE_URL="$1"
fi

if [ -z "$DATABASE_URL" ]; then
    echo "❌ 错误: DATABASE_URL 未设置"
    echo ""
    echo "💡 如何获取 DATABASE_URL:"
    echo "1. 访问 https://supabase.com/dashboard"
    echo "2. 选择你的项目"
    echo "3. Settings → Database"
    echo "4. 复制 Connection String (URI format)"
    echo "5. 粘贴 [YOUR-PASSWORD] 替换为你的数据库密码"
    exit 1
fi

echo "🔗 连接到数据库..."
echo ""

# 使用 psql 执行脚本
if command -v psql &> /dev/null; then
    echo "✅ 使用 psql 执行脚本..."
    echo ""

    # 执行 SQL 文件
    psql "$DATABASE_URL" -f "$SQL_FILE"

    echo ""
    echo "✅ 脚本执行完成！"
else
    echo "❌ 错误: 未找到 psql 命令"
    echo ""
    echo "💡 安装方法:"
    echo "  macOS:   brew install postgresql"
    echo "  Ubuntu:  sudo apt-get install postgresql-client"
    echo "  Windows: https://www.postgresql.org/download/windows/"
    exit 1
fi

echo ""
echo "📋 验证结果..."
echo ""

# 验证列类型
echo "1️⃣ 检查列类型:"
psql "$DATABASE_URL" -c "
SELECT
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;
"

echo ""
echo "2️⃣ 检查 RLS 策略:"
psql "$DATABASE_URL" -c "
SELECT
    tablename,
    policyname,
    cmd
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;
"

echo ""
echo "✅ 修复完成！"
echo ""
echo "📝 下一步:"
echo "1. 刷新应用: http://43.129.207.178/english/"
echo "2. 完成一个单词练习"
echo "3. 检查控制台是否有同步成功日志"
