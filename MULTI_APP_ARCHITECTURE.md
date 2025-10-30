# FusionAuth 多租户多应用架构

本文档说明如何在 FusionAuth 中配置多个租户和多个应用。

---

## 🏗️ 架构概述

### 当前简单架构（1 租户 1 应用）

```
┌─ Tenant A ─────────────────┐
│  └─ Web App                │
│     ├─ Client ID: xxx      │
│     └─ Secret: yyy         │
└────────────────────────────┘
```

**问题:** 不同客户端（Web、Mobile、API）需要不同的配置和权限

### 推荐架构（多租户多应用）

```
┌─ Tenant A (Acme) ──────────────────────────┐
│  ├─ Web App                                │
│  │  ├─ Client ID: acme-web                │
│  │  ├─ Redirect: https://acme.example.com │
│  │  └─ Type: OAuth Web Application        │
│  ├─ Mobile App                             │
│  │  ├─ Client ID: acme-mobile             │
│  │  ├─ Redirect: customscheme://callback  │
│  │  └─ Type: OAuth Native Application     │
│  └─ API Service                            │
│     ├─ Client ID: acme-api                │
│     ├─ Type: Service Account              │
│     └─ Scope: admin:api                   │
└────────────────────────────────────────────┘

┌─ Tenant B (TechCorp) ───────────────────────┐
│  ├─ Web App                                │
│  │  ├─ Client ID: techcorp-web            │
│  │  ├─ Redirect: https://tech.example.com │
│  │  └─ Type: OAuth Web Application        │
│  └─ API Service                            │
│     ├─ Client ID: techcorp-api            │
│     └─ Type: Service Account              │
└─────────────────────────────────────────────┘
```

**优势:**
- ✅ 每个应用独立配置
- ✅ 不同平台不同设置
- ✅ API 与 Web 应用分离
- ✅ 易于权限管理

---

## 📝 FusionAuth 配置步骤

### 1. 创建多个应用

在 Tenant A 中创建以下应用：

#### 1.1 Web Application

**路径:** Tenants > Acme Corp > Applications > + Create

配置：
```
Name: Acme Web App
Type: Web

OAuth Configuration:
  Authorized Redirect URIs:
    - http://localhost:3000/auth/callback (开发)
    - https://acme.example.com/auth/callback (生产)
  
  Logout URLs:
    - http://localhost:3000 (开发)
    - https://acme.example.com (生产)
  
  Enabled Grants:
    - Authorization Code
    - Refresh Token
    - Implicit
  
  Require authentication:
    - ✓ Require authenticated user

JWT Configuration:
  - ✓ Enabled
  - Algorithm: RS256
  - Include in: Access Token
```

**记录:**
```
- Application ID: web-app-uuid-here
- Client ID: acme-web
- Client Secret: xxxxxxxxxxxxxxxx
```

#### 1.2 Mobile Application

**路径:** Tenants > Acme Corp > Applications > + Create

配置：
```
Name: Acme Mobile App
Type: Mobile

OAuth Configuration:
  Authorized Redirect URIs:
    - custom://auth/callback
  
  Logout URLs:
    - (Mobile 通常不需要)
  
  Enabled Grants:
    - Authorization Code
    - Refresh Token
    - Implicit
  
  Public: ✓ Yes (移动应用无法保护 secret)

JWT Configuration:
  - ✓ Enabled
```

**记录:**
```
- Application ID: mobile-app-uuid-here
- Client ID: acme-mobile
- Client Secret: (不需要，公开应用)
```

#### 1.3 API Service

**路径:** Tenants > Acme Corp > Applications > + Create

配置：
```
Name: Acme API Service
Type: Service Account

Security:
  ✓ Require Client Credentials
  ✓ Enable API Key Authentication
  
Credentials:
  Client ID: acme-api-service
  Client Secret: xxxxxxxxxxxxxxxx
  
Roles:
  - admin
  - api:read
  - api:write
```

**记录:**
```
- Application ID: api-service-uuid-here
- Client ID: acme-api-service
- Client Secret: xxxxxxxxxxxxxxxx
```

---

## 💾 后端配置方案

