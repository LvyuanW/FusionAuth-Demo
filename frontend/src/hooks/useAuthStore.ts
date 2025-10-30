import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthState, User } from '@/types/user'

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      // 多租户支持：记录当前用户所属的租户
      currentTenant: null,

      // 多租户：设置认证状态，包括租户信息
      setAuth: (user: User, accessToken: string, refreshToken?: string, tenantId?: string) => {
        set({
          user,
          accessToken,
          refreshToken: refreshToken || null,
          isAuthenticated: true,
          currentTenant: tenantId || null,
        })
      },

      // 多租户：切换租户（不需要重新登录）
      switchTenant: (tenantId: string) => {
        set({
          currentTenant: tenantId,
        })
      },

      clearAuth: () => {
        console.trace('clearAuth called - Stack trace:')
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          currentTenant: null,
        })
      },

      logout: () => {
        // 清除认证状态
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          currentTenant: null,
        })
        // 跳转到应用选择页
        window.location.href = '/'
      },
    }),
    {
      name: 'auth-storage',
    }
  )
)
