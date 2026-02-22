#!/bin/bash
# 服务器端初始化脚本
# 在服务器上运行此脚本来初始化部署目录

set -e

echo "🔧 初始化英语打字小助手部署环境..."

# 创建部署目录
REMOTE_DIR="/opt/eng-typing"
sudo mkdir -p $REMOTE_DIR
sudo chown $USER:$USER $REMOTE_DIR

# 创建环境变量文件
if [ ! -f "$REMOTE_DIR/.env" ]; then
    echo "📝 创建环境变量文件..."
    cat > $REMOTE_DIR/.env << 'EOF'
# Supabase 配置
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# OpenAI API（用于头像生成）
OPENAI_API_KEY=sk-your-openai-key-here

# 激活系统开关
NEXT_PUBLIC_LICENSE_ENABLED=true
EOF
    chmod 600 $REMOTE_DIR/.env
    echo "⚠️  请编辑 $REMOTE_DIR/.env 并填入真实的密钥"
else
    echo "✅ 环境变量文件已存在"
fi

# 确保 Docker 网络存在
if ! docker network ls | grep -q apps-network; then
    echo "🌐 创建 Docker 网络..."
    docker network create apps-network
else
    echo "✅ Docker 网络已存在"
fi

echo "✅ 服务器环境初始化完成！"
echo "📝 下一步：编辑 $REMOTE_DIR/.env 填入真实密钥"
