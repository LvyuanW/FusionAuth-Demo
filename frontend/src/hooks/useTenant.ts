import { useState, useEffect } from 'react'
import { api } from '../lib/api'

export interface Tenant {
  id: string
  name: string
  issuer?: string
  data?: Record<string, any>
}

export const useTenant = () => {
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null)
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 获取当前租户信息
  const getCurrentTenant = async () => {
    try {
      setLoading(true)
      const response = await api.get('/api/tenant/current')
      setCurrentTenant(response.data.tenant)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to get current tenant')
    } finally {
      setLoading(false)
    }
  }

  // 获取所有租户列表
  const getTenants = async () => {
    try {
      setLoading(true)
      const response = await api.get('/api/tenant/list')
      setTenants(response.data.tenants)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to get tenants')
    } finally {
      setLoading(false)
    }
  }

  // 切换租户
  const switchTenant = (tenantId: string) => {
    // 设置租户ID到请求头
    api.defaults.headers.common[import.meta.env.VITE_TENANT_HEADER_NAME || 'X-Tenant-Id'] = tenantId
    
    // 保存到localStorage
    localStorage.setItem('currentTenantId', tenantId)
    
    // 重新获取当前租户信息
    getCurrentTenant()
  }

  // 初始化租户上下文
  useEffect(() => {
    const savedTenantId = localStorage.getItem('currentTenantId')
    if (savedTenantId) {
      switchTenant(savedTenantId)
    } else if (import.meta.env.VITE_DEFAULT_TENANT_ID) {
      switchTenant(import.meta.env.VITE_DEFAULT_TENANT_ID)
    }
  }, [])

  return {
    currentTenant,
    tenants,
    loading,
    error,
    getCurrentTenant,
    getTenants,
    switchTenant,
    setError
  }
}