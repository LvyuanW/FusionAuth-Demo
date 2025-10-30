import axios, { AxiosRequestConfig, AxiosResponse } from 'axios'
import { config } from './config'
import { useAuthStore } from '@/hooks/useAuthStore'
import { useTenantStore } from '@/hooks/useTenantStore'

// 创建 axios 实例
const api = axios.create({
  baseURL: config.apiUrl,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器：自动添加 token 和租户头
api.interceptors.request.use(
  (requestConfig: AxiosRequestConfig) => {
    const { accessToken } = useAuthStore.getState()
    if (accessToken && requestConfig.headers) {
      requestConfig.headers.Authorization = `Bearer ${accessToken}`
    }
    
    // 添加租户头
    if (config.enableMultiTenant && requestConfig.headers) {
      const { currentTenant } = useTenantStore.getState()
      if (currentTenant) {
        requestConfig.headers[config.tenantHeaderName] = currentTenant.id
      } else if (config.defaultTenantId) {
        requestConfig.headers[config.tenantHeaderName] = config.defaultTenantId
      }
    }
    
    return requestConfig
  },
  (error: any) => {
    return Promise.reject(error)
  }
)

// 响应拦截器：处理错误
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: any) => {
    const originalRequest = error.config

    // 如果是 401 错误且还没有重试过
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      const { refreshToken, clearAuth } = useAuthStore.getState()

      if (refreshToken) {
        try {
          // 尝试刷新 token
          const response = await api.post('/api/auth/refresh', {
            refresh_token: refreshToken,
          })

          const { access_token } = response.data

          // 更新 token
          useAuthStore.getState().setAuth(
            useAuthStore.getState().user!,
            access_token,
            refreshToken
          )

          // 重试原请求
          originalRequest.headers.Authorization = `Bearer ${access_token}`
          return api(originalRequest)
        } catch (refreshError) {
          // 刷新失败，清除认证状态
          clearAuth()
          window.location.href = '/'
        }
      } else {
        // 没有 refresh token，清除认证状态
        clearAuth()
        window.location.href = '/'
      }
    }

    return Promise.reject(error)
  }
)

export { api }
