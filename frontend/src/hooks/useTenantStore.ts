import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TenantState, Tenant } from '@/types/tenant'

export const useTenantStore = create<TenantState>()(
  persist(
    (set) => ({
      currentTenant: null,
      tenants: [],
      isLoading: false,

      setCurrentTenant: (tenant: Tenant | null) => {
        set({ currentTenant: tenant })
      },

      setTenants: (tenants: Tenant[]) => {
        set({ tenants })
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading })
      },
    }),
    {
      name: 'tenant-storage',
    }
  )
)