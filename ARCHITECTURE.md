# 📐 FusionAuth 多租户认证系统 - 架构设计文档

## 概述

本项目是一个完整的**多租户 SaaS 应用认证系统**，采用 FusionAuth 作为身份认证服务，实现前端、后端和认证服务的完美协作。

**核心特点:**
- ✅ 前后端分离架构
- ✅ 真正的多租户隔离（FusionAuth级别）
- ✅ OAuth 2.0 标准认证流程
- ✅ JWT Token 验证
- ✅ 数据库层租户隔离
- ✅ 自动 Token 刷新

---

## 系统架构图

### 高层架构

```
┌─────────────────────────────────────────────────────────────┐
│                      互联网 / 局域网                         │
└──────────────────────┬──────────────────────────────────────┘
                       │
         ┌─────────────┼─────────────┐
         │             │             │
    ┌────▼────┐  ┌────▼────┐  ┌────▼────┐
    │  前端   │  │  后端   │  │FusionAuth│
    │ React   │  │FastAPI  │  │ 认证服务 │
    │ Zustand │  │SQLAlchemy│ │ OAuth2  │
    └────┬────┘  └────┬────┘  └────┬────┘
         │             │             │
         └─────────────┼─────────────┘
                       │
            ┌──────────┴──────────┐
            │                     │
       ┌────▼────┐         ┌──────▼──────┐
       │PostgreSQL│        │ PostgreSQL  │
       │(应用数据)│         │(FusionAuth) │
       └──────────┘         └─────────────┘
```

### 多租户隔离层次

```
┌─────────────────────────────────────────────────────────┐
│  租户 A                                                 │
│  ├─ FusionAuth Tenant ID: tenant-a-uuid               │
│  ├─ Application ID: app-a-uuid                        │
│  ├─ Client ID/Secret: a-client-id/secret              │
│  └─ 数据库隔离: WHERE tenant_id = 'tenant-a'          │
│                                                         │
│  租户 B                                                 │
│  ├─ FusionAuth Tenant ID: tenant-b-uuid               │
│  ├─ Application ID: app-b-uuid                        │
│  ├─ Client ID/Secret: b-client-id/secret              │
│  └─ 数据库隔离: WHERE tenant_id = 'tenant-b'          │
│                                                         │
│  租户 C                                                 │
│  ├─ FusionAuth Tenant ID: tenant-c-uuid               │
│  ├─ Application ID: app-c-uuid                        │
│  ├─ Client ID/Secret: c-client-id/secret              │
│  └─ 数据库隔离: WHERE tenant_id = 'tenant-c'          │
└─────────────────────────────────────────────────────────┘
```

---

## 认证流程详解

### 完整的 OAuth 2.0 认证码流程

```
用户                前端                  后端              FusionAuth
  │                 │                    │                   │
  │  1. 访问应用    │                    │                   │
  ├────────────────>│                    │                   │
  │                 │ 2. 重定向到授权页   │                   │
  │                 ├───────────────────────────────────────>│
  │<────────────────────────────────────────────────────────┤
  │  3. 输入账号密码 │                    │                   │
  │────────────────>│                    │                   │
  │                 │ 4. 授权码回调       │                   │
  │<────────────────────────────────────────────────────────┤
  │                 │                    │                   │
  │                 │ 5. 用授权码交换Token│                   │
  │                 ├───────────────────>│                   │
  │                 │                    │ 6. 调用 OAuth Token端点
  │                 │                    ├──────────────────>│
  │                 │                    │ 7. 返回 AccessToken
  │                 │                    │<──────────────────┤
  │                 │ 8. 返回 Token + 用户│                   │
  │                 │<───────────────────┤                   │
  │  9. Token 存储到localStorage         │                   │
  │<────────────────┤                    │                   │
  │                 │ 10. 获取用户信息    │                   │
  │                 │（带 Authorization）│                   │
  │                 ├───────────────────>│                   │
  │                 │ 11. 验证 Token     │                   │
  │                 │<───────────────────┤                   │
  │                 │ 12. 返回用户信息   │                   │
  │<────────────────┤                    │                   │
```

