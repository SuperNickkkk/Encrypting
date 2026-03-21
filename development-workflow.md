# 二次开发工作流程指南

## 🎯 开发流程

### 1. 开始新功能开发

```bash
# 进入开发目录
cd /Users/xiaoshengli/PROJECTs/eng-typing-dev

# 拉取最新代码
git pull origin main

# 创建功能分支
git checkout -b feature/your-feature-name

# 进行开发...
# 修改代码、测试、提交
git add .
git commit -m "feat: add your feature description"

# 推送到你的 fork
git push origin feature/your-feature-name
```

### 2. 同步主仓库更新

```bash
# 进入开发目录
cd /Users/xiaoshengli/PROJECTs/eng-typing-dev

# 拉取主仓库更新
git fetch upstream

# 合并主仓库更新到当前分支
git merge upstream/main

# 如果有冲突，解决冲突后：
# git add .
# git commit -m "chore: resolve merge conflicts"

# 推送更新
git push origin main
```

### 3. 常用 Git 命令

```bash
# 查看远程仓库
git remote -v

# 查看当前分支
git branch

# 查看状态
git status

# 查看提交历史
git log --oneline --graph --all

# 查看文件差异
git diff

# 丢弃本地修改（谨慎使用）
git restore <filename>
```

### 4. 从主仓库创建新的开发分支

```bash
# 确保在 main 分支
git checkout main

# 同步最新代码
git fetch upstream
git merge upstream/main

# 创建新分支
git checkout -b feature/new-feature

# 推送新分支
git push -u origin feature/new-feature
```

## 📋 分支命名规范

- `feature/xxx` - 新功能
- `fix/xxx` - 修复 bug
- `chore/xxx` - 杂项（更新配置、依赖等）
- `docs/xxx` - 文档更新
- `refactor/xxx` - 代码重构

## 🔐 保护主仓库

**重要**：主仓库 (`eng-typing`) 应该设置为只读，不要直接在主仓库进行开发。

所有开发都在 fork 的仓库 (`eng-typing-dev`) 中进行。

## 📤 将改进合并回主仓库

如果你的改进对主仓库有益，可以：

1. 在开发仓库中创建 Pull Request
2. 从 `eng-typing-dev` 的功能分支 → `eng-typing` 的 `main` 分支
3. 等待代码审查和合并
