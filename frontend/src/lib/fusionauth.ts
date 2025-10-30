import { config } from './config'
import { api } from './api'

export const fusionauth = {
  /**
   * 跳转到 FusionAuth 登录页
   * 支持多租户：由后端根据租户认执获取安全的登录 URL
   */
  login: async (selectionId?: string) => {
    try {
      // selectionId 格式: "tenant_id:app_id"
      if (!selectionId || !selectionId.includes(':')) {
        alert('请选择租户和应用')
        return
      }
      
      const [tenant_id, app_id] = selectionId.split(':', 2)
      
      // 调用后端获取登录 URL
      const response = await api.get('/api/auth/get-login-url', {
        params: {
          tenant_id,
          app_id
        }
      })
      
      const { login_url } = response.data
      console.log(`🔄 Redirecting to login URL for ${selectionId}`, login_url)
      
      // 转离到 FusionAuth 登录页
      window.location.href = login_url
    } catch (error) {
      console.error('⚠️ Failed to get login URL:', error)
      alert('登录 URL 获取失败')
    }
  },

  /**
   * 登出
   */
  logout: () => {
    console.trace('fusionauth.logout called - Stack trace:')
    // 清除本地存储
    localStorage.clear()
    
    // 直接跳转到首页，不调用 FusionAuth 登出接口
    window.location.href = '/'
  },
}