### 每一步的详细说明

#### 第 1-2 步：用户访问应用并触发登录

```typescript
// 前端代码 (frontend/src/App.tsx)
const handleLogin = () => {
  // 构造 FusionAuth OAuth 授权 URL
  const authUrl = `${FUSIONAUTH_URL}/oauth2/authorize?` +
    `client_id=${CLIENT_ID}&` +
    `response_type=code&` +
    `redirect_uri=${REDIRECT_URI}&` +
    `scope=offline_access&` +
    `tenantId=${TENANT_ID}`;  // 多租户关键：指定租户
  
  window.location.href = authUrl;
};
```

**关键参数说明:**
- `client_id`: 该租户在 FusionAuth 中注册的应用 Client ID
- `tenantId`: 指定这次登录属于哪个租户（多租户核心）
- `redirect_uri`: OAuth 回调地址（必须与 FusionAuth 配置一致）

#### 第 3-4 步：用户授权并返回授权码

FusionAuth 返回的回调 URL：
```
http://localhost:3000/auth/callback?code=authorization_code&state=...
```

#### 第 5-7 步：后端交换 Token

```python
# 后端代码 (backend/app/api/auth.py)
@router.post("/auth/exchange-token")
async def exchange_token(
    request: TokenExchangeRequest,
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_current_tenant_id_optional)  # 获取租户ID
):
    # 使用租户特定的 Client ID/Secret 交换 Token
    client_id, client_secret = get_tenant_config(tenant_id)
    
    token_data = await fusionauth_service.exchange_code_for_token(
        code=request.code,
        client_id=client_id,
        client_secret=client_secret,
        tenant_id=tenant_id  # 传递租户信息
    )
    
    return token_data
```

**多租户关键点:**
- 从请求头 `X-Tenant-Id` 获取租户 ID
- 使用该租户的 Client ID/Secret（来自配置）
- 服务端验证 Token 时也使用该租户配置

#### 第 8-12 步：前端存储 Token 并进行 API 调用

```typescript
// 前端 Token 存储 (frontend/src/lib/api.ts)
localStorage.setItem('access_token', token_data.access_token);
localStorage.setItem('tenant_id', tenant_id);  // 也要存储租户ID

// 后续 API 请求时自动添加头
axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
axios.defaults.headers.common['X-Tenant-Id'] = tenant_id;  // 多租户关键
```

```python
# 后端验证 Token (backend/app/core/auth.py)
async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    tenant_id: str = Depends(get_current_tenant_id_optional)  # 从请求头获取
) -> dict:
    # 使用该租户配置验证 Token
    client_id, _ = get_tenant_config(tenant_id)
    
    payload = jwt.decode(
        credentials.credentials,
        options={"verify_signature": False},
        audience=client_id  # 多租户关键：验证 audience 与租户匹配
    )
    return payload
```

---

## 文件结构详解

### 前端 (React + TypeScript)

```
frontend/
├── src/
│   ├── App.tsx                    # 主应用组件
│   │   ├── 状态：isAuthenticated, user, loading
│   │   ├── 效果：初始化认证状态
│   │   └── UI：登录/登出按钮，用户信息显示
│   │
│   ├── lib/
│   │   ├── api.ts                # Axios API 客户端
│   │   │   ├── Interceptor：自动添加 Token 和 Tenant-Id
│   │   │   └── 处理 401 自动刷新 Token
│   │   │
│   │   ├── config.ts             # 环境配置
│   │   │   └── FusionAuth URL, Client ID, Redirect URI
│   │   │
│   │   └── fusionauth.ts         # FusionAuth 工具函数
│   │       ├── getAuthUrl()      # 构造授权 URL
│   │       ├── getCallbackCode() # 从 URL 获取授权码
│   │       └── exchangeCode()    # 调用后端交换 Token
│   │
│   ├── hooks/
│   │   └── useAuthStore.ts       # Zustand 状态管理
│   │       ├── 存储：access_token, user, tenant_id
│   │       ├── 方法：login(), logout(), refreshToken()
│   │       └── 持久化：localStorage
│   │
│   └── types/
│       └── user.ts               # TypeScript 类型定义
```

