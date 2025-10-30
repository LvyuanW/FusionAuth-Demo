# 🚀 本地部署完整指南

快速开始本地运行整个项目（预计时间：20-30 分钟）

## 📋 前置要求

### 系统要求
- **OS**: macOS / Linux / Windows (WSL2)
- **RAM**: 至少 4GB （推荐 8GB+）
- **Disk**: 至少 10GB 可用空间

### 必需工具

```bash
# 检查已安装的工具
docker --version          # Docker 20.10+
docker-compose --version  # Docker Compose 2.0+
python --version          # Python 3.11+
node --version           # Node.js 18+
bun --version            # Bun (可选)
```

**安装指南:**

- **Docker & Docker Compose**: https://docs.docker.com/desktop/
- **Python**: https://www.python.org/downloads/
- **Node.js**: https://nodejs.org/
- **Bun** (可选): https://bun.sh/

---

## 第一步：启动 Docker 容器 (5分钟)

### 1.1 打开项目目录

```bash
cd ~/dev/fusionauth-demo  # 根据实际路径调整
```

### 1.2 启动所有服务

```bash
# 启动 FusionAuth, PostgreSQL 等
docker-compose up -d

# 检查服务状态
docker-compose ps
```

**预期输出:**
```
NAME                COMMAND                  SERVICE             STATUS
app-db              "docker-entrypoint.s…"   app-db              Up (healthy)
fusionauth          "/docker-entrypoint.…"   fusionauth          Up (healthy)
fusionauth-db       "docker-entrypoint.s…"   fusionauth-db       Up (healthy)
```

### 1.3 等待 FusionAuth 启动

```bash
# 等待 FusionAuth 完全启动（通常需要 30-60 秒）
sleep 45

# 检查 FusionAuth 是否运行
curl http://localhost:9011 2>/dev/null | head -c 50
# 应该返回 HTML 内容
```

**遇到问题?** 查看日志：
```bash
docker-compose logs fusionauth
```

---

## 第二步：配置 FusionAuth (5-10分钟)

### 2.1 初始化管理员账户

1. 打开浏览器访问 **http://localhost:9011**
2. 第一次访问会要求设置管理员账户
3. 设置管理员密码，例如：`Admin123456!`

### 2.2 创建 Application

1. 在左侧菜单选择 **Applications**
2. 点击 **+** 按钮创建新应用
3. 填写信息：
   - **Name**: `Demo App`
   - 点击保存
4. 在应用列表中找到 "Demo App"，点击进入编辑
5. 选择 **OAuth** 标签，填写：
   - **Authorized redirect URLs**: `http://localhost:3000`
   - **Logout URL**: `http://localhost:3000` (可选)
   - **Enabled grants**: 勾选 `Authorization Code` 和 `Refresh Token`
6. 选择 **JWT** 标签：
   - **Enabled**: 勾选 ✓
   - 点击保存
7. **记录下这些值** (稍后需要):
   - **Application ID** （点击应用名称旁的 ID 图标）
   - **Client ID** （在 OAuth 标签中）
   - **Client Secret** （在 OAuth 标签中，可能需要点击眼睛图标查看）

### 2.3 获取 Tenant ID

1. 在左侧菜单选择 **Tenants**
2. 点击 **Default** 租户
3. **记录 Tenant ID**（页面上显示）

### 2.4 创建测试用户 (可选但推荐)

1. 在左侧菜单选择 **Users**
2. 点击 **+** 按钮创建新用户
3. 填写信息：
   - **Email**: `test@example.com`
   - **Password**: `Test123456!`
4. 在 **Registration** 标签中：
   - 点击 **Add Registration**
   - 选择 **Demo App**
5. 保存

**现在您有:**
- ✅ FusionAuth 运行中
- ✅ Application 已配置
- ✅ 测试用户已创建

---

## 第三步：启动后端 (3-5分钟)

### 3.1 创建环境配置

```bash
cd backend

# 复制示例配置
cp .env.example .env
```

### 3.2 编辑 `.env` 文件

打开 `backend/.env`，填入从 FusionAuth 获取的值：

