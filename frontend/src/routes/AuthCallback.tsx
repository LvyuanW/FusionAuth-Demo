import React, { useEffect, useState, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { useAuthStore } from '@/hooks/useAuthStore'

interface User {
  id: string
  email: string
  username?: string
  first_name?: string
  last_name?: string
}

const AuthCallback: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [localError, setLocalError] = useState<string>('')
  const [isProcessing, setIsProcessing] = useState(false)
  const hasProcessed = useRef(false)

  useEffect(() => {
    // 防止重复处理
    if (hasProcessed.current) {
      console.log('🔄 Already processed, skipping...')
      return
    }
    
    console.log('AuthCallback useEffect triggered')

    const urlParams = new URLSearchParams(location.search)
    const code = urlParams.get('code')
    const state = urlParams.get('state')  // 租户 key
    const userState = urlParams.get('userState')  // 用户状态
    const error = urlParams.get('error')

    // 处理 OAuth 错误
    if (error) {
      setLocalError(`Authentication failed: ${error}`)
      return
    }
    
    // 检查用户是否注册到该应用
    if (userState === 'AuthenticatedNotRegistered') {
      setLocalError('您没有访问该应用的权限。请联系管理员将您添加到该应用。')
      return
    }

    // 检查是否有授权码
    if (!code) {
      setLocalError('No authorization code received')
      return
    }

    // 检查授权码是否已经被处理过（防止重复使用）
    const processedCodes = JSON.parse(localStorage.getItem('processedAuthCodes') || '[]')
    if (processedCodes.includes(code)) {
      console.log('🔄 Code already processed, skipping...')
      setLocalError('This authorization code has already been used')
      return
    }

    // 标记为已处理
    hasProcessed.current = true
    
    // 开始处理授权码
    handleAuthCallback(code, state || undefined)
  }, [location.search])

  const handleAuthCallback = async (code: string, state?: string) => {
    try {
      console.log('🔄 Starting token exchange with code:', code)
      console.log('🎯 State (tenant_id:app_id):', state)
      
      setIsProcessing(true)
      
      // 1. 用授权码交换 token（传递 state）
      const tokenResponse = await api.post('/api/auth/exchange-token', { 
        code,
        tenant_key: state  // state 包含 tenant_id:app_id
      })
      const { access_token, refresh_token } = tokenResponse.data
      
console.log('✅ Token exchange successful')
      
      // 将授权码标记为已处理
      const processedCodes = JSON.parse(localStorage.getItem('processedAuthCodes') || '[]')
      processedCodes.push(code)
      localStorage.setItem('processedAuthCodes', JSON.stringify(processedCodes))
      
      // 2. 获取用户信息（使用原生 fetch 避免拦截器干扰）
      const userResponse = await fetch('http://localhost:8000/api/auth/me', {
        headers: {
          Authorization: `Bearer ${access_token}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!userResponse.ok) {
        throw new Error(`Failed to get user info: ${userResponse.status}`)
      }
      
      const userData = await userResponse.json()
      console.log('✅ User info retrieved:', userData)
      console.log('✅ Authentication completed successfully')
      
      // 3. 手动保存到 localStorage（立即生效）
      const appId = tokenResponse.data.app_id
      const appName = tokenResponse.data.app_name
      const redirectUrl = tokenResponse.data.redirect_url || '/'
      
      const authState = {
        state: {
          user: userData,
          accessToken: access_token,
          refreshToken: refresh_token || null,
          isAuthenticated: true,
          currentTenant: tokenResponse.data.tenant_id || 'default',
          currentApp: appId
        },
        version: 0
      }
      localStorage.setItem('auth-storage', JSON.stringify(authState))
      console.log('Auth state saved to localStorage')
      console.log('App ID:', appId)
      console.log('App Name:', appName)
      console.log('Redirect URL:', redirectUrl)
      
      // 4. 使用后端返回的重定向URL
      console.log(`Redirecting to ${redirectUrl} in 2 seconds...`)
      await new Promise(resolve => setTimeout(resolve, 2000))
      console.log(`Redirecting to ${redirectUrl} NOW...`)
      window.location.href = redirectUrl
      
    } catch (err: any) {
      console.error('❌ Authentication failed:', err)
      
      const errorMessage = err.response?.data?.detail || 'Authentication failed'
      setLocalError(errorMessage)
    } finally {
      setIsProcessing(false)
    }
  }

  // 渲染加载状态或错误
  if (localError) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        flexDirection: 'column'
      }}>
        <h2>❌ Authentication Failed</h2>
        <p style={{ color: 'red' }}>{localError}</p>
        <button onClick={() => navigate('/')}>
          Return to Home
        </button>
      </div>
    )
  }

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      flexDirection: 'column'
    }}>
      <h2>🔄 Processing Authentication...</h2>
      <p>Please wait while we complete your login.</p>
    </div>
  )
}

export default AuthCallback