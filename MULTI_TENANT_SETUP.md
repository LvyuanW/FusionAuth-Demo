# 🏢 实现真正的多租户系统 - 完整指南

本文档详细说明如何将当前项目从单租户升级为真正的 FusionAuth 多租户系统。

---

## 📌 什么是"真正的多租户"?

### 当前状态（逻辑隔离）

```
┌─────────────────────────────────────┐
│ FusionAuth                          │
│ ├─ 1 个 Tenant (Default)            │
│ └─ 1 个 Application                 │
│    └─ Client ID: single-app         │
└─────────────────────────────────────┘

用户登录：所有租户共用一个 OAuth 应用
数据隔离：通过代码逻辑（WHERE tenant_id = ?）
Token：所有租户使用相同的 Client ID 验证
```

**问题：** 应用层的错误可能导致数据泄露

### 升级后（真正多租户）

```
┌─────────────────────────────────────┐
│ FusionAuth                          │
│ ├─ Tenant A                         │
│ │  └─ Application A (Client ID A)   │
│ ├─ Tenant B                         │
│ │  └─ Application B (Client ID B)   │
│ └─ Tenant C                         │
│    └─ Application C (Client ID C)   │
└─────────────────────────────────────┘

用户登录：不同租户使用不同的 OAuth 应用
Token：不同租户的 Token audience 不同
数据隔离：三层隔离（FusionAuth + OAuth + 数据库）
```

**优势：**
- ✅ FusionAuth 级别隔离（最强）
- ✅ 不同租户 Token 互不认可
- ✅ 数据库层面强制隔离
- ✅ 符合 SaaS 最佳实践

---

## 🔧 第一步：在 FusionAuth 中创建租户和应用

### 1.1 创建租户 A（Acme Corp）

1. 访问 http://localhost:9011
2. 左侧菜单 → **Tenants** → **+** 按钮
3. 填写信息：
   - **Name**: `Acme Corp`
   - **Issuer**: `http://localhost:9011` （保持默认）
4. 点击保存
5. **记录 Tenant ID**（复制页面顶部的 UUID）

### 1.2 为租户 A 创建 Application

1. 在租户 A 中，左侧菜单 → **Applications** → **+**
2. 填写：
   - **Name**: `Acme App`
3. 保存
4. 点击编辑该应用
5. **OAuth 标签**：
   - **Authorized redirect URLs**: `http://localhost:3000`
   - **Logout URL**: `http://localhost:3000`
   - **Enabled grants**: `Authorization Code`, `Refresh Token`
6. **JWT 标签**：
   - **Enabled**: ✓
7. 保存后 **记录**:
   - Application ID
   - Client ID
   - Client Secret（点击眼睛图标查看）

### 1.3 为租户 A 创建测试用户

1. 左侧菜单 → **Users** → **+**
2. 填写：
   - **Email**: `acme-user@example.com`
   - **Password**: `Test123456!`
3. **Registration 标签** → **Add Registration**
4. 选择 **Acme App**
5. 保存

### 1.4 重复创建租户 B（TechCorp）

同样步骤创建：
- **Tenant B Name**: `TechCorp`
- **Application Name**: `Tech App`
- **User Email**: `tech-user@example.com`
- **记录** Tenant ID, Application ID, Client ID, Client Secret

### 1.5 保留原有租户配置

保留 "Default" 租户的配置作为备用（或将其作为默认租户）

**现在您应该有：**
- ✅ Tenant A + Application A + 测试用户
- ✅ Tenant B + Application B + 测试用户
- ✅ 3 套不同的 Client ID/Secret

---

## 🛠️ 第二步：配置后端

### 2.1 更新环境变量

编辑 `backend/.env`：

```bash
# FusionAuth 基础配置
FUSIONAUTH_URL=http://localhost:9011
FUSIONAUTH_API_KEY=your-api-key

# 多租户应用配置 (JSON 格式)
# 注意：这是一个 JSON 字符串
TENANT_CONFIGS={
  "default": {
    "application_id": "<Default Tenant 的 Application ID>",
    "client_id": "<Default Tenant 的 Client ID>",
    "client_secret": "<Default Tenant 的 Client Secret>",
    "tenant_id": "<Default Tenant ID>",
    "issuer": "http://localhost:9011"
  },
  "acme": {
    "application_id": "<Acme App ID>",
    "client_id": "<Acme Client ID>",
    "client_secret": "<Acme Client Secret>",
    "tenant_id": "<Acme Tenant ID>",
    "issuer": "http://localhost:9011"
  },
  "techcorp": {
    "application_id": "<Tech App ID>",
    "client_id": "<Tech Client ID>",
    "client_secret": "<Tech Client Secret>",
    "tenant_id": "<Tech Tenant ID>",
    "issuer": "http://localhost:9011"
  }
}

# 其他配置
DATABASE_URL=postgresql+asyncpg://appuser:apppassword@localhost:5434/fusionauth_demo
ENABLE_MULTI_TENANT=True
FUSIONAUTH_DEFAULT_TENANT_ID=default
TENANT_HEADER_NAME=X-Tenant-Id
```

