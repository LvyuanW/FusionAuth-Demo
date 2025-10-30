# .env 配置完整指南

本指南详细说明如何配置前后端的 `.env` 文件，确保系统正确运行。

---

## 📋 快速概览

| 文件位置 | 用途 | 修改频率 |
|---------|------|---------|
| `backend/.env` | 后端配置 | 每次部署 |
| `frontend/.env` | 前端配置 | 每次构建 |
| `.env.example` | 配置模板 | 参考用 |

---

## 🔧 后端配置详解

### 文件位置: `backend/.env`

#### 1️⃣ 应用基础配置

```env
APP_NAME=FusionAuth Demo API
APP_VERSION=1.0.0
DEBUG=True              # 开发:True, 生产:False
API_PREFIX=/api
```

**说明:**
- `DEBUG=True` 时启用详细日志和自动重载
- **生产环境必须改为 False**
- `API_PREFIX` 是所有 API 端点的前缀

#### 2️⃣ CORS 跨域配置

```env
CORS_ORIGINS=["http://localhost:3000","http://localhost:5173","http://localhost:3000/auth/callback"]
```

**说明:**
- 允许的前端地址列表
- 开发可以多个，生产只添加官方域名
- 必须包含前端地址和回调地址

#### 3️⃣ 数据库配置

```env
DATABASE_URL=postgresql+asyncpg://appuser:apppassword@localhost:5434/fusionauth_demo
```

**格式说明:**
```
postgresql+asyncpg://用户:密码@主机:端口/数据库名
│                   │        │      │      │
└─ 驱动              └─ 用户  └─密码 └─端口 └─ 数据库名
```

**常用值:**
- 本地开发: `5434` (docker-compose)
- 本地直接运行: `5432` (PostgreSQL 默认)
- 生产环境: 使用 RDS/云数据库

#### 4️⃣ FusionAuth 配置

```env
FUSIONAUTH_URL=http://localhost:9011
FUSIONAUTH_API_KEY=8tJgm-r9MLGzBQyEJpc_bHkKgsPWo_t1tHErJ0GZRDK7bfiChoCR_6CJ
FUSIONAUTH_APPLICATION_ID=826e5332-aee9-415f-855a-66285d6de470
FUSIONAUTH_CLIENT_ID=826e5332-aee9-415f-855a-66285d6de470
FUSIONAUTH_CLIENT_SECRET=HxI6VMqfoNP_UH9yo9QHDxXxz7njCWpk87mYfYX_TpE
FUSIONAUTH_REDIRECT_URI=http://localhost:3000/auth/callback
```

