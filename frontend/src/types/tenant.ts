export interface Tenant {
  id: string
  name: string
  issuer?: string
  theme_id?: string
  email_configuration_id?: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface TenantListResponse {
  tenants: Tenant[]
  total: number
}

export interface TenantSwitchRequest {
  tenant_id: string
}

export interface TenantState {
  currentTenant: Tenant | null
  tenants: Tenant[]
  isLoading: boolean
  setCurrentTenant: (tenant: Tenant | null) => void
  setTenants: (tenants: Tenant[]) => void
  setLoading: (loading: boolean) => void
}