import { useState, useEffect } from 'react'
import { useAuthStore } from '../hooks/useAuthStore'
import { fusionauth } from '../lib/fusionauth'
import { api } from '../lib/api'
import { TenantSwitcher } from '../components/TenantSwitcher'

// 多租户：实时加载用户Groups
const useUserGroups = () => {
  const [groups, setGroups] = useState<string[]>([])
  
  const loadGroups = async () => {
    try {
      const response = await api.get('/api/auth/me/groups')
      const groupsData = response.data.groups || []
      setGroups(Array.isArray(groupsData) ? groupsData : [])
    } catch (err) {
      console.warn('Failed to load groups:', err)
    }
  }
  
  return { groups, loadGroups }
}

export default function Home() {
  const authStore = useAuthStore()
  const { isAuthenticated, user, clearAuth, currentTenant } = authStore
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [apiResponse, setApiResponse] = useState<any>(null)
  
  // 多租户：加载用户的Groups
  const { groups, loadGroups } = useUserGroups()
  // 多租户：登录前的租户选择
  const [selectedTenant, setSelectedTenant] = useState<string>('default')
  // 多租户：从后端动态获取真实的租户列表
  const [availableTenants, setAvailableTenants] = useState<Array<{id: string; name: string}>>([])
  const [loadingTenants, setLoadingTenants] = useState(true)

  // 多租户：从后端加载租户列表
  useEffect(() => {
    const loadTenants = async () => {
      try {
        console.log('🔄 Loading available tenants...')
        setLoadingTenants(true)
        const response = await api.get('/api/tenant/available')
        console.log('API Response:', response.data)
        const tenants = response.data.tenants || []
        console.log(`✅ Loaded ${tenants.length} tenants:`, tenants)
        setAvailableTenants(tenants)
        // 设置第一个租户为默认值
        if (tenants.length > 0) {
          console.log(`Setting default tenant to: ${tenants[0].id}`)
          setSelectedTenant(tenants[0].id)
        } else {
          console.warn('⚠️ No tenants returned from API')
        }
      } catch (err) {
        console.error('⚠️ Error loading tenants:', err)
        // 如果失败，使用默认值
        console.warn('⚠️ Falling back to default tenant')
        setAvailableTenants([{ id: 'default', name: '默认租户' }])
      } finally {
        setLoadingTenants(false)
      }
    }
    
    loadTenants()
  }, [])

  // 确保从 localStorage 加载状态且加载用户Groups
  useEffect(() => {
    console.log('Home component mounted')
    console.log('isAuthenticated:', isAuthenticated)
    console.log('user:', user)
    console.log('localStorage auth-storage:', localStorage.getItem('auth-storage'))
    
    // 多租户：当用户已认证时，加载Groups
    if (isAuthenticated) {
      loadGroups()
    }
  }, [isAuthenticated])

  // 调试：检查认证状态
  console.log('Home render - isAuthenticated:', isAuthenticated)
  console.log('Home render - user:', user)

  const handleLogout = () => {
    clearAuth()
    fusionauth.logout()
  }

  const testApi = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get('/api/auth/me')
      setApiResponse(response.data)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'API request failed')
    } finally {
      setLoading(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="card">
        <h1 style={{ marginBottom: '10px' }}>🔐 FusionAuth Demo</h1>
        <p style={{ color: '#666', marginBottom: '30px', fontSize: '14px' }}>
          React + FastAPI + PostgreSQL
        </p>

        {error && <div className="error">{error}</div>}

        {/* 多租户：登录前显示租户选择器 */}
        <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f9f9f9', borderRadius: '8px', border: '1px solid #e0e0e0' }}>
          <h3 style={{ marginTop: 0, marginBottom: '10px', fontSize: '14px' }}>📋 选择租户登录</h3>
          <p style={{ color: '#666', fontSize: '12px', marginBottom: '10px' }}>
            多租户演示：从 FusionAuth 加载真实的租户列表
          </p>
          {loadingTenants ? (
            <div style={{ color: '#666', fontSize: '12px', padding: '8px' }}>🔄 加载租户中...</div>
          ) : availableTenants.length > 0 ? (
            <>
              <select 
                value={selectedTenant} 
                onChange={(e) => setSelectedTenant(e.target.value)}
                style={{ width: '100%', padding: '8px', marginBottom: '10px', fontSize: '14px' }}
              >
                {availableTenants.map(tenant => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name} ({tenant.id})
                  </option>
                ))}
              </select>
              <div style={{ fontSize: '11px', color: '#999', padding: '8px', backgroundColor: '#fff', borderRadius: '4px', border: '1px solid #e0e0e0' }}>
                🔍 已加载 {availableTenants.length} 个租户
              </div>
            </>
          ) : (
            <div style={{ color: '#d9534f', fontSize: '12px', padding: '8px' }}>❌ 暂无可用租户</div>
          )}
        </div>

        <p style={{ marginBottom: '20px' }}>
          点击下方按钮使用选定的租户登录 FusionAuth
        </p>

        {/* 多租户：传递selectedTenant给login函数 */}
        <button className="btn btn-primary" onClick={() => fusionauth.login(selectedTenant)} disabled={loadingTenants}>
          以 {selectedTenant} 租户登录
        </button>
      </div>
    )
  }

  return (
    <div className="card">
      <h1 style={{ marginBottom: '30px' }}>👋 Welcome!</h1>

      {error && <div className="error">{error}</div>}

      {/* 多租户切换器 */}
      <TenantSwitcher />

      <div style={{ background: '#f8f9fa', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
        <div className="info-row">
          <span className="label">User ID:</span>
          <span className="value">{user?.id || '-'}</span>
        </div>
        <div className="info-row">
          <span className="label">Email:</span>
          <span className="value">{user?.email || '-'}</span>
        </div>
        <div className="info-row">
          <span className="label">Username:</span>
          <span className="value">{user?.username || '-'}</span>
        </div>
        <div className="info-row">
          <span className="label">Email Verified:</span>
          <span className="value">{user?.email_verified ? '✅ Yes' : '❌ No'}</span>
        </div>
        {/* 多租户：显示当前租户 */}
        <div className="info-row">
          <span className="label">Current Tenant:</span>
          <span className="value" style={{ color: '#0066cc', fontWeight: 'bold' }}>
            {currentTenant || 'unknown'}
          </span>
        </div>
        {/* 多租户：显示用户的Groups */}
        {groups && groups.length > 0 && (
          <div className="info-row">
            <span className="label">Groups:</span>
            <span className="value" style={{ color: '#28a745' }}>
              {groups.join(', ')}
            </span>
          </div>
        )}
        <div style={{ fontSize: '12px', color: '#666', marginTop: '10px' }}>
          💡 多租户提示：同一用户在不同租户中会有不同的身份和数据隔离
        </div>
      </div>

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading...</p>
        </div>
      )}

      <button className="btn btn-success" onClick={testApi} disabled={loading}>
        Test API Request
      </button>

      <button className="btn btn-danger" onClick={handleLogout}>
        Logout
      </button>

      {apiResponse && (
        <div>
          <h3 style={{ marginTop: '20px', marginBottom: '10px' }}>API Response:</h3>
          <pre>{JSON.stringify(apiResponse, null, 2)}</pre>
        </div>
      )}
    </div>
  )
}