```bash
# FusionAuth 配置
FUSIONAUTH_URL=http://localhost:9011
FUSIONAUTH_APPLICATION_ID=<粘贴 Application ID>
FUSIONAUTH_CLIENT_ID=<粘贴 Client ID>
FUSIONAUTH_CLIENT_SECRET=<粘贴 Client Secret>
FUSIONAUTH_REDIRECT_URI=http://localhost:3000

# 数据库（保持默认）
DATABASE_URL=postgresql+asyncpg://appuser:apppassword@localhost:5434/fusionauth_demo

# 其他配置（保持默认）
ENABLE_MULTI_TENANT=True
FUSIONAUTH_DEFAULT_TENANT_ID=<粘贴 Tenant ID>
```

### 3.3 创建虚拟环境

```bash
# 创建虚拟环境
python3 -m venv venv

# 激活虚拟环境
source venv/bin/activate  # macOS/Linux
# 或
venv\Scripts\activate     # Windows
```

### 3.4 安装依赖

```bash
# 安装 Python 依赖
pip install -r requirements.txt
```

### 3.5 启动后端

```bash
# 运行 FastAPI 服务器
uvicorn app.main:app --reload --port 8000
```

**预期输出:**
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

✅ **后端启动成功!**
- API 文档: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

---

## 第四步：启动前端 (2-3分钟)

### 4.1 打开新的终端窗口

```bash
# 保持后端运行，打开新的终端
cd ~/dev/fusionauth-demo/frontend
```

### 4.2 创建环境配置

```bash
# 复制示例配置
cp .env.example .env
```

### 4.3 编辑 `.env` 文件

打开 `frontend/.env`，填入：

```bash
# FusionAuth 配置
VITE_FUSIONAUTH_URL=http://localhost:9011
VITE_FUSIONAUTH_CLIENT_ID=<粘贴 Client ID （与后端相同）>
VITE_FUSIONAUTH_REDIRECT_URI=http://localhost:3000

# API 配置
VITE_API_URL=http://localhost:8000
```

### 4.4 安装依赖并启动

```bash
# 使用 Bun (推荐更快)
bun install
bun dev

# 或使用 npm
npm install
npm run dev
```

**预期输出:**
```
 ➜  Local:   http://localhost:3000/
 ➜  Network: use --host to expose
```

✅ **前端启动成功!**
- 前端: http://localhost:3000

---

## 第五步：测试完整流程 (3分钟)

### 5.1 测试登录

1. 打开 http://localhost:3000 在浏览器中
2. 点击 **"Login with FusionAuth"** 按钮
3. 选择登录方式：
   - **选项 A**: 使用已创建的测试用户
     - 邮箱: `test@example.com`
     - 密码: `Test123456!`
   - **选项 B**: 创建新用户（点击"Sign up"）
4. 授权应用（如果询问）
5. 应该被重定向回前端，显示用户信息

### 5.2 验证功能

✅ **检查项：**

- [ ] 用户信息显示正确
- [ ] 点击 **"Test API Request"** 能成功调用后端
- [ ] 点击 **"Logout"** 能正确退出
- [ ] 再次访问 http://localhost:3000 需要重新登录

---

## 📊 完整 URL 参考

启动后，所有服务的访问地址：

| 服务 | URL | 用途 |
|------|-----|------|
| **前端** | http://localhost:3000 | 用户应用 |
| **后端** | http://localhost:8000 | API 服务器 |
| **API 文档** | http://localhost:8000/docs | Swagger UI |
| **FusionAuth** | http://localhost:9011 | 身份认证管理 |
| **应用数据库** | localhost:5434 | PostgreSQL (应用) |
| **FusionAuth 数据库** | localhost:5433 | PostgreSQL (FusionAuth) |

---

## 🛠️ 常见问题 & 解决方案

### ❌ FusionAuth 无法访问

```bash
# 查看 FusionAuth 日志
docker-compose logs fusionauth

# 重启服务
docker-compose restart fusionauth

# 等待完全启动
sleep 60
curl http://localhost:9011
```

### ❌ 后端数据库连接失败

```bash
# 检查数据库是否运行
docker-compose ps app-db

# 查看数据库日志
docker-compose logs app-db

# 验证连接
psql -h localhost -p 5434 -U appuser -d fusionauth_demo
# 密码: apppassword
```

### ❌ 前端无法连接后端

```bash
# 检查后端是否运行
curl http://localhost:8000/health

# 检查 .env 中的 VITE_API_URL 是否正确
cat frontend/.env | grep VITE_API_URL
```

### ❌ OAuth 回调失败

1. 检查 FusionAuth Application 配置：
   - **Authorized redirect URLs** 必须包含 `http://localhost:3000`
   - 点击保存

