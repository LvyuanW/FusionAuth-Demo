/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_FUSIONAUTH_URL: string
  readonly VITE_FUSIONAUTH_CLIENT_ID: string
  readonly VITE_FUSIONAUTH_REDIRECT_URI: string
  readonly VITE_ENABLE_MULTI_TENANT: string
  readonly VITE_DEFAULT_TENANT_ID: string
  readonly VITE_TENANT_HEADER_NAME: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