### 方案 1: 分离每个应用配置

```env
# .env - Web App
FUSIONAUTH_WEB_APP_ID=web-app-uuid
FUSIONAUTH_WEB_CLIENT_ID=acme-web
FUSIONAUTH_WEB_CLIENT_SECRET=xxx

# API Service
FUSIONAUTH_API_SERVICE_ID=api-service-uuid
FUSIONAUTH_API_CLIENT_ID=acme-api-service
FUSIONAUTH_API_CLIENT_SECRET=yyy

# 或者使用租户 + 应用类型的组合
TENANT_APP_CONFIG={
  "acme": {
    "web": {
      "application_id": "web-app-uuid",
      "client_id": "acme-web",
      "client_secret": "xxx"
    },
    "api": {
      "application_id": "api-service-uuid",
      "client_id": "acme-api-service",
      "client_secret": "yyy"
    }
  },
  "techcorp": {
    "web": {
      "application_id": "web-app-uuid",
      "client_id": "techcorp-web",
      "client_secret": "xxx"
    }
  }
}
```

### 方案 2: 数据库表设计

```sql
CREATE TABLE tenant_apps (
  id UUID PRIMARY KEY,
  tenant_id VARCHAR(255) NOT NULL,
  app_type VARCHAR(50) NOT NULL,  -- 'web', 'mobile', 'api'
  application_id VARCHAR(255) NOT NULL,
  client_id VARCHAR(255) NOT NULL,
  client_secret VARCHAR(255),  -- 可选，公开应用为 NULL
  redirect_uris TEXT[],
  scopes TEXT[],
  created_at TIMESTAMP,
  
  CONSTRAINT uq_tenant_app_type UNIQUE(tenant_id, app_type)
);
```

### 方案 3: 代码结构

```python
# app/core/tenant_app_manager.py

class TenantAppConfig:
    """租户应用配置"""
    def __init__(
        self,
        tenant_id: str,
        app_type: str,  # 'web', 'mobile', 'api'
        application_id: str,
        client_id: str,
        client_secret: Optional[str] = None,
        redirect_uris: List[str] = None,
        scopes: List[str] = None
    ):
        self.tenant_id = tenant_id
        self.app_type = app_type
        self.application_id = application_id
        self.client_id = client_id
        self.client_secret = client_secret
        self.redirect_uris = redirect_uris or []
        self.scopes = scopes or ['openid', 'profile', 'email']

class TenantAppManager:
    """管理租户下的多个应用"""
    
    async def get_app_config(
        self,
        tenant_id: str,
        app_type: str = 'web'  # 默认 web 应用
    ) -> TenantAppConfig:
        """获取特定租户的特定应用配置"""
        # 先从缓存查询
        # 如果未命中，从数据库查询
        # 更新缓存并返回
        pass
    
    async def get_all_apps(self, tenant_id: str) -> List[TenantAppConfig]:
        """获取租户下的所有应用"""
        pass
    
    async def create_app(
        self,
        tenant_id: str,
        config: TenantAppConfig
    ) -> TenantAppConfig:
        """创建新应用"""
        pass
```

### 方案 4: 路由使用示例

```python
# 后端路由 - web 应用登录
@router.get("/auth/oauth/callback")
async def oauth_callback(
    code: str,
    state: str,
    tenant_id: str = Header(None),
    app_type: str = "web"  # 默认 web 应用
):
    """处理 OAuth 回调"""
    manager = get_tenant_app_manager()
    
    # 获取该租户的 web 应用配置
    app_config = await manager.get_app_config(
        tenant_id=tenant_id,
        app_type=app_type
    )
    
    # 使用应用配置交换 token
    token = await exchange_code_for_token(
        code=code,
        client_id=app_config.client_id,
        client_secret=app_config.client_secret,
        redirect_uri=app_config.redirect_uris[0]
    )
    
    return token
```

---

## 📱 前端配置方案

### 单页应用 (SPA) 配置

```env
# frontend/.env
VITE_FUSIONAUTH_URL=http://localhost:9011
VITE_FUSIONAUTH_CLIENT_ID=acme-web
VITE_FUSIONAUTH_REDIRECT_URI=http://localhost:3000/auth/callback
VITE_FUSIONAUTH_SCOPES=openid profile email
```