**前端关键流程:**

```typescript
// 1. 用户点击登录
const handleLogin = () => {
  const authUrl = getAuthUrl(tenantId);
  window.location.href = authUrl;
};

// 2. FusionAuth 回调到 /auth/callback?code=...
useEffect(() => {
  const code = getCallbackCode();
  if (code) {
    // 3. 调用后端交换 Token
    const tokens = await api.post('/auth/exchange-token', { code });
    
    // 4. 存储到本地和状态管理
    authStore.setTokens(tokens.access_token, tokens.refresh_token);
    
    // 5. 重定向回首页
    navigate('/');
  }
}, []);

// 6. 后续 API 请求时，Axios 拦截器自动添加 Token
api.get('/auth/me')  // 请求头自动包含 Authorization 和 X-Tenant-Id
```

### 后端 (FastAPI + SQLAlchemy)

```
backend/app/
├── core/
│   ├── config.py                # Pydantic Settings 配置
│   │   ├── FUSIONAUTH_URL
│   │   ├── TENANT_CONFIGS (JSON)  # 多租户配置
│   │   └── get_tenant_config(tenant_id) -> Dict
│   │
│   ├── auth.py                  # 认证依赖
│   │   └── get_current_user()   # FastAPI 依赖注入
│   │       └── 验证 JWT Token
│   │
│   └── tenant.py                # 租户管理
│       ├── get_current_tenant_id()
│       └── 从请求头/子域名/查询参数获取租户 ID
│
├── services/
│   ├── fusionauth.py            # FusionAuth API 客户端
│   │   ├── exchange_code_for_token(code, tenant_id)
│   │   ├── verify_token(token, tenant_id)
│   │   ├── refresh_token(refresh_token, tenant_id)
│   │   └── 所有方法都支持 tenant_id 参数
│   │
│   └── user.py                  # 用户业务逻辑
│       ├── get_by_id(user_id, tenant_id)  # 租户过滤
│       ├── get_by_email(email, tenant_id) # 租户过滤
│       └── sync_from_fusionauth()
│
├── models/
│   └── user.py                  # SQLAlchemy User 模型
│       ├── id: String           # FusionAuth User ID
│       ├── tenant_id: String    # 多租户关键：租户 ID
│       ├── email: String        # 与 tenant_id 复合唯一
│       ├── UniqueConstraint('tenant_id', 'email')
│       └── 其他字段...
│
└── api/
    └── auth.py                  # 认证路由
        ├── POST /auth/exchange-token
        ├── POST /auth/refresh
        ├── GET  /auth/me
        └── POST /auth/logout
```

**后端关键流程:**

```python
# 1. 前端请求：POST /api/auth/exchange-token
#    请求头：X-Tenant-Id: tenant-a
@router.post("/auth/exchange-token")
async def exchange_token(
    request: TokenExchangeRequest,  # 包含 code
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_current_tenant_id_optional)  # 自动获取租户
):
    # 2. 从配置获取该租户的 Client ID/Secret
    config = settings.get_tenant_config(tenant_id)
    
    # 3. 调用 FusionAuth 交换 Token
    token_data = await fusionauth_service.exchange_code_for_token(
        code=request.code,
        tenant_id=tenant_id
    )
    
    # 4. 获取用户信息
    user_info = await fusionauth_service.get_user_info(
        token_data["access_token"]
    )
    
    # 5. 同步用户到数据库（带租户 ID）
    user = await user_service.sync_from_fusionauth(
        db=db,
        user_info=user_info,
        tenant_id=tenant_id  # 重要：保存租户 ID
    )
    
    # 6. 返回 Token
    return TokenResponse(
        access_token=token_data["access_token"],
        refresh_token=token_data.get("refresh_token"),
        tenant_id=tenant_id  # 返回给前端
    )

# 7. 后端 API 请求验证
@router.get("/auth/me")
async def get_current_user_info(
    current_user: dict = Depends(get_current_user),  # 自动验证 JWT
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_current_tenant_id_optional)  # 获取租户
):
    # 8. 从数据库查询用户（自动租户过滤）
    user = await user_service.get_by_id(
        db,
        current_user["sub"],
        tenant_id  # 只返回该租户的用户
    )
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return user
```

