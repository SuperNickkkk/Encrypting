#!/bin/bash
set -e

echo "🚀 开始部署剑桥单词辅助记忆系统..."
echo "⚠️  使用服务器端构建模式"

SERVER="edu-app"
REMOTE_DIR="/opt/english-genius"

# 1. 清理并上传源代码
echo "📤 上传源代码到服务器..."
rsync -avz \
  --exclude '.next' \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude '.DS_Store' \
  --exclude '*.tar.gz' \
  $(pwd)/ $SERVER:$REMOTE_DIR/src/

# 2. 在服务器上构建 Docker 镜像
echo "🔧 在服务器上构建 Docker 镜像..."
ssh $SERVER << EOF
cd $REMOTE_DIR

# 创建 Dockerfile
cat > Dockerfile << 'DOCKERFILE_EOF'
# 构建阶段
FROM node:20-alpine AS builder

WORKDIR /app

# 复制依赖文件
COPY src/package.json src/package-lock.json* ./

# 安装依赖
RUN npm ci

# 复制源代码
COPY src/ .

# 构建应用
RUN npm run build

# 生产阶段
FROM node:20-alpine AS runner

WORKDIR /app

# 创建非 root 用户
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# 复制必要文件
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# 切换用户
USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
DOCKERFILE_EOF

# 创建 docker-compose.yml
cat > docker-compose.yml << 'COMPOSE_EOF'
services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: english-app
    expose:
      - "3000"
    networks:
      - apps-network
    env_file:
      - .env
    restart: unless-stopped

networks:
  apps-network:
    external: true
COMPOSE_EOF

# 构建并启动
docker compose build
docker compose up -d --force-recreate
EOF

echo "✅ 部署完成！"
echo ""
echo "📋 后续步骤："
echo "1. 配置环境变量：ssh $SERVER \"nano $REMOTE_DIR/.env\""
echo "2. 重启容器：ssh $SERVER \"cd $REMOTE_DIR && docker compose up -d --force-recreate\""
echo "3. 更新网关配置（见下方）"
echo ""
echo "🌐 访问地址: http://43.129.207.178/english/"