**重要：** JSON 必须是单行字符串，没有换行符。

### 2.2 数据库迁移

后端已准备好支持多租户（User 模型有 `tenant_id` 字段）。如果是新项目，数据库会自动创建。

如果是现有项目需要迁移，执行：

```bash
# 添加 tenant_id 列（如果还没有）
# 可以通过 FastAPI 的 SQLAlchemy migration 或手动 SQL：

psql -h localhost -p 5434 -U appuser -d fusionauth_demo << EOF
ALTER TABLE users ADD COLUMN tenant_id VARCHAR(255) DEFAULT 'default';
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
ALTER TABLE users ADD CONSTRAINT uq_tenant_email UNIQUE(tenant_id, email);
EOF
```

---

## 📱 第三步：配置前端

### 3.1 添加租户选择器

编辑 `frontend/src/App.tsx`：

```typescript
import { useState } from 'react'

const TENANTS = [
  { id: 'default', name: 'Default Tenant', clientId: 'default-client-id' },
  { id: 'acme', name: 'Acme Corp', clientId: 'acme-client-id' },
  { id: 'techcorp', name: 'TechCorp', clientId: 'tech-client-id' },
]

export default function App() {
  const [selectedTenant, setSelectedTenant] = useState('default')

  const handleTenantChange = (tenantId: string) => {
    setSelectedTenant(tenantId)
    // 保存到 localStorage
    localStorage.setItem('selectedTenant', tenantId)
  }

  const handleLogin = () => {
    // 获取该租户的配置
    const tenant = TENANTS.find(t => t.id === selectedTenant)
    
    // 构造 OAuth URL（关键：指定 tenantId）
    const authUrl = `${FUSIONAUTH_URL}/oauth2/authorize?` +
      `client_id=${tenant.clientId}&` +
      `response_type=code&` +
      `redirect_uri=${REDIRECT_URI}&` +
      `scope=offline_access&` +
      `tenantId=${getTenantUUID(selectedTenant)}`  // FusionAuth 中的 Tenant UUID
    
    window.location.href = authUrl
  }

  return (
    <div>
      {/* 租户选择器 */}
      <select value={selectedTenant} onChange={(e) => handleTenantChange(e.target.value)}>
        {TENANTS.map(t => (
          <option key={t.id} value={t.id}>{t.name}</option>
        ))}
      </select>

      <button onClick={handleLogin}>
        Login with {TENANTS.find(t => t.id === selectedTenant)?.name}
      </button>
    </div>
  )
}
```

### 3.2 在 API 请求中传递租户 ID

编辑 `frontend/src/lib/api.ts`：

```typescript
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

// 拦截器：自动添加 Tenant-Id 头
api.interceptors.request.use((config) => {
  const tenantId = localStorage.getItem('selectedTenant') || 'default'
  config.headers['X-Tenant-Id'] = tenantId
  
  // 如果有 token，也添加 Authorization
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  
  return config
})

export default api
```

---

## 🧪 第四步：测试多租户功能

### 4.1 测试租户 A（Acme）

1. 前端打开，选择租户："Acme Corp"
2. 点击 Login → 使用 `acme-user@example.com` / `Test123456!` 登录
3. 登录成功后，检查：
   - 用户信息显示
   - localStorage 中 `tenant_id` = "acme"
   - API 请求头中 `X-Tenant-Id: acme`

### 4.2 测试租户 B（TechCorp）

1. 点击 Logout
2. 选择租户："TechCorp"
3. 点击 Login → 使用 `tech-user@example.com` / `Test123456!` 登录
4. 检查同上，但 `tenant_id` = "techcorp"

### 4.3 验证隔离性

**在 API 中验证租户隔离：**

打开 DevTools → Console，发送请求：

```javascript
// 租户 A 的 Token
fetch('http://localhost:8000/api/auth/me', {
  headers: {
    'Authorization': 'Bearer <acme-token>',
    'X-Tenant-Id': 'acme'
  }
}).then(r => r.json()).then(console.log)
// ✅ 返回 Acme 用户

// 尝试用 Acme Token 访问 TechCorp 租户
fetch('http://localhost:8000/api/auth/me', {
  headers: {
    'Authorization': 'Bearer <acme-token>',
    'X-Tenant-Id': 'techcorp'  // 不同租户！
  }
}).then(r => r.json()).then(console.log)
// ❌ 应该返回 404 或错误（租户不匹配）
```

**在数据库中验证隔离：**

