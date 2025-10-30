# 📋 多租户功能改进计划

## 🎯 目标

实现真实的多租户体验，让初学者能够通过前端清晰地看到：
1. **同一用户在不同租户中的身份** - 证明多租户的灵活性
2. **租户间的数据隔离** - 证明安全性
3. **无缝的租户切换** - 改进用户体验

---

## 📊 当前问题分析

### 问题1：登录流程中的租户识别
**现象**：用户登录后，无论选择哪个租户，都被存储为"default"租户的用户
**根本原因**：
- `exchange_code_for_token` 时，`tenant_id` 来自请求头
- 用户首次登录时，请求头中没有租户ID
- 导致 `sync_from_fusionauth` 接收 `tenant_id=None`，默认使用"default"

**代码位置**：
- `backend/app/api/auth.py:21` - `tenant_id: str = Depends(get_current_tenant_id_optional)`
- `backend/app/services/user.py:94` - `if not tenant_id: tenant_id = "default"`

### 问题2：前端无法真正切换租户
**现象**：TenantSwitcher 组件中切换租户后，用户信息没有变化
**根本原因**：
- 当前实现中，同一个用户在所有租户中是同一个ID
- 但由于登录流程问题，用户只属于"default"租户
- 切换租户时，只是改变了请求头，但用户数据未变

**代码位置**：
- `frontend/src/components/TenantSwitcher.tsx:56` - `window.location.reload()`
- 缺少：多个租户中不同用户身份的支持

### 问题3：租户隔离无法演示
**现象**：前端无法看到多租户隔离的实际效果
**根本原因**：
- 后端没有提供查看"用户在不同租户中的身份"的API
- 前端无法显示同一用户在多个租户中的差异

---

## 🔧 改进方案

### 第一阶段：修复登录流程

#### 1.1 支持登录时选择租户

**修改：前端登录流程**

```
原流程：
  用户点击登录 → 重定向到FusionAuth授权页 → 授权后回调 → 存储token

新流程：
  用户点击登录 → 选择租户 → 重定向到租户对应的FusionAuth授权页 → 授权后回调 → 存储token + tenant_id
```

**文件修改**：
1. `frontend/src/routes/Home.tsx` - 登录前显示租户选择器
2. `frontend/src/lib/fusionauth.ts` - 支持租户参数
3. `frontend/src/routes/AuthCallback.tsx` - 记录登录时的租户ID

**实现要点**：
- 在FusionAuth授权URL中添加 `tenantId` 参数
- FusionAuth会在token中包含tenant信息
- 后端从token中提取tenant_id，确保用户被正确分配

#### 1.2 后端支持从token中提取tenant_id

**文件修改**：
- `backend/app/services/fusionauth.py` - JWT解析支持tenant_id
- `backend/app/api/auth.py` - exchange_token从JWT提取tenant_id

**实现要点**：
- FusionAuth的token可能包含customData或其他字段表示tenant
- 若token中无tenant信息，则使用请求头中的tenant_id
- 若请求头也无，才默认使用"default"

---

### 第二阶段：实现真实的租户切换

#### 2.1 前端状态管理

**目标**：用户在不同租户中可能有不同的身份

**修改：`frontend/src/hooks/useAuthStore.ts`**

```typescript
interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  currentTenant: string | null  // 新增：当前租户
  tenantUsers: Map<string, User>  // 新增：用户在各租户中的身份
  
  // 新增方法：切换租户而不刷新页面
  switchTenant(tenantId: string): Promise<void>
}
```

#### 2.2 租户切换逻辑

**目标**：无刷新切换租户，并显示该租户中的用户信息

**流程**：
```
1. 用户选择新租户
2. 前端调用后端 API 获取用户在新租户中的信息
3. 更新 useAuthStore 中的 currentTenant 和 user
4. API 拦截器自动添加新的 X-Tenant-Id 请求头
5. 后续API请求都会基于新租户
```

**新增后端API**：
- `GET /api/auth/me/{tenant_id}` - 获取用户在指定租户中的信息

---

### 第三阶段：添加租户隔离演示

#### 3.1 后端API增强

**新增端点**：

```python
# 获取用户在指定租户中的信息（验证隔离）
GET /api/auth/me/{tenant_id}
  返回: { user: User in this tenant, tenant_id }
  
# 获取指定租户的所有用户（演示隔离效果）
GET /api/tenant/{tenant_id}/users
  返回: { users: [], count }
  验证：只返回该租户的用户，不会返回其他租户的用户
  
# 调试API：显示用户在所有租户中的身份（仅demo用）
GET /api/debug/user-across-tenants
  返回: { 
    user_id, 
    identities: [
      { tenant_id, email, username, ... },
      { tenant_id, email, username, ... }
    ]
  }
```

#### 3.2 前端UI增强

**修改：`frontend/src/components/TenantSwitcher.tsx`**

```typescript
// 显示的信息
- 当前租户
- 用户在当前租户中的身份（email, username等可能不同）
- 用户在所有租户中的身份列表（演示隔离）
- 租户切换时的实时反馈
```

**修改：`frontend/src/routes/Home.tsx`**