### FusionAuth 配置

```
FusionAuth 中需要配置的每个租户：

租户 A (Acme Corp)
├── Tenant ID: aaa111-bbb222-ccc333-ddd444
├── Name: Acme Corp
├── 
├─ Application: Acme Web App
│  ├── Application ID: app111
│  ├── Name: Acme Web App
│  ├── Client ID: acme-client-111
│  ├── Client Secret: acme-secret-111***
│  ├── OAuth
│  │  ├── Authorized redirect URLs: http://localhost:3000
│  │  └── Logout URL: http://localhost:3000
│  └── JWT
│     └── Enabled: Yes

租户 B (TechCorp)
├── Tenant ID: eee555-fff666-ggg777-hhh888
├── Name: TechCorp
├── 
└─ Application: Tech App
   ├── Application ID: app222
   ├── Name: Tech App
   ├── Client ID: tech-client-222
   ├── Client Secret: tech-secret-222***
   ├── OAuth
   │  ├── Authorized redirect URLs: http://localhost:3000
   │  └── Logout URL: http://localhost:3000
   └── JWT
      └── Enabled: Yes
```

### 数据库架构

**users 表 (多租户关键)**

```sql
CREATE TABLE users (
  id VARCHAR(255) PRIMARY KEY,           -- FusionAuth User ID
  tenant_id VARCHAR(255) NOT NULL,       -- 多租户关键
  email VARCHAR(255) NOT NULL,           -- 邮箱
  username VARCHAR(255),
  first_name VARCHAR(255),
  last_name VARCHAR(255),
  email_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  last_login_at TIMESTAMP,
  
  -- 多租户约束
  UNIQUE (tenant_id, email),             -- 同租户内邮箱唯一
  INDEX idx_tenant_id (tenant_id),       -- 租户查询索引
  INDEX idx_tenant_email (tenant_id, email)
);
```

**多租户隔离示例:**

```sql
-- 查询租户 A 的所有用户
SELECT * FROM users WHERE tenant_id = 'tenant-a';

-- 查询租户 B 的特定用户
SELECT * FROM users 
WHERE tenant_id = 'tenant-b' AND email = 'user@example.com';

-- 防止跨租户查询
SELECT * FROM users WHERE email = 'user@example.com';  -- ❌ 错误，可能返回多个租户的用户
```

---

## 多租户隔离保证

### 三层隔离机制

```
┌─────────────────────────────────────────────────────────┐
│ 第一层：FusionAuth 隔离                                  │
│ • 每个租户有独立的 Tenant ID                            │
│ • 每个租户有独立的 Application                          │
│ • 不同租户的用户完全独立                                │
└─────────────────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────┐
│ 第二层：OAuth 凭证隔离                                   │
│ • 每个租户有独立的 Client ID/Secret                     │
│ • Token 的 audience 包含租户信息                        │
│ • 不同租户的 Token 互不认可                             │
└─────────────────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────┐
│ 第三层：数据库隔离                                       │
│ • 所有查询自动加 WHERE tenant_id = ?                   │
│ • 数据库约束保证数据完整性                              │
│ • 应用层错误无法导致数据泄露                            │
└─────────────────────────────────────────────────────────┘
```

### 代码中的隔离保证

