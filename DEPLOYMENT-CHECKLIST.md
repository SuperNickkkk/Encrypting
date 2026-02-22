# 英语打字小助手 - 部署前检查清单

## 📋 部署前检查

### 环境准备

- [ ] **本地环境**
  - [ ] Node.js 版本 >= 20
  - [ ] Docker 已安装并运行
  - [ ] SSH 密钥已配置（可访问 edu-app）
  - [ ] 网络连接正常

- [ ] **外部服务**
  - [ ] Supabase 项目已创建
  - [ ] Supabase URL 和 Anon Key 已获取
  - [ ] OpenAI API 密钥已获取
  - [ ] Supabase 数据库表已创建（如需要）

- [ ] **代码检查**
  - [ ] 所有代码更改已提交到 Git
  - [ ] `frontend/` 目录结构完整
  - [ ] `package.json` 依赖完整
  - [ ] 环境变量示例文件已更新

### 本地测试

- [ ] **依赖安装**
  ```bash
  cd frontend
  npm install
  ```
  - [ ] 无依赖安装错误
  - [ ] `node_modules` 目录完整

- [ ] **构建测试**
  ```bash
  npm run build
  ```
  - [ ] 构建成功，无错误
  - [ ] `.next/standalone` 目录已生成
  - [ ] `.next/standalone/server.js` 文件存在
  - [ ] `.next/static` 目录存在

- [ ] **运行测试**
  ```bash
  npm run start
  ```
  - [ ] 服务器启动成功
  - [ ] 访问 http://localhost:3000 正常
  - [ ] 静态资源加载正常
  - [ ] 页面路由工作正常

- [ ] **功能测试**
  - [ ] 首页显示正常
  - [ ] Supabase 连接成功
  - [ ] 用户认证功能可用
  - [ ] API routes 响应正常

### 服务器准备

- [ ] **目录结构**
  ```bash
  ssh edu-app "ls -la /opt/eng-typing"
  ```
  - [ ] `/opt/eng-typing` 目录已创建
  - [ ] 目录权限正确（当前用户可读写）

- [ ] **环境变量**
  ```bash
  ssh edu-app "cat /opt/eng-typing/.env"
  ```
  - [ ] `.env` 文件已创建
  - [ ] Supabase 配置正确
  - [ ] OpenAI API 密钥正确
  - [ ] 文件权限为 600

- [ ] **Docker 网络**
  ```bash
  ssh edu-app "docker network ls | grep apps-network"
  ```
  - [ ] `apps-network` 网络已创建

- [ ] **网关配置**
  - [ ] Nginx 配置已更新（`/opt/gateway/nginx.conf`）
  - [ ] 网关首页已更新（`/opt/gateway/index.html`）
  - [ ] 网关配置语法正确

## 🚀 部署执行检查

### 镜像构建

- [ ] **Docker 镜像**
  ```bash
  cd frontend
  docker build -t eng-typing:latest .
  ```
  - [ ] 镜像构建成功
  - [ ] 镜像大小合理（< 1GB）
  - [ ] 无构建警告或错误

### 镜像传输

- [ ] **镜像保存**
  ```bash
  docker save eng-typing:latest | gzip > eng-typing.tar.gz
  ```
  - [ ] tar.gz 文件已生成
  - [ ] 文件大小合理（< 300MB）

- [ ] **上传到服务器**
  ```bash
  scp eng-typing.tar.gz edu-app:/opt/eng-typing/
  ```
  - [ ] 文件上传成功
  - [ ] 文件完整（无损坏）

### 容器启动

- [ ] **加载镜像**
  ```bash
  ssh edu-app "cd /opt/eng-typing && docker load < eng-typing.tar.gz"
  ```
  - [ ] 镜像加载成功

- [ ] **启动容器**
  ```bash
  ssh edu-app "cd /opt/eng-typing && docker compose up -d"
  ```
  - [ ] 容器启动成功
  - [ ] 容器状态为 "Up"

- [ ] **重启网关**
  ```bash
  ssh edu-app "cd /opt/gateway && docker compose up -d --force-recreate"
  ```
  - [ ] 网关重启成功
  - [ ] 网关状态正常

## ✅ 部署后验证

### 容器状态

- [ ] **运行状态**
  ```bash
  ssh edu-app "docker ps | grep eng-typing"
  ```
  - [ ] 容器正在运行
  - [ ] 端口映射正确
  - [ ] 重启策略为 `unless-stopped`