```typescript
// 添加多租户信息展示
- 当前用户：[用户ID]
- 当前租户：[租户ID] - [租户名称]
- 租户中的身份：[email@tenant-a.com] / [email@tenant-b.com]
- 数据隔离验证：
  - 用户可见的数据（这个租户中）
  - 用户在其他租户中的数据（演示隔离）
```

---

## 📝 实现步骤

### 步骤1：后端改进（优先级：高）

**1.1 增强token处理**
- [ ] 修改 `backend/app/services/fusionauth.py:verify_token` 支持tenant_id
- [ ] 修改 `backend/app/api/auth.py:exchange_token` 从token中提取tenant_id

**1.2 添加新API**
- [ ] `GET /api/auth/me/{tenant_id}` - 获取用户在指定租户中的信息
- [ ] `GET /api/tenant/{tenant_id}/users` - 获取租户的用户列表
- [ ] `GET /api/debug/user-across-tenants` - 演示用户在所有租户中的身份

**1.3 修复用户服务**
- [ ] 修改 `backend/app/services/user.py:sync_from_fusionauth` 确保tenant_id正确

### 步骤2：前端改进（优先级：高）

**2.1 登录流程改进**
- [ ] 修改 `frontend/src/routes/Home.tsx` - 登录前显示租户选择
- [ ] 修改 `frontend/src/lib/fusionauth.ts` - 支持tenant参数
- [ ] 修改 `frontend/src/routes/AuthCallback.tsx` - 保存tenant_id到auth state

**2.2 状态管理改进**
- [ ] 增强 `frontend/src/hooks/useAuthStore.ts` - 添加currentTenant和switchTenant方法
- [ ] 增强 `frontend/src/hooks/useTenantStore.ts` - 管理用户租户身份映射

**2.3 租户切换改进**
- [ ] 重写 `frontend/src/components/TenantSwitcher.tsx` - 无刷新切换，显示身份差异
- [ ] 修改 `frontend/src/lib/api.ts` - 自动添加X-Tenant-Id请求头

**2.4 UI改进**
- [ ] 改进 `frontend/src/routes/Home.tsx` - 显示当前租户和用户身份
- [ ] 添加多租户信息面板 - 展示隔离效果

### 步骤3：文档和测试（优先级：中）

- [ ] 编写多租户实现说明文档
- [ ] 添加代码注释说明租户隔离逻辑
- [ ] 编写测试指南（如何在FusionAuth配置多租户）
- [ ] 创建演示场景文档

---

## 🎓 实现中的关键概念

### 多租户隔离的三层保障

```
┌─────────────────────────────────────────────────┐
│ 第一层：FusionAuth 租户隔离                      │
│ - 不同租户的用户完全独立                        │
│ - Token中包含租户信息                           │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 第二层：OAuth 凭证隔离                          │
│ - 每个租户有独立的 Client ID/Secret             │
│ - Token 的 audience 与租户匹配                  │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 第三层：数据库查询隔离                          │
│ - 所有查询自动加 WHERE tenant_id = ?            │
│ - 数据库约束保证完整性                          │
└─────────────────────────────────────────────────┘
```

### 核心改进点

1. **登录时确定租户** - 防止用户默认分配
2. **前端记住租户** - 在 useAuthStore 中存储 currentTenant
3. **无刷新切换** - 更新状态而不重新加载页面
4. **演示隔离** - 通过API显示同一用户在不同租户中的差异
5. **API自动化** - 拦截器自动添加租户头

---

## 🧪 验证清单

完成后需要验证：

- [ ] 用户可以在登录前选择租户
- [ ] 用户登录后被正确分配到选定的租户
- [ ] 切换租户不需要重新登录，不丢失认证状态
- [ ] `/api/auth/me` 在不同租户返回不同的用户信息（如果用户在多个租户中）
- [ ] `/api/tenant/{id}/users` 正确过滤租户的用户
- [ ] `/api/debug/user-across-tenants` 显示用户在所有租户中的身份
- [ ] 后端正确验证租户隔离（测试：尝试跨租户访问应该失败）
- [ ] 前端UI清晰展示多租户信息和隔离效果

---

## 📚 参考资源

- FusionAuth Tenant 文档：https://fusionauth.io/docs/get-started/core-concepts/tenants
- OAuth 2.0 Authorization Code Flow：https://tools.ietf.org/html/rfc6749#section-1.3.1
- JWT Claims：https://tools.ietf.org/html/rfc7519#section-4

---

## 📌 实现优先级

| 优先级 | 项目 | 工作量 | 影响度 |
|------|------|------|------|
| P0 | 修复登录时的租户ID识别 | 1h | 很高 |
| P0 | 改进前端登录流程支持租户选择 | 2h | 很高 |
| P1 | 实现无刷新租户切换 | 2h | 高 |
| P1 | 添加租户隔离演示API | 1h | 高 |
| P2 | UI改进和文档 | 2h | 中 |

**预计总工作量**：6-8 小时

---

## 🚀 下一步行动

1. 确认FusionAuth中多个租户是否已配置
2. 确认token中是否包含tenant信息
3. 按优先级实现上述改进
4. 逐步验证每个阶段的功能