2. 检查前端 `.env`：
   - `VITE_FUSIONAUTH_REDIRECT_URI` 必须是 `http://localhost:3000`

3. 检查后端 `.env`：
   - `FUSIONAUTH_REDIRECT_URI` 必须是 `http://localhost:3000`

### ❌ Token 验证失败

```bash
# 确保前后端使用相同的 CLIENT_ID
backend/.env:  FUSIONAUTH_CLIENT_ID=xxxxx
frontend/.env: VITE_FUSIONAUTH_CLIENT_ID=xxxxx
# 两个值必须完全相同
```

### ❌ 端口已被占用

```bash
# 查找占用端口的进程
lsof -i :3000   # 前端
lsof -i :8000   # 后端
lsof -i :9011   # FusionAuth

# 杀死进程
kill -9 <PID>

# 或使用不同的端口启动
uvicorn app.main:app --port 8001  # 后端用 8001
npm run dev -- --port 3001         # 前端用 3001
```

---

## 🔄 开发工作流程

### 修改代码后的步骤

**后端 (Python/FastAPI)**:
- 代码修改后，Uvicorn 会自动重新加载（因为使用了 `--reload`）
- 在浏览器中刷新或重新发送请求即可看到变化

**前端 (React/TypeScript)**:
- 代码修改后，Vite 会自动重新加载
- 浏览器会自动刷新

**FusionAuth 配置变化**:
- 需要重新启动后端（Ctrl+C，然后 `uvicorn app.main:app --reload --port 8000`）
- 有时需要清除浏览器 localStorage（F12 → Application → Local Storage → 删除）

---

## 🧹 清理和重置

### 停止所有服务

```bash
# 停止但保留容器
docker-compose stop

# 停止并移除容器
docker-compose down

# 停止并清除所有数据
docker-compose down -v
```

### 重置数据库

```bash
# 停止并清除所有数据
docker-compose down -v

# 重新启动
docker-compose up -d
```

### 重置虚拟环境 (后端)

```bash
cd backend

# 删除虚拟环境
rm -rf venv

# 重新创建
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 清除前端缓存

```bash
cd frontend

# 删除依赖和构建
rm -rf node_modules dist .next

# 重新安装
npm install
# 或
bun install
```

---

## 📈 性能优化

### 后端

```bash
# 不使用 --reload 以获得更好性能（生产模式）
uvicorn app.main:app --port 8000 --workers 4
```

### 前端

```bash
# 构建生产版本
npm run build
npm run preview  # 预览生产构建
```

### Docker

```bash
# 构建所有容器（首次运行）
docker-compose build

# 使用 BuildKit 加快构建
DOCKER_BUILDKIT=1 docker-compose build
```

---

## 📝 快速参考

### 启动所有服务（一行命令）

```bash
# 如果已经 git clone 过项目
cd ~/dev/fusionauth-demo && \
docker-compose up -d && \
sleep 45 && \
(cd backend && source venv/bin/activate && uvicorn app.main:app --reload --port 8000) & \
(cd frontend && npm run dev)
```

### 创建便捷别名 (可选)

在 `~/.zshrc` 或 `~/.bashrc` 中添加：

```bash
# FusionAuth Demo 项目别名
alias fa-demo='cd ~/dev/fusionauth-demo'
alias fa-logs='docker-compose logs -f'
alias fa-ps='docker-compose ps'
alias fa-restart='docker-compose restart'
```

然后运行 `source ~/.zshrc`

---

## ✅ 部署检查清单

完成以下检查确保一切运行正常：

- [ ] FusionAuth 运行中 (访问 http://localhost:9011)
- [ ] Application 已创建 (记录 Client ID/Secret)
- [ ] 测试用户已创建 (test@example.com)
- [ ] 后端运行中 (访问 http://localhost:8000/docs)
- [ ] 前端运行中 (访问 http://localhost:3000)
- [ ] 能够登录 (使用测试用户)
- [ ] 能够查看用户信息
- [ ] 能够调用 API
- [ ] 能够登出

---

## 🆘 需要帮助?

检查以下资源：

1. **FusionAuth 文档**: https://fusionauth.io/docs/
2. **FastAPI 文档**: https://fastapi.tiangolo.com/
3. **React 文档**: https://react.dev/
4. **Docker 文档**: https://docs.docker.com/

或查看项目中的其他文档文件。
