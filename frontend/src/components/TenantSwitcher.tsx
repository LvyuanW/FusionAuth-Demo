import React, { useEffect, useState } from 'react'
import { useTenantStore } from '@/hooks/useTenantStore'
import { useAuthStore } from '@/hooks/useAuthStore'
import { tenantApi } from '@/lib/tenantApi'
import { config } from '@/lib/config'
import type { Tenant } from '@/types/tenant'

export const TenantSwitcher: React.FC = () => {
  const { currentTenant, tenants, setCurrentTenant, setTenants, setLoading } = useTenantStore()
  const { isAuthenticated } = useAuthStore()
  const [error, setError] = useState<string | null>(null)

  // 如果未启用多租户或用户未认证，不显示组件
  if (!config.enableMultiTenant || !isAuthenticated) {
    return null
  }

  useEffect(() => {
    // 只在用户认证后才加载租户
    if (isAuthenticated) {
      loadTenants()
    }
  }, [isAuthenticated])

  const loadTenants = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // 获取租户列表
      const response = await tenantApi.getTenants()
      setTenants(response.tenants)
      
      // 如果没有当前租户，设置默认租户
      if (!currentTenant && response.tenants.length > 0) {
        const defaultTenant = response.tenants.find(t => t.id === config.defaultTenantId) || response.tenants[0]
        setCurrentTenant(defaultTenant)
      }
    } catch (err: any) {
      setError(err.message || '加载租户列表失败')
      console.error('Failed to load tenants:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleTenantSwitch = async (tenant: Tenant) => {
    try {
      setError(null)
      
      // 切换租户
      await tenantApi.switchTenant({ tenant_id: tenant.id })
      setCurrentTenant(tenant)
      
      // 刷新页面以应用新的租户上下文
      window.location.reload()
    } catch (err: any) {
      setError(err.message || '切换租户失败')
      console.error('Failed to switch tenant:', err)
    }
  }

  const syncTenants = async () => {
    try {
      setLoading(true)
      setError(null)
      
      await tenantApi.syncTenants()
      await loadTenants() // 重新加载租户列表
    } catch (err: any) {
      setError(err.message || '同步租户失败')
      console.error('Failed to sync tenants:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ 
      padding: '10px', 
      border: '1px solid #ddd', 
      borderRadius: '4px', 
      marginBottom: '20px',
      backgroundColor: '#f9f9f9'
    }}>
      <h3 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>多租户管理</h3>
      
      {error && (
        <div style={{ color: 'red', fontSize: '12px', marginBottom: '10px' }}>
          错误: {error}
        </div>
      )}
      
      <div style={{ marginBottom: '10px' }}>
        <strong>当前租户:</strong> {currentTenant ? currentTenant.name : '未选择'}
        {currentTenant && (
          <span style={{ fontSize: '12px', color: '#666', marginLeft: '10px' }}>
            (ID: {currentTenant.id})
          </span>
        )}
      </div>
      
      <div style={{ marginBottom: '10px' }}>
        <label style={{ fontSize: '12px', marginRight: '10px' }}>切换租户:</label>
        <select 
          value={currentTenant?.id || ''} 
          onChange={(e) => {
            const tenant = tenants.find(t => t.id === e.target.value)
            if (tenant) handleTenantSwitch(tenant)
          }}
          style={{ padding: '4px', fontSize: '12px' }}
        >
          <option value="">请选择租户</option>
          {tenants.map(tenant => (
            <option key={tenant.id} value={tenant.id}>
              {tenant.name} ({tenant.id})
            </option>
          ))}
        </select>
      </div>
      
      <div>
        <button 
          onClick={syncTenants}
          style={{ 
            padding: '4px 8px', 
            fontSize: '12px', 
            marginRight: '10px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '3px',
            cursor: 'pointer'
          }}
        >
          同步租户
        </button>
        
        <button 
          onClick={loadTenants}
          style={{ 
            padding: '4px 8px', 
            fontSize: '12px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '3px',
            cursor: 'pointer'
          }}
        >
          刷新列表
        </button>
      </div>
      
      <div style={{ fontSize: '11px', color: '#666', marginTop: '10px' }}>
        租户总数: {tenants.length} | 
        多租户状态: {config.enableMultiTenant ? '已启用' : '已禁用'}
      </div>
    </div>
  )
}