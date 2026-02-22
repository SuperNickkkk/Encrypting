# 英语打字小助手 - 部署快速参考

## 🚀 一键部署

```bash
# 首次部署
cd frontend && ./deploy.sh
```

## 📋 部署清单

### 准备阶段

- [ ] Supabase 项目已创建
- [ ] OpenAI API 密钥已获取
- [ ] 服务器 SSH 连接正常
- [ ] 本地 Docker 已安装

### 本地测试

- [ ] `npm install` 成功
- [ ] `npm run build` 成功
- [ ] `.next/standalone` 目录存在
- [ ] `npm run start` 本地运行正常

### 服务器配置

- [ ] `/opt/eng-typing` 目录已创建
- [ ] `.env` 文件已配置（权限 600）
- [ ] `apps-network` Docker 网络已创建
- [ ] 网关 Nginx 配置已更新
- [ ] 网关首页已添加导航

### 部署验证

- [ ] 容器状态：`docker ps | grep eng-typing`
- [ ] 日志无错误：`docker logs eng-typing-app`
- [ ] 首页可访问：http://43.129.207.178/eng-typing/
- [ ] 功能测试通过

## 🔧 常用命令

### 本地操作

```bash
# 构建
cd frontend && npm run build

# 本地运行
npm run start

# 部署
./deploy.sh
```

### 服务器操作

```bash
# 查看日志
ssh edu-app "docker logs eng-typing-app -f"

# 重启容器
ssh edu-app "docker restart eng-typing-app"

# 重建容器
ssh edu-app "cd /opt/eng-typing && docker compose up -d --force-recreate"

# 进入容器
ssh edu-app "docker exec -it eng-typing-app sh"

# 查看环境变量
ssh edu-app "cat /opt/eng-typing/.env"

# 重启网关
ssh edu-app "cd /opt/gateway && docker compose up -d --force-recreate"
```

### 故障排查

```bash
# 检查容器状态
ssh edu-app "docker ps -a | grep eng-typing"

# 查看日志
ssh edu-app "docker logs eng-typing-app --tail 100"

# 测试容器内部
ssh edu-app "docker exec eng-typing-app wget -O- http://localhost:3000"

# 检查网络
ssh edu-app "docker network inspect apps-network"

# 检查环境变量
ssh edu-app "docker exec eng-typing-app env | grep SUPABASE"
```

## 📁 关键文件

| 文件 | 路径 | 说明 |
|------|------|------|
| next.config.ts | frontend/ | Next.js 配置 |
| Dockerfile | frontend/ | 镜像构建 |
| docker-compose.prod.yml | frontend/ | 容器编排 |
| deploy.sh | frontend/ | 部署脚本 |
| .env | /opt/eng-typing/ | 环境变量（服务器） |
| nginx.conf | /opt/gateway/ | 网关配置（服务器） |
| index.html | /opt/gateway/ | 网关首页（服务器） |

## 🔐 环境变量模板

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
OPENAI_API_KEY=sk-your-openai-key
NEXT_PUBLIC_LICENSE_ENABLED=true
```

## 🌐 访问地址

- 应用首页: http://43.129.207.178/eng-typing/
- 网关首页: http://43.129.207.178/

## 📞 紧急回滚

```bash
# 停止容器
ssh edu-app "docker stop eng-typing-app"

# 删除容器
ssh edu-app "docker rm eng-typing-app"

# 从网关移除路由（编辑 nginx.conf）
ssh edu-app "nano /opt/gateway/nginx.conf"

# 重启网关
ssh edu-app "cd /opt/gateway && docker compose up -d --force-recreate"
```

## 📊 性能基准

- **镜像大小**: ~500MB
- **内存占用**: 200-400MB
- **CPU 使用**: < 10%（空闲）
- **启动时间**: ~5s
- **首屏加载**: < 3s

---

**详细文档**: 参见 `DEPLOYMENT-GUIDE.md`
