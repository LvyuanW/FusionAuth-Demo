import { useEffect } from 'react'
import { useTenant } from '../hooks/useTenant'

interface TenantSelectorProps {
  className?: string
}

export const TenantSelector: React.FC<TenantSelectorProps> = ({ className }) => {
  const { 
    currentTenant, 
    tenants, 
    loading, 
    error, 
    getTenants, 
    switchTenant 
  } = useTenant()

  useEffect(() => {
    getTenants()
  }, [])

  if (!import.meta.env.VITE_ENABLE_MULTI_TENANT) {
    return null
  }

  if (loading) {
    return <div className={className}>Loading tenants...</div>
  }

  if (error) {
    return <div className={`${className} text-red-500`}>Error: {error}</div>
  }

  return (
    <div className={className}>
      <label htmlFor="tenant-select" className="block text-sm font-medium mb-2">
        Current Organization:
      </label>
      <select
        id="tenant-select"
        value={currentTenant?.id || ''}
        onChange={(e) => switchTenant(e.target.value)}
        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        <option value="">Select Organization</option>
        {tenants.map((tenant) => (
          <option key={tenant.id} value={tenant.id}>
            {tenant.name || tenant.id}
          </option>
        ))}
      </select>
      
      {currentTenant && (
        <div className="mt-2 text-sm text-gray-600">
          Current: {currentTenant.name || currentTenant.id}
        </div>
      )}
    </div>
  )
}