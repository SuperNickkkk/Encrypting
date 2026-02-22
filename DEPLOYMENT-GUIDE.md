# 英语打字小助手 - 部署指南

## 📋 目录

1. [快速开始](#快速开始)
2. [本地测试](#本地测试)
3. [服务器配置](#服务器配置)
4. [部署执行](#部署执行)
5. [验证部署](#验证部署)
6. [故障排查](#故障排查)
7. [维护操作](#维护操作)

---

## 🚀 快速开始

### 前置条件

- ✅ 本地已安装 Node.js 20+
- ✅ 本地已安装 Docker
- ✅ 服务器访问权限（SSH 密钥配置）
- ✅ Supabase 项目已创建
- ✅ OpenAI API 密钥已获取

### 一键部署

```bash
# 1. 配置服务器环境（首次部署）
ssh edu-app 'bash -s' < deploy/setup-server.sh

# 2. 编辑服务器环境变量
ssh edu-app "nano /opt/eng-typing/.env"

# 3. 执行部署
cd frontend && ./deploy.sh
```

---

## 🧪 本地测试

在部署到服务器之前，建议先在本地测试构建：

```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 构建测试（standalone 模式）
npm run build

# 检查构建输出
ls -la .next/standalone/

# 本地运行测试
npm run start

# 访问测试
open http://localhost:3000
```

**预期结果**：
- ✅ `.next/standalone` 目录存在
- ✅ 包含 `server.js` 文件
- ✅ 本地访问首页正常

---

## ⚙️ 服务器配置

### 1. 初始化服务器环境

```bash
# 方式一：自动初始化（推荐）
ssh edu-app 'bash -s' < deploy/setup-server.sh

# 方式二：手动初始化
ssh edu-app
sudo mkdir -p /opt/eng-typing
sudo chown $USER:$USER /opt/eng-typing
docker network create apps-network  # 如果不存在
```

### 2. 配置环境变量

```bash
# 编辑环境变量文件
ssh edu-app "nano /opt/eng-typing/.env"
```

填入以下内容：

```env
# Supabase 配置
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# OpenAI API（用于头像生成）
OPENAI_API_KEY=sk-your-openai-key-here

# 激活系统开关
NEXT_PUBLIC_LICENSE_ENABLED=true
```

**安全提示**：
- ⚠️ 不要将 `.env` 文件提交到 Git
- ⚠️ 文件权限应为 `600`（仅所有者可读写）
- ⚠️ 定期轮换 API 密钥

### 3. 配置网关路由

```bash
# 编辑网关 Nginx 配置
ssh edu-app "nano /opt/gateway/nginx.conf"
```

在 `location /` 块之前添加：

```nginx
# 英语打字小助手
location /eng-typing/ {
    proxy_pass http://eng-typing-app:3000;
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
```

### 4. 更新网关首页

```bash
# 编辑网关首页
ssh edu-app "nano /opt/gateway/index.html"
```

在导航区域添加：

```html
<a href="/eng-typing/" class="app-link">
  <div class="icon">🔤</div>
  <div class="name">英语打字</div>
  <div class="desc">智能记忆单词</div>
</a>
```

---

## 🚀 部署执行

### 自动部署（推荐）

```bash
cd frontend
./deploy.sh
```

**脚本流程**：
1. 🏗️ 构建 Docker 镜像
2. 💾 保存镜像到 tar 文件
3. 📤 上传到服务器
4. 🔧 在服务器上加载并启动容器
5. 🔄 重启网关应用新路由
6. 🧹 清理临时文件

### 手动部署

如果自动脚本失败，可以手动执行：

```bash
# 1. 本地构建镜像
cd frontend
docker build -t eng-typing:latest .

# 2. 保存镜像
docker save eng-typing:latest | gzip > eng-typing.tar.gz

# 3. 上传到服务器
scp eng-typing.tar.gz edu-app:/opt/eng-typing/
scp docker-compose.prod.yml edu-app:/opt/eng-typing/docker-compose.yml

# 4. 在服务器上加载并启动
ssh edu-app << 'EOF'
cd /opt/eng-typing
docker load < eng-typing.tar.gz
docker compose up -d --force-recreate
rm eng-typing.tar.gz
EOF

# 5. 重启网关
ssh edu-app "cd /opt/gateway && docker compose up -d --force-recreate"
```

---

## ✅ 验证部署

### 1. 检查容器状态

```bash
ssh edu-app "docker ps | grep eng-typing"
```

**预期输出**：
```
eng-typing-app   ...   Up   0.0.0.0:3000->3000/tcp
```

### 2. 查看容器日志

```bash
# 实时日志
ssh edu-app "docker logs eng-typing-app -f"

# 最近 100 行
ssh edu-app "docker logs eng-typing-app --tail 100"
```

**预期输出**：
```
▲ Next.js 16.1.6
- Local:        http://localhost:3000
- Network:      http://172.18.0.3:3000

✓ Ready in 2.3s
```

### 3. 访问测试

```bash
# 方式一：命令行测试
curl -I http://43.129.207.178/eng-typing/

# 方式二：浏览器访问
open http://43.129.207.178/eng-typing/
```

### 4. 功能验证清单

- [ ] 首页可访问
- [ ] 静态资源加载正常（CSS/JS）
- [ ] Supabase 连接正常
- [ ] API routes 可用
- [ ] 页面路由工作正常
- [ ] 头像生成功能可用

---

## 🔍 故障排查

### 问题 1: 页面白屏

**症状**：访问页面显示空白

**排查步骤**：

```bash
# 1. 检查容器日志
ssh edu-app "docker logs eng-typing-app --tail 50"

# 2. 检查环境变量
ssh edu-app "docker exec eng-typing-app env | grep SUPABASE"

# 3. 测试容器内部访问
ssh edu-app "docker exec eng-typing-app wget -O- http://localhost:3000"
```

**常见原因**：
- ❌ 环境变量未正确注入
- ❌ `basePath` 配置错误
- ❌ 静态资源路径问题

---

### 问题 2: API 404

**症状**：API 调用返回 404

**排查步骤**：

```bash
# 1. 测试直接访问
curl http://43.129.207.178/eng-typing/api/health

# 2. 检查 Nginx 配置
ssh edu-app "cat /opt/gateway/nginx.conf | grep -A 10 eng-typing"

# 3. 测试容器内部 API
ssh edu-app "docker exec eng-typing-app wget -O- http://localhost:3000/api/health"
```

---

### 问题 3: Supabase 连接失败

**症状**：数据库相关功能不可用

**排查步骤**：

```bash
# 1. 检查环境变量
ssh edu-app "cat /opt/eng-typing/.env"

# 2. 验证 Supabase URL
ssh edu-app "curl -I https://your-project.supabase.co"

# 3. 查看容器日志中的错误
ssh edu-app "docker logs eng-typing-app | grep -i supabase"
```

---

### 问题 4: 构建失败

**症状**：Docker 镜像构建失败

**排查步骤**：

```bash
# 1. 检查 Node 版本
node --version  # 应该 >= 20

# 2. 清理本地缓存
cd frontend
rm -rf .next node_modules
npm install
npm run build

# 3. 检查磁盘空间
df -h
```

---

## 🛠️ 维护操作

### 查看日志

```bash
# 实时日志
ssh edu-app "docker logs eng-typing-app -f"

# 最近日志
ssh edu-app "docker logs eng-typing-app --tail 100"

# 带时间戳
ssh edu-app "docker logs eng-typing-app -t"
```

### 重启服务

```bash
# 快速重启
ssh edu-app "docker restart eng-typing-app"

# 重建容器（更新配置后）
ssh edu-app "cd /opt/eng-typing && docker compose up -d --force-recreate"
```

### 进入容器调试

```bash
ssh edu-app "docker exec -it eng-typing-app sh"
```

### 更新环境变量

```bash
# 1. 编辑环境变量文件
ssh edu-app "nano /opt/eng-typing/.env"

# 2. 重启容器使变量生效
ssh edu-app "cd /opt/eng-typing && docker compose up -d --force-recreate"
```

### 更新部署

```bash
# 修改代码后重新部署
cd frontend
./deploy.sh
```

---

## 📊 性能监控

### 容器资源使用

```bash
# 实时监控
ssh edu-app "docker stats eng-typing-app"

# 检查镜像大小
ssh edu-app "docker images eng-typing"
```

### 预期资源占用

- **CPU**: < 10%（空闲时）
- **内存**: 200-400MB
- **镜像大小**: ~500MB

---

## 🔐 安全建议

1. **密钥管理**
   - ⚠️ 定期轮换 API 密钥
   - ⚠️ 使用不同的密钥用于开发/生产
   - ⚠️ 限制 API 密钥权限范围

2. **容器安全**
   - ✅ 使用非 root 用户运行（已配置）
   - ✅ 限制容器网络访问
   - ✅ 定期更新基础镜像

3. **网络安全**
   - ✅ 通过网关反向代理访问
   - ✅ 不暴露容器端口到公网
   - ✅ 启用 HTTPS（在网关层配置）

---

## 📚 附录

### 文件结构

```
frontend/
├── Dockerfile                    # Docker 镜像构建
├── .dockerignore                 # Docker 构建排除
├── docker-compose.prod.yml       # 生产环境编排
├── deploy.sh                     # 一键部署脚本
├── next.config.ts               # Next.js 配置（standalone + basePath）
└── ...

deploy/
├── server-env.example           # 环境变量示例
├── gateway-nginx.conf           # 网关 Nginx 配置
├── gateway-index.html           # 网关首页导航
└── setup-server.sh              # 服务器初始化脚本
```

### 端口映射

| 服务 | 容器端口 | 暴露端口 | 访问地址 |
|------|---------|---------|----------|
| eng-typing-app | 3000 | 3000 (内网) | http://43.129.207.178/eng-typing/ |

### 相关文档

- Next.js Docker 部署: https://nextjs.org/docs/deployment#docker-image
- Supabase 文档: https://supabase.com/docs
- 腾讯云部署手册: `/Users/xiaoshengli/Library/Mobile Documents/iCloud~md~obsidian/Documents/kepano-obsidian/Development/腾讯云轻量服务器-部署手册.md`

---

## 🆘 获取帮助

如遇到问题，请检查：

1. ✅ 容器日志：`docker logs eng-typing-app`
2. ✅ Nginx 日志：`ssh edu-app "docker logs gateway --tail 50"`
3. ✅ 环境变量：`ssh edu-app "cat /opt/eng-typing/.env"`
4. ✅ 网络连通性：`ssh edu-app "docker network inspect apps-network"`

---

**部署成功后，应用将在 http://43.129.207.178/eng-typing/ 可访问。**
