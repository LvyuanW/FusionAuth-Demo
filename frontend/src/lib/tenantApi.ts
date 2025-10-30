import { api } from './api'
import type { Tenant, TenantListResponse, TenantSwitchRequest } from '@/types/tenant'

export const tenantApi = {
  // 获取所有租户列表
  async getTenants(): Promise<TenantListResponse> {
    const response = await api.get<TenantListResponse>('/api/tenant/list')
    return response.data
  },
  
  // 获取租户的Applications
  async getApplications(tenantId: string): Promise<{applications: any[]}> {
    const response = await api.get(`/api/tenant/${tenantId}/applications`)
    return response.data
  },

  // 获取当前租户信息
  async getCurrentTenant(): Promise<Tenant> {
    const response = await api.get<Tenant>('/api/tenant/current')
    return response.data
  },

  // 获取指定租户信息
  async getTenant(tenantId: string): Promise<Tenant> {
    const response = await api.get<Tenant>(`/api/tenant/${tenantId}`)
    return response.data
  },

  // 从FusionAuth同步租户
  async syncTenants(): Promise<{ message: string; count: number }> {
    const response = await api.post<{ message: string; count: number }>('/api/tenant/sync')
    return response.data
  },

  // 切换租户（通过设置请求头）
  async switchTenant(request: TenantSwitchRequest): Promise<{ message: string }> {
    const response = await api.post<{ message: string }>('/api/tenant/switch', request)
    return response.data
  }
}