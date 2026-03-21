#!/bin/bash
set -e

echo "🚀 开始部署剑桥单词辅助记忆系统..."

# 服务器配置
SERVER="edu-app"
REMOTE_DIR="/opt/eng-typing"

# 构建镜像
echo "📦 构建Docker镜像..."
docker build -t eng-typing:latest .

# 保存镜像到tar文件
echo "💾 保存镜像..."
docker save eng-typing:latest | gzip > eng-typing.tar.gz

# 上传到服务器
echo "📤 上传到服务器..."
ssh $SERVER "mkdir -p $REMOTE_DIR"
scp eng-typing.tar.gz $SERVER:$REMOTE_DIR/
scp docker-compose.prod.yml $SERVER:$REMOTE_DIR/docker-compose.yml

# 加载镜像并启动
echo "🔧 在服务器上启动容器..."
ssh $SERVER << EOF
cd $REMOTE_DIR
docker load < eng-typing.tar.gz
docker compose up -d --force-recreate
rm eng-typing.tar.gz
EOF

# 重启网关
echo "🔄 重启网关应用新路由..."
ssh $SERVER "cd /opt/gateway && docker compose up -d --force-recreate"

# 清理本地文件
echo "🧹 清理临时文件..."
rm eng-typing.tar.gz

echo "✅ 部署完成！"
echo "🌐 访问地址: http://43.129.207.178/eng-typing/"
