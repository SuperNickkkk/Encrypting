# 英语打字小助手 - 快速部署指南

> 完整部署文档：[腾讯云轻量服务器-部署手册](/Users/xiaoshengli/Library/Mobile%20Documents/iCloud~md~obsidian/Documents/kepano-obsidian/Development/腾讯云轻量服务器-部署手册.md)

---

## 🚀 快速部署

### 前提条件

- ✅ 代码已提交到 Git
- ✅ Next.js 配置正确（`basePath: '/english'`）
- ✅ 依赖已安装（`npm install`）

### 一键部署

```bash
cd ~/PROJECTs/eng-typing/frontend
./deploy-server-build.sh
```

**脚本自动完成**：
1. 📤 上传源代码到服务器
2. 🔨 服务器端 Docker 构建
3. 🔄 重启容器
4. ✅ 部署完成

---

## 📋 部署后检查

### 1. 容器状态

```bash
ssh edu-app "docker ps | grep english"
```

预期输出：
```
english-app   Up X seconds   3000/tcp
```

### 2. 查看日志

```bash
ssh edu-app "docker logs english-app --tail 20"
```

预期输出：
```
▲ Next.js 16.1.6
✓ Ready in XXXms
```

### 3. 访问测试

```bash
# 方式 1: 命令行
curl -I http://43.129.207.178/english/

# 方式 2: 浏览器
open http://43.129.207.178/english/
```

预期结果：HTTP 200 OK

---

## 🛠️ 常用命令

### 查看日志

```bash
# 实时日志
ssh edu-app "docker logs english-app -f"

# 最近 100 行
ssh edu-app "docker logs english-app --tail 100"
```

### 重启容器

```bash
# 快速重启
ssh edu-app "docker restart english-app"

# 重建容器（修改配置后）
ssh edu-app "cd /opt/english-genius && docker compose up -d --force-recreate"
```

### 进入容器调试

```bash
ssh edu-app "docker exec -it english-app sh"
```

### 更新环境变量

```bash
# 1. 编辑环境变量
ssh edu-app "nano /opt/english-genius/.env"

# 2. 重启容器
ssh edu-app "cd /opt/english-genius && docker compose up -d --force-recreate"
```

### 重启网关

```bash
ssh edu-app "cd /opt/gateway && docker compose up -d --force-recreate"
```

---

## 🔧 配置文件位置

### 本地

| 文件 | 路径 |
|------|------|
| Next.js 配置 | `frontend/next.config.ts` |
| Dockerfile | `frontend/Dockerfile` |
| 部署脚本 | `frontend/deploy-server-build.sh` |
| 环境变量示例 | `frontend/.env.local.example` |

### 服务器

| 文件 | 路径 | 说明 |
|------|------|------|
| 环境变量 | `/opt/english-genius/.env` | 密钥配置 |
| 网关配置 | `/opt/gateway/nginx.conf` | 路由规则 |
| 部署目录 | `/opt/english-genius/` | 应用文件 |

---

## ⚙️ 关键配置

### next.config.ts

```typescript
const nextConfig: NextConfig = {
  // 必须启用 standalone
  output: 'standalone',

  // 必须配置 basePath
  basePath: '/english',

  // 安全配置
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
};
```

### 玑境变量 (.env)

```env
# Supabase（必需）
NEXT_PUBLIC_SUPABASE_URL=https://rirsxliydmstjqzgpkpk.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...

# OpenAI（头像生成）
OPENAI_API_KEY=sk-fBg4CaWMVkd1pLQnKbvoBIfkQlVVBOMV6TEzZ27Rk6YgBcSL

# 激活系统
NEXT_PUBLIC_LICENSE_ENABLED=true
```

### 网关配置 (nginx.conf)

```nginx
location /english/ {
    # 不要使用 rewrite
    proxy_pass http://english-app:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

---

## 🐛 故障排查

### 问题 1: 静态资源 404

**症状**: `/_next/static/...` 返回 404

**原因**: `basePath` 配置缺失或错误

**解决**:
```bash
# 检查配置
cat frontend/next.config.ts | grep basePath

