import { config } from './config'

export const fusionauth = {
  /**
   * 跳转到 FusionAuth 登录页
   */
  login: () => {
    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      scope: 'openid email profile offline_access',
    })

    window.location.href = `${config.fusionAuthUrl}/oauth2/authorize?${params}`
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
