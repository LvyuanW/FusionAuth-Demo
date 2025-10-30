import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/hooks/useAuthStore'
import { api } from '@/lib/api'

interface AppGuardProps {
  children: React.ReactNode
  requiredAppId?: string  // 可选：需要的 app_id
  tenantId?: string  // 可选：租户 ID
}

/**
 * 应用路由守卫
 * 验证用户是否有权限访问当前应用
 * 如果没有，跳转到该应用的登录页面
 */
export default function AppGuard({ children, requiredAppId, tenantId = 'aef82215-6a0e-97dc-1d95-edab6aee7b2c' }: AppGuardProps) {
  const navigate = useNavigate()
  const { isAuthenticated, accessToken } = useAuthStore()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    const checkAuthorization = async () => {
      // 1. 检查是否已登录
      if (!isAuthenticated || !accessToken) {
        console.log('❌ Not authenticated, redirecting to login')
        // 跳转到该应用的登录页面
        if (requiredAppId && tenantId) {
          await redirectToAppLogin(tenantId, requiredAppId)
        } else {
          navigate('/')
        }
        return
      }

      // 2. 解析 token 中的 applicationId
      try {
        const tokenPayload = JSON.parse(atob(accessToken.split('.')[1]))
        const tokenAppId = tokenPayload.applicationId || tokenPayload.aud
        
        console.log('🔐 Token app_id:', tokenAppId)
        console.log('🎯 Required app_id:', requiredAppId)

        // 3. 如果指定了 requiredAppId，验证是否匹配
        if (requiredAppId && tokenAppId !== requiredAppId) {
          console.log('❌ User logged in to different app, redirecting to correct login')
          // 跳转到正确应用的登录页面
          await redirectToAppLogin(tenantId, requiredAppId)
          return
        }

        // 授权通过
        setIsAuthorized(true)
      } catch (error) {
        console.error('❌ Failed to parse token:', error)
        if (requiredAppId) {
          const tenantId = await getTenantIdForApp(requiredAppId)
          if (tenantId) {
            await redirectToAppLogin(tenantId, requiredAppId)
          } else {
            navigate('/')
          }
        } else {
          navigate('/')
        }
      } finally {
        setIsChecking(false)
      }
    }

    checkAuthorization()
  }, [isAuthenticated, accessToken, requiredAppId, navigate])

  // 从后端 API 获取应用所属的租户 ID
  const getTenantIdForApp = async (appId: string): Promise<string | null> => {
    try {
      const response = await api.get('/api/tenant/available')
      const apps = response.data.tenants || []
      const app = apps.find((a: any) => a.app_id === appId)
      return app?.tenant_id || null
    } catch (error) {
      console.error('❌ Failed to get tenant ID:', error)
      return null
    }
  }

  const redirectToAppLogin = async (tenantId: string, appId: string) => {
    try {
      const response = await api.get('/api/auth/get-login-url', {
        params: { tenant_id: tenantId, app_id: appId }
      })
      window.location.href = response.data.login_url
    } catch (error) {
      console.error('❌ Failed to get login URL:', error)
      navigate('/')
    }
  }

  if (isChecking) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <p>🔐 验证权限中...</p>
      </div>
    )
  }

  if (!isAuthorized) {
    return null
  }

  return <>{children}</>
}
