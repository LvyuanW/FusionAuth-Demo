import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'

interface TenantApp {
  id: string
  name: string
  tenant_id: string
  app_id: string
  app_name: string
}

export default function AppSelector() {
  const navigate = useNavigate()
  const [apps, setApps] = useState<TenantApp[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadApps = async () => {
      try {
        setLoading(true)
        const response = await api.get('/api/tenant/available')
        const allApps = response.data.tenants || []
        setApps(allApps)
      } catch (err) {
        console.error('Failed to load apps:', err)
        setError('无法加载应用列表')
      } finally {
        setLoading(false)
      }
    }

    loadApps()
  }, [])

  const handleAppSelect = async (app: TenantApp) => {
    try {
      // 调用后端获取登录 URL
      const response = await api.get('/api/auth/get-login-url', {
        params: {
          tenant_id: app.tenant_id,
          app_id: app.app_id
        }
      })

      const { login_url } = response.data
      // 重定向到 FusionAuth 登录
      window.location.href = login_url
    } catch (err) {
      console.error('Failed to get login URL:', err)
      setError('登录失败')
    }
  }

  if (loading) {
    return (
      <div className="card">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>🔄 加载应用中...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <h1>❌ 错误</h1>
        <p style={{ color: 'red' }}>{error}</p>
      </div>
    )
  }

  return (
    <div className="card">
      <h1 style={{ marginBottom: '30px' }}>🚀 选择要登录的应用</h1>
      
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '20px'
      }}>
        {apps.map(app => (
          <div
            key={app.id}
            style={{
              border: '2px solid #e0e0e0',
              borderRadius: '8px',
              padding: '20px',
              cursor: 'pointer',
              transition: 'all 0.3s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#0066cc'
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 102, 204, 0.1)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#e0e0e0'
              e.currentTarget.style.boxShadow = 'none'
            }}
            onClick={() => handleAppSelect(app)}
          >
            <h3 style={{ margin: '0 0 10px 0', color: '#0066cc' }}>
              {app.app_name}
            </h3>
            <p style={{ margin: '0 0 10px 0', fontSize: '12px', color: '#666' }}>
              🏢 {app.name.split(' - ')[0]}
            </p>
            <button
              style={{
                width: '100%',
                padding: '10px',
                backgroundColor: '#0066cc',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
              onClick={() => handleAppSelect(app)}
            >
              登录
            </button>
          </div>
        ))}
      </div>

      {apps.length === 0 && (
        <div style={{ textAlign: 'center', color: '#666' }}>
          暂无可用的应用
        </div>
      )}
    </div>
  )
}
