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
    const error = urlParams.get('error')

    // 处理 OAuth 错误
    if (error) {
      setLocalError(`Authentication failed: ${error}`)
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
    handleAuthCallback(code)
  }, [location.search])

  const handleAuthCallback = async (code: string) => {
    try {
      console.log('🔄 Starting token exchange with code:', code)
      
      setIsProcessing(true)
      
      // 1. 用授权码交换 token
      const tokenResponse = await api.post('/api/auth/exchange-token', { code })
      const { access_token, refresh_token } = tokenResponse.data
      
console.log('✅ Token exchange successful')
      
      // 将授权码标记为已处理
      const processedCodes = JSON.parse(localStorage.getItem('processedAuthCodes') || '[]')
      processedCodes.push(code)
      localStorage.setItem('processedAuthCodes', JSON.stringify(processedCodes))
      
      // 2. 获取用户信息（直接传递 token，不依赖拦截器）
      const userResponse = await api.get<User>('/api/auth/me', {
        headers: { 
          Authorization: `Bearer ${access_token}`,
        },
      })
      
      console.log('✅ User info retrieved:', userResponse.data)
      console.log('✅ Authentication completed successfully')
      
      // 3. 手动保存到 localStorage（立即生效）
      const authState = {
        state: {
          user: userResponse.data,
          accessToken: access_token,
          refreshToken: refresh_token || null,
          isAuthenticated: true
        },
        version: 0
      }
      localStorage.setItem('auth-storage', JSON.stringify(authState))
      console.log('Auth state saved to localStorage')
      
      // 验证保存成功
      const saved = localStorage.getItem('auth-storage')
      console.log('Verification - localStorage content:', saved)
      
      // 4. 强制刷新页面（让 Zustand 重新读取）
      console.log('Redirecting to home in 2 seconds...')
      await new Promise(resolve => setTimeout(resolve, 2000))
      console.log('Redirecting NOW...')
      window.location.href = '/'
      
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