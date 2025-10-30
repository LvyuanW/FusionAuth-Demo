export interface User {
  id: string
  email: string
  username?: string
  first_name?: string
  last_name?: string
  email_verified: boolean
}

export interface TokenResponse {
  access_token: string
  refresh_token?: string
  token_type: string
  expires_in: number
  tenant_id?: string  // 多租户：返回租户ID
}

export interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  currentTenant: string | null  // 多租户：当前租户
  // 多租户：设置认证状态
  setAuth: (user: User, accessToken: string, refreshToken?: string, tenantId?: string) => void
  // 多租户：切换租户
  switchTenant: (tenantId: string) => void
  clearAuth: () => void
  logout: () => void
}
