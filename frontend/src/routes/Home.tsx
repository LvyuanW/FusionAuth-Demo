import { useState, useEffect } from 'react'
import { useAuthStore } from '../hooks/useAuthStore'
import { fusionauth } from '../lib/fusionauth'
import { api } from '../lib/api'
import { TenantSwitcher } from '../components/TenantSwitcher'

export default function Home() {
  const authStore = useAuthStore()
  const { isAuthenticated, user, clearAuth } = authStore
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [apiResponse, setApiResponse] = useState<any>(null)

  // 确保从 localStorage 加载状态
  useEffect(() => {
    console.log('Home component mounted')
    console.log('isAuthenticated:', isAuthenticated)
    console.log('user:', user)
    console.log('localStorage auth-storage:', localStorage.getItem('auth-storage'))
  }, [])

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

        <p style={{ marginBottom: '20px' }}>
          Click the button below to login with FusionAuth
        </p>

        <button className="btn btn-primary" onClick={fusionauth.login}>
          Login with FusionAuth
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