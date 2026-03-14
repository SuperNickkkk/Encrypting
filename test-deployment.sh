#!/bin/bash

echo "🧪 香港服务器部署测试脚本"
echo "================================"
echo ""

SERVER="edu-app"
APP_URL="http://43.129.207.178/english/"

echo "📋 1. 检查容器状态"
echo "-------------------"
ssh $SERVER "docker ps | grep english-app"
echo ""

echo "📋 2. 检查应用日志（最近20行）"
echo "-------------------------------"
ssh $SERVER "docker logs english-app 2>&1 | tail -20"
echo ""

echo "📋 3. 测试 HTTP 访问"
echo "--------------------"
curl -I $APP_URL 2>&1 | head -10
echo ""

echo "📋 4. 检查环境变量"
echo "-------------------"
ssh $SERVER "docker exec english-app env | grep -E '(SUPABASE|OPENAI|LICENSE)'"
echo ""

echo "✅ 测试完成！"
echo ""
echo "🌐 访问地址: $APP_URL"
echo "📝 测试步骤请参考: SERVER_DEPLOY_TEST.md"
