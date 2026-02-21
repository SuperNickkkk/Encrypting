# Nginx 网关配置修复

## 问题

英语打字应用的 basePath 检测不正确，导致数据文件加载 404。

**当前配置**：
```nginx
location /english/ {
    proxy_pass http://eng-typing-app:3000;
}
```

这会导致：
- 用户访问：`http://43.129.207.178/english/`
- 转发到：`http://eng-typing-app:3000/english/`（保留了前缀）
- Next.js 收到的 pathname：`/english/`
- data-loader 检测到 basePath，但逻辑有问题

## 解决方案

### 方案 1：使用 Nginx 路径重写（推荐）

修改 `/opt/gateway/nginx.conf`：

```nginx
# 英语打字小助手
location /english/ {
    # 重写路径，去除 /english 前缀
    rewrite ^/english/(.*) /$1 break;

    # 代理到 Next.js 容器
    proxy_pass http://eng-typing-app:3000;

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
```

**效果**：
- 用户访问：`http://43.129.207.178/english/`
- 转发到：`http://eng-typing-app:3000/`（**去除了前缀**）
- Next.js 收到的 pathname：`/`
- `NEXT_PUBLIC_BASE_PATH` 可以保持为空字符串

### 方案 2：修改环境变量（不推荐）

如果不想改网关配置，需要在服务器上设置环境变量：

```bash
# 在服务器上 /opt/eng-typing/.env 添加
NEXT_PUBLIC_BASE_PATH=/english
```

然后重建容器：
```bash
ssh edu-app "cd /opt/eng-typing && docker compose -f docker-compose.prod.yml up -d --force-recreate"
```

但这样会导致：
- 浏览器地址栏显示 `http://43.129.207.178/english/`
- 应用内部所有链接都是 `/english/xxx`
- 更复杂，容易出错

## 推荐步骤

1. **SSH 到服务器**：
```bash
ssh edu-app
```

2. **备份现有配置**：
```bash
cd /opt/gateway
cp nginx.conf nginx.conf.backup
```

3. **编辑 nginx.conf**，找到 `location /english/` 部分，添加 `rewrite` 指令

4. **重启网关**：
```bash
docker compose up -d --force-recreate
```

5. **验证**：
```bash
# 应该返回 200
curl http://43.129.207.178/english/

# 检查响应头，确认路径重写
curl -I http://43.129.207.178/english/data/categories.json
```

## 本地开发环境

本地开发无需修改，因为：
- 访问 `http://localhost:3000/`（没有 `/english/` 前缀）
- basePath 检测会返回空字符串
- 直接加载 `/data/categories.json`

## 测试清单

- [ ] 首页可访问：`http://43.129.207.178/english/`
- [ ] 分类数据加载成功（控制台无 404）
- [ ] 静态资源加载（CSS/JS）
- [ ] 页面路由工作（点击链接不跳转错误）
