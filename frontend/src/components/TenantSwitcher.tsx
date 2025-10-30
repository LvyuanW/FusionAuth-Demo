import React, { useEffect, useState } from 'react'
import { useTenantStore } from '@/hooks/useTenantStore'
import { useAuthStore } from '@/hooks/useAuthStore'
import { tenantApi } from '@/lib/tenantApi'
import { config } from '@/lib/config'
import { api } from '@/lib/api'
import type { Tenant } from '@/types/tenant'

export const TenantSwitcher: React.FC = () => {
  const { currentTenant, tenants, setCurrentTenant, setTenants, setLoading } = useTenantStore()
  const authStore = useAuthStore()
  const { isAuthenticated, currentTenant: authCurrentTenant, switchTenant, user } = authStore
  const [error, setError] = useState<string | null>(null)
  const [userIdentities, setUserIdentities] = useState<any[]>([])  // 多租户：演示用户身份
  const [tenantApplications, setTenantApplications] = useState<any[]>([])  // 多租户：租户的Applications
  const [userGroups, setUserGroups] = useState<string[]>([])  // 多租户：用户所属Groups

  // 如果未启用多租户或用户未认证，不显示组件
  if (!config.enableMultiTenant || !isAuthenticated) {
    return null
  }

  useEffect(() => {
    // 只在用户认证后才加载租户
    if (isAuthenticated) {
      loadTenants()
      loadUserIdentities()  // 多租户：加载用户身份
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
      
      // 多租户：不需要网络调用，直接更新状态
      setCurrentTenant(tenant)
      switchTenant(tenant.id)
      
      // 多租户：加载用户在新租户中的身份
      await loadUserIdentities()
      // 多租户：加载租户的Applications
      await loadTenantApplications(tenant.id)
      // 多租户：加载用户的Groups
      await loadUserGroups()
    } catch (err: any) {
      setError(err.message || '切换租户失败')
      console.error('Failed to switch tenant:', err)
    }
  }
  
  // 多租户：加载用户在所有租户中的身份（演示隔离）
  const loadUserIdentities = async () => {
    try {
      const response = await api.get('/api/auth/debug/identities')
      setUserIdentities(response.data.identities || [])
    } catch (err: any) {
      console.warn('Failed to load user identities:', err.message)
      // 不是错误，仅是演示数据
    }
  }

  // 多租户：加载租户的Applications
  const loadTenantApplications = async (tenantId: string) => {
    try {
      const response = await tenantApi.getApplications(tenantId)
      setTenantApplications(response.applications || [])
    } catch (err: any) {
      console.warn('Failed to load applications:', err.message)
      setTenantApplications([])
    }
  }
  
  // 多租户：加载用户的Groups
  const loadUserGroups = async () => {
    try {
      const response = await api.get('/api/auth/me/groups')
      const groups = response.data.groups || []
      setUserGroups(Array.isArray(groups) ? groups : [])
    } catch (err: any) {
      console.warn('Failed to load user groups:', err.message)
      setUserGroups([])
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
      padding: '15px', 
      border: '2px solid #0066cc', 
      borderRadius: '8px', 
      marginBottom: '20px',
      backgroundColor: '#f0f8ff'
    }}>
      <h3 style={{ margin: '0 0 15px 0', fontSize: '14px', color: '#0066cc' }}>🏢 多租户管理与隔离演示</h3>
      
      {error && (
        <div style={{ color: 'red', fontSize: '12px', marginBottom: '10px', padding: '8px', backgroundColor: '#ffe0e0', borderRadius: '4px' }}>
          ⚠️ 错误: {error}
        </div>
      )}
      
      {/* 当前租户显示 */}
      <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: 'white', borderRadius: '4px', border: '1px solid #e0e0e0' }}>
        <div style={{ marginBottom: '8px' }}>
          <strong style={{ color: '#0066cc' }}>📍 当前租户:</strong> 
          <span style={{ marginLeft: '8px', fontSize: '14px', fontWeight: 'bold', color: '#d9534f' }}>
            {authCurrentTenant || '未知'}
          </span>
          {user && (
            <span style={{ fontSize: '12px', color: '#666', marginLeft: '10px' }}>
              (用户: {user.email})
            </span>
          )}
        </div>
      </div>
      
      {/* 租户切换器 */}
      <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: 'white', borderRadius: '4px', border: '1px solid #e0e0e0' }}>
        <label style={{ fontSize: '12px', display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>🔄 切换租户（无刷新）:</label>
        <select 
          value={currentTenant?.id || authCurrentTenant || ''} 
          onChange={(e) => {
            const tenant = tenants.find(t => t.id === e.target.value)
            if (tenant) handleTenantSwitch(tenant)
          }}
          style={{ width: '100%', padding: '6px', fontSize: '12px' }}
        >
          <option value="">请选择租户...</option>
          {tenants.map(tenant => (
            <option key={tenant.id} value={tenant.id}>
              {tenant.name} ({tenant.id})
            </option>
          ))}
        </select>
      </div>
      
      {/* Applications 信息板 */}
      {tenantApplications.length > 0 && (
        <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: '#f0f8ff', borderRadius: '4px', border: '1px solid #87ceeb' }}>
          <div style={{ marginBottom: '8px', fontWeight: 'bold', fontSize: '12px', color: '#0066cc' }}>💼 Applications</div>
          <div>
            {tenantApplications.map((app, idx) => (
              <div key={idx} style={{
                marginBottom: '4px',
                padding: '6px',
                backgroundColor: 'white',
                border: '1px solid #e0e0e0',
                borderRadius: '3px',
                fontSize: '11px'
              }}>
                <span style={{ fontWeight: 'bold', color: '#0066cc' }}>{app.name}</span>
                {app.clientId && <span style={{ marginLeft: '8px', fontSize: '10px', color: '#999' }}>ID: {app.clientId.substring(0, 8)}...</span>}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* 多租户隔离演示 */}
      {userIdentities.length > 0 && (
        <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: '#f9f9f9', borderRadius: '4px', border: '1px solid #ddd' }}>
          <div style={{ marginBottom: '8px', fontWeight: 'bold', fontSize: '12px', color: '#0066cc' }}>🔐 多租户隔离演示</div>
          <div style={{ fontSize: '11px', color: '#666', marginBottom: '8px' }}>
            <strong>👥 同一用户在不同租户中的身份:</strong>
          </div>
          <div>
            {userIdentities.map((identity, idx) => (
              <div key={idx} style={{
                marginBottom: '6px',
                padding: '6px',
                backgroundColor: authCurrentTenant === identity.tenant_id ? '#fff3cd' : 'white',
                border: authCurrentTenant === identity.tenant_id ? '1px solid #ffc107' : '1px solid #e0e0e0',
                borderRadius: '3px',
                fontSize: '11px'
              }}>
                <span style={{ fontWeight: 'bold', color: '#0066cc' }}>{identity.tenant_id}</span>
                <span style={{ marginLeft: '8px', color: '#666' }}>📧 {identity.email}</span>
                {authCurrentTenant === identity.tenant_id && <span style={{ marginLeft: '8px', color: '#28a745' }}>✅ 当前租户</span>}
              </div>
            ))}
          </div>
          <div style={{ fontSize: '10px', color: '#666', marginTop: '6px' }}>
            💡 这证明了多租户隔离：同一用户ID在不同租户中有不同记录
          </div>
        </div>
      )}
      
      {/* 操作按钮 */}
      <div style={{ marginBottom: '10px' }}>
        <button 
          onClick={loadUserIdentities}
          style={{ 
            padding: '6px 10px', 
            fontSize: '11px', 
            marginRight: '8px',
            backgroundColor: '#5cb85c',
            color: 'white',
            border: 'none',
            borderRadius: '3px',
            cursor: 'pointer'
          }}
        >
          🔍 刷新隔离演示
        </button>
        
        <button 
          onClick={loadTenants}
          style={{ 
            padding: '6px 10px', 
            fontSize: '11px',
            backgroundColor: '#5bc0de',
            color: 'white',
            border: 'none',
            borderRadius: '3px',
            cursor: 'pointer'
          }}
        >
          🔄 刷新租户列表
        </button>
      </div>
      
      {/* 状态信息 */}
      <div style={{ fontSize: '11px', color: '#666', padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '3px' }}>
        📊 租户总数: <strong>{tenants.length}</strong> | 多租户状态: <strong>{config.enableMultiTenant ? '✅ 已启用' : '❌ 已禁用'}</strong>
      </div>
    </div>
  )
}