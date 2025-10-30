export interface User {
  id: string
  email: string
  username?: string
  first_name?: string
  last_name?: string
  email_verified: boolean
}

export interface TokenResponse {
  access_token: string
  refresh_token?: string
  token_type: string
  expires_in: number
}

export interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  setAuth: (user: User, accessToken: string, refreshToken?: string) => void
  clearAuth: () => void
}