**获取方式:**
1. 登录 FusionAuth 管理后台 (http://localhost:9011)
2. **API Key**: Settings → API Keys
3. **IDs**: Tenants → [Your Tenant] → Applications

**⚠️ 安全警告:**
- `FUSIONAUTH_API_KEY`: 生产用密钥管理服务
- `FUSIONAUTH_CLIENT_SECRET`: 同上，不要提交到版本控制

#### 5️⃣ 多租户配置

```env
FUSIONAUTH_DEFAULT_TENANT_ID=aef82215-6a0e-97dc-1d95-edab6aee7b2c
ENABLE_MULTI_TENANT=True
TENANT_HEADER_NAME=X-Tenant-Id
TENANT_SUBDOMAIN_ENABLED=False
```

**说明:**
- `ENABLE_MULTI_TENANT=True` 启用多租户
- `TENANT_HEADER_NAME` 是客户端传递租户的请求头名
- `TENANT_SUBDOMAIN_ENABLED=False` 表示不从子域名提取租户

#### 6️⃣ 多租户配置管理器（混合方案）

```env
TENANT_CONFIG_SOURCE=database           # 或 "file"
TENANT_DEFAULT_CONFIG=config/tenants.default.yaml
TENANT_CACHE_TTL=3600                  # 秒
```

**配置源说明:**

| 模式 | 适用场景 | 优点 | 缺点 |
|------|---------|------|------|
| `database` | 生产 | 动态租户，无需重启 | 需要数据库 |
| `file` | 开发 | 快速启动，无 DB 依赖 | 无法动态修改 |

**TTL 推荐值:**
- 开发: 300 (5 分钟)
- 生产: 3600 (1 小时)
- 很少变化: 86400 (1 天)

#### 7️⃣ JWT 配置

```env
JWT_ALGORITHM=RS256
```

**说明:**
- RS256: RSA 签名（生产推荐）
- HS256: HMAC 签名（仅测试）
- 必须与 FusionAuth 配置一致

#### 8️⃣ 安全配置

```env
SECRET_KEY=your-secret-key-change-in-production-use-openssl-rand-hex-32
```

**生成方式:**
```bash
openssl rand -hex 32
```

---

## 🎨 前端配置详解

### 文件位置: `frontend/.env`

**重要:** 所有环境变量必须以 `VITE_` 前缀开头！

#### 1️⃣ 后端配置

```env
VITE_API_URL=http://localhost:8000
```

**说明:**
- 前端将通过此 URL 调用后端 API
- 必须是完整的 URL，不含 `/api`

#### 2️⃣ FusionAuth 配置

```env
VITE_FUSIONAUTH_URL=http://localhost:9011
VITE_FUSIONAUTH_CLIENT_ID=826e5332-aee9-415f-855a-66285d6de470
VITE_FUSIONAUTH_REDIRECT_URI=http://localhost:3000/auth/callback
```

**注意:**
- `VITE_FUSIONAUTH_CLIENT_ID` 必须与后端相同
- `VITE_FUSIONAUTH_REDIRECT_URI` 是前端登录回调地址
- 不要在前端配置 CLIENT_SECRET（客户端应用）

#### 3️⃣ 多租户配置

```env
VITE_ENABLE_MULTI_TENANT=true
VITE_DEFAULT_TENANT_ID=aef82215-6a0e-97dc-1d95-edab6aee7b2c
VITE_TENANT_HEADER_NAME=X-Tenant-Id
```

**必须与后端保持一致！**

---

## 🔄 前后端配置同步

### 必须一致的配置

| 项目 | 后端 | 前端 | 说明 |
|------|------|------|------|
| FusionAuth URL | FUSIONAUTH_URL | VITE_FUSIONAUTH_URL | OAuth 服务地址 |
| Client ID | FUSIONAUTH_CLIENT_ID | VITE_FUSIONAUTH_CLIENT_ID | OAuth 应用 ID |
| 回调地址 | FUSIONAUTH_REDIRECT_URI | VITE_FUSIONAUTH_REDIRECT_URI | 登录后重定向 |
| 多租户启用 | ENABLE_MULTI_TENANT | VITE_ENABLE_MULTI_TENANT | 多租户模式 |
| 默认租户 | FUSIONAUTH_DEFAULT_TENANT_ID | VITE_DEFAULT_TENANT_ID | 默认租户 ID |
| 租户头 | TENANT_HEADER_NAME | VITE_TENANT_HEADER_NAME | 请求头名称 |

### 验证清单

```bash
# 后端和前端配置同步检查
Backend: FUSIONAUTH_CLIENT_ID = Frontend: VITE_FUSIONAUTH_CLIENT_ID
  ✓ 826e5332-aee9-415f-855a-66285d6de470 = 826e5332-aee9-415f-855a-66285d6de470

Backend: ENABLE_MULTI_TENANT = Frontend: VITE_ENABLE_MULTI_TENANT
  ✓ True = true

Backend: FUSIONAUTH_DEFAULT_TENANT_ID = Frontend: VITE_DEFAULT_TENANT_ID
  ✓ aef82215-6a0e-97dc-1d95-edab6aee7b2c = aef82215-6a0e-97dc-1d95-edab6aee7b2c
```

---

## 🚀 不同环境的配置

### 本地开发

**backend/.env:**
```env
DEBUG=True
DATABASE_URL=postgresql+asyncpg://appuser:apppassword@localhost:5434/fusionauth_demo
FUSIONAUTH_URL=http://localhost:9011
TENANT_CONFIG_SOURCE=file
TENANT_CACHE_TTL=300
```

**frontend/.env:**
```env
VITE_API_URL=http://localhost:8000
VITE_FUSIONAUTH_URL=http://localhost:9011
```

### 测试环境

**backend/.env:**
```env
DEBUG=False
DATABASE_URL=postgresql+asyncpg://appuser:apppassword@test-db.internal:5432/fusionauth_demo
FUSIONAUTH_URL=https://fusionauth-test.example.com
TENANT_CONFIG_SOURCE=database
TENANT_CACHE_TTL=600
```

**frontend/.env:**
```env
VITE_API_URL=https://api-test.example.com
VITE_FUSIONAUTH_URL=https://fusionauth-test.example.com
```

### 生产环境

**backend/.env:**
```env
DEBUG=False
DATABASE_URL=postgresql+asyncpg://prod_user:${DB_PASSWORD}@prod-db.aws.com:5432/fusionauth_prod
FUSIONAUTH_URL=https://auth.yourdomain.com
FUSIONAUTH_API_KEY=${FUSIONAUTH_API_KEY_FROM_SECRETS}
FUSIONAUTH_CLIENT_SECRET=${CLIENT_SECRET_FROM_SECRETS}
TENANT_CONFIG_SOURCE=database
TENANT_CACHE_TTL=3600
SECRET_KEY=${SECRET_KEY_FROM_SECRETS}
CORS_ORIGINS=["https://yourdomain.com"]
```

**frontend/.env:**
```env
VITE_API_URL=https://api.yourdomain.com
VITE_FUSIONAUTH_URL=https://auth.yourdomain.com
```

---

## 🔐 安全最佳实践

### ❌ 不要做的事

```env
# 不要在版本控制中提交敏感信息
FUSIONAUTH_API_KEY=abc123...       # ❌ 错误
FUSIONAUTH_CLIENT_SECRET=xyz789... # ❌ 错误
SECRET_KEY=hardcoded-secret        # ❌ 错误
```

### ✅ 正确做法

```bash
# 1. 使用 .gitignore 排除 .env
echo ".env" >> .gitignore

# 2. 提交模板文件
# 保留 .env.example 或 .env.template

# 3. 使用密钥管理服务
# AWS Secrets Manager
# Azure Key Vault
# HashiCorp Vault

# 4. 开发时使用本地密钥
# .env 文件仅在本地，不提交
```

### 密钥管理

**Docker 运行时:**
```bash
docker run --env FUSIONAUTH_API_KEY=$(cat /secrets/api_key) ...
```

**Kubernetes:**
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: fusionauth-secrets
data:
  api-key: <base64-encoded-key>
---
apiVersion: v1
kind: Deployment
spec:
  containers:
  - name: app
    env:
    - name: FUSIONAUTH_API_KEY
      valueFrom:
        secretKeyRef:
          name: fusionauth-secrets
          key: api-key
```

---

## 🐛 常见问题

### Q1: 前端无法连接到后端

**检查:**
```env
# 前端
VITE_API_URL=http://localhost:8000  # 正确
VITE_API_URL=http://localhost:8000/api  # ❌ 错误，不含 /api

# 后端 CORS
CORS_ORIGINS=["http://localhost:3000"]  # 检查此配置
```

### Q2: 登录失败，提示 "Invalid Redirect URI"

**检查:**
```env
# 前端
VITE_FUSIONAUTH_REDIRECT_URI=http://localhost:3000/auth/callback

# 后端
FUSIONAUTH_REDIRECT_URI=http://localhost:3000/auth/callback

# FusionAuth 管理后台
# Applications > [App] > OAuth > Authorized redirect URIs
# 应包含上述完整 URL
```

### Q3: 修改 .env 后无效

**前端:**
```bash
# 需要重新构建
npm run dev   # 开发模式会自动刷新
npm run build # 生产模式需要重新构建
```

**后端:**
```bash
# 需要重启服务
# Ctrl+C 终止
python -m uvicorn app.main:app --reload
```

### Q4: 多租户无法工作

**检查:**
```bash
# 验证配置同步
grep "ENABLE_MULTI_TENANT" backend/.env
grep "VITE_ENABLE_MULTI_TENANT" frontend/.env
# 应该都是 True/true

# 检查请求头
curl -H "X-Tenant-Id: acme" http://localhost:8000/api/auth/me
```

---

## 📝 部署检查清单

### 推送到生产前

- [ ] `DEBUG=False` (后端)
- [ ] 敏感信息使用密钥管理服务
- [ ] 数据库连接字符串指向生产 DB
- [ ] CORS_ORIGINS 仅包含官方域名
- [ ] FUSIONAUTH_URL 指向生产服务
- [ ] SSL/HTTPS 已启用
- [ ] 缓存 TTL 已优化
- [ ] 数据库备份已配置
- [ ] 监控和告警已设置
- [ ] 前后端配置已同步验证

---

## 📚 相关文件

- `backend/.env` - 后端配置（详细注释版）
- `backend/.env.example` - 配置模板
- `frontend/.env` - 前端配置
- `frontend/.env.annotated` - 前端配置注释版
- `HYBRID_TENANT_CONFIG_GUIDE.md` - 多租户配置指南
- `LOCAL_SETUP.md` - 本地开发设置

---

## 🆘 需要帮助？

- 检查 `backend/.env` 中的注释
- 参考 `frontend/.env.annotated` 了解前端配置
- 查看 `HYBRID_TENANT_CONFIG_GUIDE.md` 了解多租户
- 运行日志检查配置是否正确加载

---

**最后更新:** 2025-10-30
**配置版本:** 1.0.0