### 多应用前端配置

```typescript
// src/config/apps.ts

export const APPS = {
  acme: {
    web: {
      clientId: 'acme-web',
      redirectUri: 'https://acme.example.com/auth/callback',
      scopes: ['openid', 'profile', 'email']
    },
    mobile: {
      clientId: 'acme-mobile',
      redirectUri: 'custom://auth/callback',
      scopes: ['openid', 'profile']
    }
  },
  techcorp: {
    web: {
      clientId: 'techcorp-web',
      redirectUri: 'https://tech.example.com/auth/callback',
      scopes: ['openid', 'profile']
    }
  }
}

// 使用
const getCurrentAppConfig = (tenant: string, appType: string = 'web') => {
  return APPS[tenant][appType]
}
```

---

## 🔐 安全建议

### 应用类型的权限分离

| 应用类型 | 权限级别 | 说明 |
|---------|---------|------|
| Web App | 中等 | 可访问用户数据 |
| Mobile App | 低 | 受限访问，无 secret |
| API Service | 高 | 完全访问权限 |
| Third-party | 低 | 最小权限原则 |

### 安全配置

```
Web Application:
  ✓ 保护 Client Secret
  ✓ 设置 HTTPS redirect URI
  ✓ 启用 PKCE（推荐）
  ✓ 设置合理的 Token TTL

Mobile Application:
  ✓ 使用 PKCE（必须）
  ✓ 无 Client Secret
  ✓ 使用 custom scheme redirect
  ✓ 短期 Token

API Service:
  ✓ 限制调用方 IP
  ✓ 使用 JWT 而非 opaque token
  ✓ 定期轮换密钥
  ✓ 监控异常调用
```

---

## 🚀 实施步骤

### Phase 1: 基础架构（当前）

- ✅ 1 租户
- ✅ 1 Web 应用
- 待做: 添加多应用支持

### Phase 2: 扩展（推荐）

```
Timeline: 1-2 周

Tasks:
- [ ] 在 FusionAuth 创建多个应用
- [ ] 更新后端支持多应用
- [ ] 更新 .env 配置
- [ ] 测试不同应用的登录
- [ ] 添加应用选择 UI
```

### Phase 3: 完全多租户多应用

```
Timeline: 2-4 周

Tasks:
- [ ] 创建多租户
- [ ] 为每个租户创建多应用
- [ ] 实现完整的管理 API
- [ ] 添加租户 + 应用组合的管理
- [ ] 生产部署测试
```

---

## 📊 配置对比

### 当前架构

```
✅ 优点:
- 简单易理解
- 快速启动

❌ 缺点:
- 无法区分应用类型
- 难以扩展到多应用
- 权限管理不灵活
```

### 多应用架构

```
✅ 优点:
- 应用类型独立
- 权限细粒度控制
- 易于扩展
- 生产级别

❌ 缺点:
- 配置更复杂
- 需要应用管理层
- 前端需要应用选择
```

---

## 🔗 相关资源

- [FusionAuth 应用文档](https://fusionauth.io/docs/get-started/core-concepts/applications)
- [OAuth 2.0 PKCE](https://datatracker.ietf.org/doc/html/rfc7636)
- [多租户架构指南](./MULTI_TENANT_SETUP.md)
- [混合方案配置指南](./HYBRID_TENANT_CONFIG_GUIDE.md)

---

## 下一步建议

1. **在 FusionAuth 创建多应用**
   - 为 Acme 租户创建 web + api 应用
   - 记录所有 Client ID 和 Secret

2. **更新后端配置**
   - 支持按应用类型查询配置
   - 添加应用管理 API

3. **更新前端**
   - 添加应用选择逻辑
   - 根据不同应用使用不同 scopes

4. **测试验证**
   - 测试不同应用的登录流程
   - 测试 token 权限差异

---

**建议:** 先保持当前 1 应用的配置，等应用稳定后再扩展到多应用。这样可以逐步演进系统，降低风险。
