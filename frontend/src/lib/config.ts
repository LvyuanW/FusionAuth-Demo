export const config = {
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  fusionAuthUrl: import.meta.env.VITE_FUSIONAUTH_URL || 'http://localhost:9011',
  clientId: import.meta.env.VITE_FUSIONAUTH_CLIENT_ID || '',
  redirectUri: import.meta.env.VITE_FUSIONAUTH_REDIRECT_URI || 'http://localhost:3000/auth/callback',
  
  // 多租户配置
  enableMultiTenant: import.meta.env.VITE_ENABLE_MULTI_TENANT === 'true',
  defaultTenantId: import.meta.env.VITE_DEFAULT_TENANT_ID || '',
  tenantHeaderName: import.meta.env.VITE_TENANT_HEADER_NAME || 'X-Tenant-Id',
}
