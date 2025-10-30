import { useAuthStore } from '@/hooks/useAuthStore'

export default function App3Welcome() {
  const { user, logout } = useAuthStore()

  return (
    <div className="card">
      <h1 style={{ marginBottom: '30px', color: '#2e7d32' }}>📊 应用3 - 数据分析平台</h1>

      {user && (
        <div style={{ background: '#e8f5e9', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
          <div className="info-row">
            <span className="label">👤 用户:</span>
            <span className="value">{user?.username || user?.email || '-'}</span>
          </div>
          <div className="info-row">
            <span className="label">📧 邮箱:</span>
            <span className="value">{user?.email || '-'}</span>
          </div>
        </div>
      )}

      <div style={{ background: '#f5f5f5', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
        <p>💡 这是应用3 - 数据分析平台</p>
        <p>展示多应用架构：同一用户可以访问不同应用</p>
      </div>

      <button className="btn btn-danger" onClick={logout} style={{ width: '100%' }}>
        登出
      </button>
    </div>
  )
}