# 应该输出: basePath: '/english'
```

### 问题 2: 容器启动失败

**症状**: `docker logs english-app` 显示错误

**检查**:
```bash
# 查看完整日志
ssh edu-app "docker logs english-app --tail 100"

# 常见原因：
# 1. 依赖缺失 → 检查 package.json
# 2. 环境变量错误 → 检查 .env 文件
# 3. 构建失败 → 检查 TypeScript 错误
```

### 问题 3: 网关路由不生效

**症状**: 访问 http://43.129.207.178/english/ 返回 404

**解决**:
```bash
# 1. 检查网关日志
ssh edu-app "docker logs gateway --tail 20"

# 2. 重启网关
ssh edu-app "cd /opt/gateway && docker compose up -d --force-recreate"

# 3. 验证配置
ssh edu-app "cat /opt/gateway/nginx.conf | grep -A 15 english/"
```

### 问题 4: 构建缓慢或失败

**症状**: 部署脚本超时

**解决**:
```bash
# 1. 检查服务器资源
ssh edu-app "free -h && df -h"

# 2. 手动构建测试
ssh edu-app "cd /opt/english-genius/src && npm run build"

# 3. 清理 Docker 缓存
ssh edu-app "docker system prune -a"
```

---

## 📊 性能指标

### 预期资源占用

| 指标 | 预期值 |
|------|--------|
| 镜像大小 | ~500MB |
| 内存使用 | 200-400MB |
| CPU 使用 | < 10%（空闲） |
| 启动时间 | ~5s |
| 构建时间 | 30-60s |

### 监控命令

```bash
# 实时资源使用
ssh edu-app "docker stats english-app"

# 镜像大小
ssh edu-app "docker images english-genius-app"
```

---

## 🔄 更新流程

### 代码修改后部署

```bash
# 1. 本地测试
cd ~/PROJECTs/eng-typing/frontend
npm run build
npm run start

# 2. 提交代码
git add .
git commit -m "描述更新内容"
git push

# 3. 部署到服务器
./deploy-server-build.sh

# 4. 验证部署
curl -I http://43.129.207.178/english/
```

### 依赖更新后部署

```bash
# 1. 更新依赖
npm install package-name

# 2. 测试构建
npm run build

# 3. 提交并部署
git add package.json package-lock.json
git commit -m "更新依赖"
git push

# 4. 执行部署
./deploy-server-build.sh
```

---

## 📚 相关文档

### 项目文档

- [部署成功报告](.github/../DEPLOYMENT-SUCCESS.md)
- [环境配置报告](.github/../ENVIRONMENT-CONFIGURED.md)
- [静态资源修复记录](.github/../FIX-STATIC-ASSETS.md)
- [完整部署指南](.github/../DEPLOYMENT-GUIDE.md)

### 服务器文档

- [腾讯云部署手册](/Users/xiaoshengli/Library/Mobile%20Documents/iCloud~md~obsidian/Documents/kepano-obsidian/Development/腾讯云轻量服务器-部署手册.md)

### 外部参考

- Next.js 部署: https://nextjs.org/docs/deployment
- Supabase 文档: https://supabase.com/docs
- Docker Compose: https://docs.docker.com/compose/

---

## 📞 快速参考

### 服务器连接

```bash
ssh edu-app
```

### 应用地址

- **本地**: http://localhost:3000/english/
- **生产**: http://43.129.207.178/english/

### 容器信息

- **名称**: english-app
- **端口**: 3000（内部）
- **网络**: apps-network

### 环境变量文件

```bash
# 本地示例
frontend/.env.local.example

# 生产环境
/opt/english-genius/.env
```

---

**最后更新**: 2026-02-21
**维护者**: Claude (Sonnet 4.5)
**状态**: 🟢 生产环境运行中
