#!/bin/bash
set -e

echo "🚀 开始部署剑桥单词辅助记忆系统到生产服务器..."

# 服务器配置
SERVER="edu-app"
REMOTE_DIR="/opt/english-genius"

# 1. 构建 Docker 镜像
echo "📦 构建 Docker 镜像..."
docker build -t english-app:latest .

# 2. 保存镜像
echo "💾 保存镜像..."
docker save english-app:latest | gzip > english-app.tar.gz

# 3. 创建远程目录
echo "📁 创建远程目录..."
ssh $SERVER "mkdir -p $REMOTE_DIR"

# 4. 上传文件
echo "📤 上传文件到服务器..."
scp english-app.tar.gz $SERVER:$REMOTE_DIR/
scp docker-compose.prod.yml $SERVER:$REMOTE_DIR/docker-compose.yml

# 5. 加载镜像并启动容器
echo "🔧 在服务器上启动容器..."
ssh $SERVER << EOF
cd $REMOTE_DIR
docker load < english-app.tar.gz
docker compose up -d --force-recreate
rm english-app.tar.gz
EOF

# 6. 更新网关配置
echo "🔄 更新网关配置..."
ssh $SERVER "cat > /opt/gateway/nginx-english.conf" << 'NGINX_EOF'
location /english/ {
    # 代理到 Next.js 容器
    proxy_pass http://english-app:3000;

    # WebSocket 支持（Next.js HMR）
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';

    # 传递真实IP
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # 超时设置
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;
}
NGINX_EOF

echo "ℹ️  请手动将以下内容添加到服务器 /opt/gateway/nginx.conf："
echo "-----------------------------------"
cat << 'NGINX_EOF'
location /english/ {
    proxy_pass http://english-app:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;
}
NGINX_EOF
echo "-----------------------------------"

# 7. 清理本地文件
echo "🧹 清理临时文件..."
rm english-app.tar.gz

echo "✅ 部署完成！"
echo ""
echo "📋 后续步骤："
echo "1. 配置环境变量：ssh $SERVER \"nano $REMOTE_DIR/.env\""
echo "2. 更新网关配置：ssh $SERVER \"nano /opt/gateway/nginx.conf\""
echo "3. 重启网关：ssh $SERVER \"cd /opt/gateway && docker compose up -d --force-recreate\""
echo ""
echo "🌐 访问地址: http://43.129.207.178/english/"