- [ ] **容器日志**
  ```bash
  ssh edu-app "docker logs eng-typing-app"
  ```
  - [ ] 无错误日志
  - [ ] Next.js 启动成功
  - [ ] 监听端口 3000

### 网络连接

- [ ] **容器内部**
  ```bash
  ssh edu-app "docker exec eng-typing-app wget -O- http://localhost:3000"
  ```
  - [ ] 容器内部可访问
  - [ ] 返回 HTML 内容

- [ ] **外部访问**
  ```bash
  curl -I http://43.129.207.178/eng-typing/
  ```
  - [ ] HTTP 状态码 200
  - [ ] Content-Type 正确

- [ ] **网关路由**
  ```bash
  curl http://43.129.207.178/eng-typing/api/health
  ```
  - [ ] API 可访问
  - [ ] 返回正确的响应

### 功能验证

- [ ] **首页访问**
  - [ ] 浏览器访问 http://43.129.207.178/eng-typing/
  - [ ] 页面显示正常
  - [ ] 样式加载正确
  - [ ] JavaScript 执行正常

- [ ] **静态资源**
  - [ ] CSS 文件加载成功
  - [ ] JS 文件加载成功
  - [ ] 图片资源加载成功
  - [ ] 无 404 错误

- [ ] **核心功能**
  - [ ] Supabase 连接正常
  - [ ] 用户登录/注册可用
  - [ ] API routes 响应正常
  - [ ] 页面路由切换正常

- [ ] **特殊功能**
  - [ ] 头像生成功能可用（如启用）
  - [ ] 激活系统正常（如启用）
  - [ ] 数据同步功能可用

### 性能检查

- [ ] **加载性能**
  - [ ] 首屏加载时间 < 3s
  - [ ] 页面切换流畅
  - [ ] 无明显卡顿

- [ ] **资源使用**
  ```bash
  ssh edu-app "docker stats eng-typing-app --no-stream"
  ```
  - [ ] CPU 使用 < 50%
  - [ ] 内存使用 < 500MB
  - [ ] 网络流量正常

## 🔍 故障排查准备

### 日志收集

- [ ] **容器日志**
  ```bash
  ssh edu-app "docker logs eng-typing-app --tail 100 > eng-typing.log"
  ```
  - [ ] 日志已保存

- [ ] **网关日志**
  ```bash
  ssh edu-app "docker logs gateway --tail 100 > gateway.log"
  ```
  - [ ] 日志已保存

### 配置备份

- [ ] **Nginx 配置**
  ```bash
  ssh edu-app "cat /opt/gateway/nginx.conf > nginx.conf.backup"
  ```
  - [ ] 配置已备份

### 健康检查脚本

创建并运行健康检查脚本：

```bash
#!/bin/bash
echo "=== 英语打字小助手健康检查 ==="

# 1. 容器状态
echo "1. 容器状态："
ssh edu-app "docker ps | grep eng-typing"

# 2. 容器日志（最近 10 行）
echo -e "\n2. 容器日志："
ssh edu-app "docker logs eng-typing-app --tail 10"

# 3. HTTP 响应
echo -e "\n3. HTTP 响应："
curl -I http://43.129.207.178/eng-typing/

# 4. 资源使用
echo -e "\n4. 资源使用："
ssh edu-app "docker stats eng-typing-app --no-stream"

echo -e "\n=== 检查完成 ==="
```

## 📝 部署记录

### 部署信息

- **部署时间**: ___________
- **部署人员**: ___________
- **版本号**: ___________
- **Git Commit**: ___________

### 部署结果

- [ ] 部署成功
- [ ] 部署失败（原因: ___________）

### 遗留问题

1. ___________
2. ___________
3. ___________

### 后续行动

- [ ] ___________
- [ ] ___________
- [ ] ___________

## 🔄 回滚计划

如部署失败，执行以下步骤：

1. **停止容器**
   ```bash
   ssh edu-app "docker stop eng-typing-app && docker rm eng-typing-app"
   ```

2. **恢复网关配置**
   ```bash
   ssh edu-app "cd /opt/gateway && git checkout nginx.conf index.html"
   ssh edu-app "cd /opt/gateway && docker compose up -d --force-recreate"
   ```

3. **验证恢复**
   ```bash
   curl http://43.129.207.178/
   ```

---

## ✅ 完成标准

部署被视为成功当且仅当：

- ✅ 所有容器运行正常
- ✅ 无错误日志
- ✅ 外部可访问
- ✅ 核心功能验证通过
- ✅ 性能指标符合预期

---

**准备就绪？开始部署：`cd frontend && ./deploy.sh`**