```bash
# 连接数据库
psql -h localhost -p 5434 -U appuser -d fusionauth_demo

# 查询租户 A 的用户
SELECT id, tenant_id, email FROM users WHERE tenant_id = 'acme';

# 查询租户 B 的用户
SELECT id, tenant_id, email FROM users WHERE tenant_id = 'techcorp';

# 验证邮箱隔离（不同租户可以有相同邮箱）
SELECT email, COUNT(*) as count FROM users GROUP BY email;
# 如果两个租户用户有相同邮箱，count 应该 = 2
```

---

## 📊 验证清单

完成以下检查确保多租户正确实现：

### FusionAuth 层面

- [ ] 创建了多个 Tenant
- [ ] 每个 Tenant 有独立的 Application
- [ ] 每个 Application 有不同的 Client ID/Secret
- [ ] 测试用户分配到各自的 Tenant

### 后端配置

- [ ] `TENANT_CONFIGS` 环境变量包含所有租户
- [ ] 每个租户配置都有独立的 client_id/client_secret
- [ ] 数据库中 users 表有 `tenant_id` 列
- [ ] `ENABLE_MULTI_TENANT=True`

### 前端功能

- [ ] 有租户选择器 UI
- [ ] 选择租户后登录使用正确的 Client ID
- [ ] OAuth URL 包含 `tenantId` 参数
- [ ] API 请求自动添加 `X-Tenant-Id` 头

### 功能验证

- [ ] 不同租户用户能独立登录
- [ ] 租户 A 的 Token 无法用于租户 B 的数据
- [ ] 数据库中用户正确关联到租户
- [ ] 不同租户可以注册相同邮箱

---

## 🚀 生产部署建议

### 环境变量管理

```bash
# 使用密钥管理工具（如 AWS Secrets Manager）
TENANT_CONFIGS=$(aws secretsmanager get-secret-value \
  --secret-id prod/fusionauth-tenants \
  --query SecretString \
  --output text)
```

### 性能优化

```python
# 后端 - 缓存租户配置
from functools import lru_cache

@lru_cache(maxsize=32)
def get_tenant_config(tenant_id: str):
    return settings.get_tenant_config(tenant_id)
```

### 监控和告警

- 监控租户 Token 验证失败率
- 追踪跨租户的异常访问
- 记录租户数据访问日志

---

## ❓ 常见问题

### Q1: 如何添加新租户?

```bash
# 1. 在 FusionAuth 创建 Tenant + Application
# 2. 获取 Client ID/Secret/Tenant ID
# 3. 更新 backend/.env 的 TENANT_CONFIGS
# 4. 重启后端
# 5. 更新 frontend 的 TENANTS 配置
# 6. 前端重新部署或热更新
```

### Q2: 用户可以属于多个租户吗?

**当前设计**：每个用户只能属于一个租户（使用 FusionAuth 的 Tenant 隔离）

如果需要支持跨租户用户，需要：
- 修改 User 模型为多对多关系
- 允许用户在登录时选择租户
- 在 Token 中存储允许的租户列表

### Q3: 如何迁移现有用户到多租户?

```bash
# 1. 添加 tenant_id 列
ALTER TABLE users ADD COLUMN tenant_id VARCHAR(255) DEFAULT 'default';

# 2. 更新现有用户到默认租户
UPDATE users SET tenant_id = 'default' WHERE tenant_id IS NULL;

# 3. 添加约束
ALTER TABLE users ADD CONSTRAINT uq_tenant_email UNIQUE(tenant_id, email);

# 4. 创建索引
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
```

### Q4: 如何处理租户迁移?

如果用户需要从一个租户迁移到另一个：

1. 在新租户创建用户账户
2. 同步用户数据（带新的 tenant_id）
3. 旧账户停用或删除

### Q5: 默认租户的作用是什么?

Default 租户用作备用，防止配置错误时系统崩溃。建议：
- 限制 Default 租户的使用
- 在测试时使用
- 不用于生产客户

---

## 📚 下一步

完成多租户实现后，考虑：

1. **进阶隐离**
   - [ ] 加强 JWT 验证（使用公钥验证签名）
   - [ ] 添加审计日志
   - [ ] 实现请求级别的租户验证

2. **功能增强**
   - [ ] 租户管理 API
   - [ ] 租户配置面板
   - [ ] 租户间数据同步

3. **性能优化**
   - [ ] Redis 缓存租户配置
   - [ ] 数据库连接池优化
   - [ ] 缓存 Token 验证结果

4. **监控和运维**
   - [ ] 设置租户健康检查
   - [ ] 异常访问告警
   - [ ] 性能监控

---

## 参考资源

- **FusionAuth 多租户**: https://fusionauth.io/docs/get-started/core-concepts/tenants
- **FusionAuth Applications**: https://fusionauth.io/docs/get-started/core-concepts/applications
- **OAuth 2.0 规范**: https://oauth.net/2/
