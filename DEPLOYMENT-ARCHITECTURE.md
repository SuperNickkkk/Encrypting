# 英语打字小助手 - 部署架构图

## 系统架构

```
┌─────────────────────────────────────────────────────────────────┐
│                         Internet                                │
│                    (43.129.207.178)                             │
└────────────────────────────┬────────────────────────────────────┘
                             │
                    HTTP/HTTPS (Port 80/443)
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                    Gateway Container                            │
│                    (Nginx Alpine)                               │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  /opt/gateway/nginx.conf                                │   │
│  │                                                          │   │
│  │  location /math/      → math-app:80                     │   │
│  │  location /eng-typing/ → eng-typing-app:3000            │   │
│  │  location /         → index.html (App Launcher)         │   │
│  └─────────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────────┘
                             │
                    Docker Network: apps-network
                             │
         ┌───────────────────┴───────────────────┐
         │                                       │
┌────────▼─────────┐                   ┌────────▼─────────────┐
│  math-app        │                   │  eng-typing-app      │
│  (Nginx Alpine)  │                   │  (Node.js Next.js)   │
│                  │                   │                      │
│  Port: 80        │                   │  Port: 3000          │
│  Path: /math/*   │                   │  Path: /eng-typing/* │
│                  │                   │                      │
│  数学小天才       │                   │  英语打字小助手       │
└──────────────────┘                   └──────────────────────┘
         │                                       │
         │                                       │
    Static Files                          Server-Side Rendered
                                           (React + Next.js)
```

## 容器详情

### Gateway（网关容器）

```yaml
Container: gateway
Image: nginx:alpine
Port: 80:80, 443:443
Volumes:
  - /opt/gateway/nginx.conf:/etc/nginx/conf.d/default.conf
  - /opt/gateway/index.html:/usr/share/nginx/html/index.html
Network: apps-network
Purpose: 反向代理 + 应用启动器
```

**职责**：
- 路由请求到不同应用
- SSL 终止（如果启用）
- 静态首页服务
- WebSocket 代理支持

### eng-typing-app（英语打字应用）

```yaml
Container: eng-typing-app
Image: eng-typing:latest
Build: frontend/Dockerfile
Port: 3000 (exposed to apps-network only)
Environment:
  - NODE_ENV=production
  - NEXT_PUBLIC_SUPABASE_URL=${SUPABASE_URL}
  - NEXT_PUBLIC_SUPABASE_ANON_KEY=${SUPABASE_KEY}
  - OPENAI_API_KEY=${OPENAI_KEY}
  - NEXT_PUBLIC_LICENSE_ENABLED=true
Network: apps-network
Restart: unless-stopped
```

**职责**：
- Next.js SSR 服务
- API routes 处理
- 静态资源服务
- OpenAI 集成（头像生成）
- Supabase 数据访问

## 数据流

### 用户访问流程

```
1. 用户访问 http://43.129.207.178/
   ↓
2. Gateway Nginx 接收请求
   ↓
3. 匹配路由规则 /eng-typing/*
   ↓
4. 代理到 eng-typing-app:3000
   ↓
5. Next.js 服务端渲染
   ↓
6. 返回 HTML + JSON 数据
   ↓
7. Nginx 转发回用户
```

### API 请求流程

```
1. 前端调用 /eng-typing/api/xxx
   ↓
2. Nginx 代理到 eng-typing-app:3000/api/xxx
   ↓
3. Next.js API route 处理
   ↓
4. 调用 Supabase/OpenAI API
   ↓
5. 返回 JSON 响应
```

## 网络拓扑

```
┌────────────────────────────────────────────────────┐
│               Docker Network: apps-network         │
│                                                      │
│  ┌──────────────┐      ┌──────────────┐           │
│  │   Gateway    │◄────►│eng-typing-app│           │
│  │   :80, :443  │      │    :3000     │           │
│  └──────────────┘      └──────────────┘           │
│         │                       │                  │
│         └─────────────┬─────────┘                  │
│                       │                            │
│  ┌──────────────┐     │     ┌──────────────┐     │
│  │   math-app   │◄────┴────►│  (more apps)  │     │
│  │     :80      │             │              │     │
│  └──────────────┘             └──────────────┘     │
└────────────────────────────────────────────────────┘
                       │
                       │ Host Network
                       │
         ┌─────────────▼─────────────┐
         │   Internet (Public)        │
         │   43.129.207.178           │
         └───────────────────────────┘
```

## 目录结构

### 服务器文件系统

```
/opt/
├── gateway/                    # 网关应用
│   ├── nginx.conf             # Nginx 配置
│   ├── index.html             # 应用启动器首页
│   └── docker-compose.yml     # 网关编排
│
├── eng-typing/                # 英语打字应用
│   ├── .env                   # 环境变量（敏感）
│   ├── docker-compose.yml     # 应用编排
│   └── (docker data)          # Docker 数据
│
└── math/                      # 数学应用（已有）
    └── ...
```

### Docker 镜像结构

```
eng-typing:latest
├── node:20-alpine (base)
├── Production Files:
│   ├── server.js              # Next.js 服务器入口
│   ├── package.json           # 依赖清单
│   ├── node_modules/          # 生产依赖
│   ├── .next/
│   │   ├── static/            # 静态资源
│   │   └── server/            # 服务端代码
│   └── public/                # 公共资源
└── User: nextjs (uid 1001)
```

## 部署流程

### 本地构建

```
frontend/
├── Dockerfile                 # 多阶段构建定义
├── docker-compose.prod.yml    # 编排配置
├── deploy.sh                  # 部署脚本
└── (源代码)
    ↓
npm run build
    ↓
.next/standalone/              # 独立构建输出
    ├── server.js
    ├── .next/static/
    └── node_modules/
    ↓
docker build
    ↓
eng-typing:latest              # Docker 镜像
    ↓
docker save | gzip
    ↓
eng-typing.tar.gz              # 压缩镜像
```

### 部署传输

```
Local Machine                  Server (edu-app)
     │                              │
     │  SSH + SCP                   │
     ├────────────────────────────> │
     │                              │
     │  eng-typing.tar.gz           │
     │  docker-compose.yml          │
     │                              │
     │                              │ docker load
     │                              │ docker compose up -d
     │                              │
     │                              ├─ Container Running
```

## 环境变量

### 生产环境（服务器）

```env
# /opt/eng-typing/.env (权限: 600)

NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
OPENAI_API_KEY=sk-xxx...
NEXT_PUBLIC_LICENSE_ENABLED=true
```

### 容器内部

```
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
```

## 安全架构

```
┌─────────────────────────────────────────────────┐
│                 Security Layers                 │
├─────────────────────────────────────────────────┤
│  1. Gateway: Nginx (反向代理, 隐藏后端)          │
│  2. Network: Docker 内部网络 (隔离)             │
│  3. Container: 非 root 用户运行                 │
│  4. Secrets: 环境变量 (文件权限 600)             │
│  5. Headers: 禁用 X-Powered-By                  │
└─────────────────────────────────────────────────┘
```

## 监控与维护

### 健康检查

```bash
# 容器状态
docker ps | grep eng-typing

# 日志监控
docker logs eng-typing-app -f

# 资源使用
docker stats eng-typing-app
```

### 备份策略

```
Critical Data:
- /opt/eng-typing/.env (环境变量)
- /opt/gateway/nginx.conf (网关配置)
- /opt/gateway/index.html (首页配置)

Backup: Git (配置) + Manual (密钥)
```

---

**架构版本**: v1.0
**最后更新**: 2026-02-21
**状态**: ✅ 配置完成，待部署
