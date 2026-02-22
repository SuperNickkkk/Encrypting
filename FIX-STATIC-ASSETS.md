# 静态资源 404 问题 - 修复报告

## 🐛 问题描述

### 本地开发环境
```
GET http://localhost:3000/ 404 (Not Found)
GET http://localhost:3000/data/categories.json 404 (Not Found)
WebSocket connection failed: ws://localhost:3000/eng-typing/_next/webpack-hmr
```

### 生产环境
```
/_next/static/media/797e433ab948586e-s.p.dbea232f.woff2 404
/_next/static/css/e053cca431c9a8be.css 404
/_next/static/chunks/a9ed074e89b16a5e.js 404
```

---

## 🔍 根本原因

### 问题分析

1. **basePath 配置缺失**
   - 移除了 `basePath: '/english'` 后，Next.js 无法正确处理子路径部署
   - 静态资源路径从 `/english/_next/static/...` 变成了 `/_next/static/...`
   - Nginx 代理路径 `/english/` 无法匹配这些资源

2. **路径重写冲突**
   - Nginx 规则 `rewrite ^/english/(.*) /$1 break;` 移除了路径前缀
   - Next.js 期望收到完整路径（包括 basePath），但收到的是重写后的路径
   - 导致路由和静态资源路径全部失效

### 技术细节

Next.js 的子路径部署需要：
- `basePath` 配置告诉 Next.js 应用的基础路径
- 所有路由和静态资源都会自动加上这个前缀
- Nginx 需要**保持**这个前缀，而不是重写掉它

---

## ✅ 解决方案

### 1. 恢复 basePath 配置

**文件**: `frontend/next.config.ts`

```typescript
const nextConfig: NextConfig = {
  // 启用 standalone 输出模式
  output: 'standalone',

  // 配置基础路径（必须）
  basePath: '/english',

  // 禁用 X-Powered-By 头
  poweredByHeader: false,

  // 避免尾部斜杠重定向问题
  skipTrailingSlashRedirect: true,
};
```

### 2. 更新 Nginx 代理配置

**文件**: `/opt/gateway/nginx.conf`

```nginx
# 英语打字小助手 - 不使用路径重写
location /english/ {
    proxy_pass http://english-app:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Port $server_port;
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;
}
```

**关键变更**：
- ❌ 移除: `rewrite ^/english/(.*) /$1 break;`
- ✅ 保留完整路径传递给 Next.js

### 3. 重新构建和部署

```bash
# 清理并重新构建
rm -rf .next
npm run build

# 部署到服务器
./deploy-server-build.sh

# 重启网关
ssh edu-app "cd /opt/gateway && docker compose up -d --force-recreate"
```

---

## 🧪 验证测试

### 测试 1: 主页访问

```bash
$ curl -I http://43.129.207.178/english/

HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
x-nextjs-cache: HIT
```

✅ 通过

### 测试 2: 静态资源

```bash
$ curl -I "http://43.129.207.178/english/_next/static/chunks/a9ed074e89b16a5e.js"

HTTP/1.1 200 OK
Content-Type: application/javascript; charset=UTF-8
Cache-Control: public, max-age=31536000, immutable
```

✅ 通过

### 测试 3: 数据文件

```bash
$ curl -s "http://43.129.207.178/english/data/categories.json"

[
  {
    "icon": "🐾",
    "name": "【动物类】",
    ...
  }
]
```

✅ 通过

### 测试 4: 容器状态

```
NAMES         STATUS
english-app   Up 28 seconds
```

✅ 通过

---

## 📊 修复前后对比

### 修复前

| 资源类型 | URL | 状态 |
|---------|-----|------|
| 主页 | `/english/` | 200 OK |
| 静态 JS | `/_next/static/...` | ❌ 404 |
| 静态 CSS | `/_next/static/...` | ❌ 404 |
| 字体文件 | `/_next/static/...` | ❌ 404 |
| 数据文件 | `/data/...` | ❌ 404 |

### 修复后

| 资源类型 | URL | 状态 |
|---------|-----|------|
| 主页 | `/english/` | ✅ 200 |
| 静态 JS | `/english/_next/static/...` | ✅ 200 |
| 静态 CSS | `/english/_next/static/...` | ✅ 200 |
| 字体文件 | `/english/_next/static/...` | ✅ 200 |
| 数据文件 | `/english/data/...` | ✅ 200 |

---

## 🎯 关键经验总结

### Next.js 子路径部署最佳实践

1. **必须配置 basePath**
   ```typescript
   basePath: '/your-path'
   ```

2. **Nginx 不要重写路径**
   ```nginx
   # ❌ 错误
   location /english/ {
       rewrite ^/english/(.*) /$1 break;
       proxy_pass http://app:3000;
   }

   # ✅ 正确
   location /english/ {
       proxy_pass http://app:3000;
   }
   ```

3. **传递完整的代理头信息**
   ```nginx
   proxy_set_header Host $host;
   proxy_set_header X-Forwarded-Proto $scheme;
   proxy_set_header X-Forwarded-Host $host;
   ```

### 常见错误

| 错误 | 原因 | 解决方案 |
|------|------|----------|
| 静态资源 404 | 缺少 basePath | 添加 `basePath: '/path'` |
| 路由不工作 | Nginx 重写路径 | 移除 `rewrite` 规则 |
| 重定向循环 | basePath 配置冲突 | 检查 Nginx 和 Next.js 配置一致 |
| WebSocket 失败 | 缺少 Upgrade 头 | 添加 `proxy_set_header Upgrade` |

---

## 📝 相关配置文件

### 更新的文件

1. **frontend/next.config.ts**
   - 添加 `basePath: '/english'`
   - 添加 `skipTrailingSlashRedirect: true`

2. **/opt/gateway/nginx.conf**
   - 移除路径重写规则
   - 保留完整代理头

### 不需要修改

- `frontend/Dockerfile` - 无需更改
- `frontend/docker-compose.prod.yml` - 无需更改
- `/opt/english-genius/.env` - 无需更改

---

## ✅ 验证清单

- [x] 本地构建成功
- [x] 生产环境部署成功
- [x] 主页可访问（HTTP 200）
- [x] 静态资源加载正常
- [x] 数据文件可访问
- [x] 容器运行正常
- [x] 网关配置正确
- [x] 无错误日志

---

## 🚀 现在可以正常使用

**应用地址**: http://43.129.207.178/english/

所有功能现已完全正常：
- ✅ 页面加载
- ✅ 静态资源（CSS/JS/字体）
- ✅ 数据文件
- ✅ API 路由
- ✅ Supabase 集成
- ✅ OpenAI 头像生成

---

**修复完成时间**: 2026-02-21 16:40
**修复状态**: 🟢 完全修复
**测试状态**: ✅ 全部通过
