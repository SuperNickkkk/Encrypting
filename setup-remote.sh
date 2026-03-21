#!/bin/bash
# 设置主仓库远程地址
# 替换 <YOUR_USERNAME> 为你的 GitHub 用户名

echo "🔧 设置主仓库远程地址..."

# 删除旧的 origin
git remote remove origin

# 添加新的 origin (请替换 <YOUR_USERNAME>)
git remote add origin https://github.com/<YOUR_USERNAME>/eng-typing.git

# 或者使用 SSH (推荐，如果你已配置 SSH 密钥)
# git remote add origin git@github.com:<YOUR_USERNAME>/eng-typing.git

# 验证远程地址
echo "📡 当前远程仓库:"
git remote -v

echo ""
echo "✅ 下一步:"
echo "1. 运行: git push -u origin main"
echo "2. 访问 GitHub 确认推送成功"
