#!/bin/bash
# 克隆 fork 仓库进行二次开发
# 请替换 <YOUR_USERNAME>

MAIN_REPO="/Users/xiaoshengli/PROJECTs/eng-typing"
FORK_DIR="/Users/xiaoshengli/PROJECTs"
FORK_REPO="eng-typing-dev"

echo "🚀 设置二次开发工作空间..."

# 进入项目目录
cd "$FORK_DIR"

# 克隆你的 fork 仓库
echo "📥 克隆 fork 仓库..."
git clone https://github.com/<YOUR_USERNAME>/$FORK_REPO.git

# 进入 fork 目录
cd $FORK_REPO

# 添加主仓库为 upstream (上游仓库)
echo "🔗 添加主仓库为 upstream..."
git remote add upstream https://github.com/<YOUR_USERNAME>/eng-typing.git

# 验证远程仓库配置
echo "📡 远程仓库配置:"
git remote -v

echo ""
echo "✅ 设置完成!"
echo ""
echo "📁 目录结构:"
echo "  $MAIN_REPO    - 主仓库 (原始版本)"
echo "  $FORK_DIR/$FORK_REPO - 开发仓库 (你的修改)"
echo ""
echo "🔄 同步主仓库更新:"
echo "  cd $FORK_DIR/$FORK_REPO"
echo "  git fetch upstream"
echo "  git rebase upstream/main"