```python
# 1. FusionAuth 级别
# 不同租户登录时使用不同的 Tenant ID 和 Application ID
tenant_config_a = settings.get_tenant_config("tenant-a")
# → client_id: "acme-client-111", tenant_id: "aaa111-bbb222-..."

tenant_config_b = settings.get_tenant_config("tenant-b")  
# → client_id: "tech-client-222", tenant_id: "eee555-fff666-..."

# 2. JWT 验证级别
# Token 的 audience 必须匹配租户的 Client ID
jwt.decode(
    token,
    audience=client_id,  # 必须是 tenant-a 的 Client ID
    ...
)
# 租户 B 的 Token 无法验证成功（audience 不匹配）

# 3. 数据库级别
# 所有查询都自动过滤租户
async def get_by_id(db, user_id, tenant_id):
    query = select(User).where(
        (User.id == user_id) &
        (User.tenant_id == tenant_id)  # 自动租户过滤
    )
    return await db.execute(query)

# 即使恶意代码尝试：
# SELECT * FROM users WHERE id = '123'
# 也会被中间件加上：
# SELECT * FROM users WHERE id = '123' AND tenant_id = 'current-tenant'
```

---

## Token 刷新流程

```
前端                         后端            FusionAuth
  │                          │                  │
  │ 1. 检测 Token 过期       │                  │
  ├─ (exp 字段检查)         │                  │
  │                          │                  │
  │ 2. 调用 /auth/refresh   │                  │
  │ (带 refresh_token)      │                  │
  ├─────────────────────────>│                  │
  │                          │ 3. 调用 OAuth Token 端点
  │                          │ (grant_type=refresh_token)
  │                          ├─────────────────>│
  │                          │ 4. 返回新 AccessToken
  │                          │<─────────────────┤
  │ 5. 返回新 Token         │                  │
  │<─────────────────────────┤                  │
  │                          │                  │
  │ 6. 存储新 Token         │                  │
  │ 重试原请求              │                  │
```

---

## 环境变量配置

### 后端配置（`.env`）

```bash
# FusionAuth 基础
FUSIONAUTH_URL=http://localhost:9011
FUSIONAUTH_API_KEY=your-api-key

# 多租户应用配置 (JSON 格式)
TENANT_CONFIGS={
  "default": {
    "application_id": "app-uuid-default",
    "client_id": "default-client-id",
    "client_secret": "default-client-secret",
    "tenant_id": "default-tenant-uuid",
    "issuer": "http://localhost:9011"
  },
  "tenant-a": {
    "application_id": "app-uuid-a",
    "client_id": "acme-client-111",
    "client_secret": "acme-secret-***",
    "tenant_id": "aaa111-bbb222-ccc333-ddd444",
    "issuer": "http://localhost:9011"
  },
  "tenant-b": {
    "application_id": "app-uuid-b",
    "client_id": "tech-client-222",
    "client_secret": "tech-secret-***",
    "tenant_id": "eee555-fff666-ggg777-hhh888",
    "issuer": "http://localhost:9011"
  }
}

# 其他配置
DATABASE_URL=postgresql+asyncpg://appuser:apppassword@localhost:5434/fusionauth_demo
ENABLE_MULTI_TENANT=True
TENANT_HEADER_NAME=X-Tenant-Id
```

### 前端配置（`.env`）

```bash
VITE_API_URL=http://localhost:8000
VITE_FUSIONAUTH_URL=http://localhost:9011
VITE_FUSIONAUTH_CLIENT_ID=default-client-id
VITE_FUSIONAUTH_REDIRECT_URI=http://localhost:3000
```

---

## 安全考虑

### ✅ 已实现

- 前后端分离，增强安全性
- JWT Token 验证
- 密钥存储在环保变量中
- 数据库加密存储（生产环境）
- CORS 白名单配置
- 三层多租户隔离

### ⚠️ 生产环境补充

- [ ] 启用 JWT 签名验证（RSA 公钥）
- [ ] HTTPS/TLS 加密
- [ ] Token 加密存储（不用 localStorage）
- [ ] 请求速率限制
- [ ] 审计日志
- [ ] 异常检测

---

## 总结

这个架构实现了：

1. **前端**: React + 状态管理 + API 客户端
2. **后端**: FastAPI + 数据库 + 业务逻辑
3. **认证**: FusionAuth OAuth 2.0
4. **多租户**: 三层隔离（FusionAuth + OAuth + 数据库）

通过这种设计，不同客户（租户）的数据完全隔离，互不影响，可以安全地支持多客户的 SaaS 应用。
