#!/bin/bash

# Supabase 集成验证脚本

echo "🔍 Supabase 集成验证"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# 1. 检查环境变量
echo "1️⃣  检查环境变量..."
if [ -f ".env.local" ]; then
    echo "   ✅ .env.local 文件存在"
    if grep -q "NEXT_PUBLIC_SUPABASE_URL" .env.local; then
        echo "   ✅ SUPABASE_URL 已配置"
    else
        echo "   ❌ SUPABASE_URL 未配置"
    fi
    if grep -q "NEXT_PUBLIC_SUPABASE_ANON_KEY" .env.local; then
        echo "   ✅ SUPABASE_ANON_KEY 已配置"
    else
        echo "   ❌ SUPABASE_ANON_KEY 未配置"
    fi
else
    echo "   ❌ .env.local 文件不存在"
fi
echo ""

# 2. 检查依赖
echo "2️⃣  检查依赖..."
if npm list @supabase/supabase-js > /dev/null 2>&1; then
    echo "   ✅ @supabase/supabase-js 已安装"
else
    echo "   ❌ @supabase/supabase-js 未安装"
fi
echo ""

# 3. 检查文件
echo "3️⃣  检查集成文件..."
files=(
    "lib/supabase.ts"
    "lib/supabase-sync.ts"
    "lib/simple-auth.ts"
    "lib/migrate-to-supabase.ts"
    "components/supabase-initializer.tsx"
    "app/test-supabase/page.tsx"
)

for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo "   ✅ $file"
    else
        echo "   ❌ $file 不存在"
    fi
done
echo ""

# 4. 检查开发服务器
echo "4️⃣  检查开发服务器..."
if curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo "   ✅ 开发服务器正在运行"
    echo "   📍 http://localhost:3000"
else
    echo "   ❌ 开发服务器未运行"
fi
echo ""

# 5. 测试页面
echo "5️⃣  测试页面链接..."
echo "   📝 测试页面: http://localhost:3000/test-supabase"
echo "   🏠 主页面: http://localhost:3000"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ 验证完成！"
echo ""
echo "💡 下一步："
echo "   1. 访问 http://localhost:3000/test-supabase"
echo "   2. 按顺序执行测试"
echo "   3. 查看浏览器控制台日志"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
