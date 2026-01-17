import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react'
import { 
  User, 
  login as apiLogin, 
  register as apiRegister, 
  logout as apiLogout,
  getMe, 
  updateMe, 
  refreshAccessToken,
  RegisterData, 
  UpdateProfileData 
} from '../services/api'
import { AUTH_TOKEN_KEY, REFRESH_TOKEN_KEY } from '../constants/auth'

interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (credential: string, secret: string) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => Promise<void>
  updateProfile: (data: UpdateProfileData) => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

// Refresh token 5 minutes before it expires (access tokens are 15 min)
const REFRESH_INTERVAL_MS = 10 * 60 * 1000 // 10 minutes

export function AuthProvider({ children }: { children: ReactNode }): React.ReactElement {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const refreshTimerRef = useRef<number | null>(null)

  const clearTokens = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    setUser(null)
    setToken(null)
    if (refreshTimerRef.current) {
      clearInterval(refreshTimerRef.current)
      refreshTimerRef.current = null
    }
  }, [])

  const doRefreshToken = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    if (!refreshToken) {
      clearTokens()
      return false
    }

    try {
      const response = await refreshAccessToken(refreshToken)
      const newToken = response.access_token
      localStorage.setItem(AUTH_TOKEN_KEY, newToken)
      setToken(newToken)
      return true
    } catch (error) {
      console.error('Token refresh failed:', error)
      clearTokens()
      return false
    }
  }, [clearTokens])

  const startRefreshTimer = useCallback(() => {
    // Clear any existing timer
    if (refreshTimerRef.current) {
      clearInterval(refreshTimerRef.current)
    }
    
    // Set up periodic refresh
    refreshTimerRef.current = window.setInterval(() => {
      doRefreshToken()
    }, REFRESH_INTERVAL_MS)
  }, [doRefreshToken])

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY)
    const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    
    if (!storedToken) {
      clearTokens()
      setIsLoading(false)
      return
    }

    try {
      const userData = await getMe(storedToken)
      setUser(userData)
      setToken(storedToken)
      
      // Start refresh timer if we have a refresh token
      if (storedRefreshToken) {
        startRefreshTimer()
      }
    } catch (error) {
      // Token might be expired, try to refresh
      if (storedRefreshToken) {
        const refreshed = await doRefreshToken()
        if (refreshed) {
          const newToken = localStorage.getItem(AUTH_TOKEN_KEY)
          if (newToken) {
            try {
              const userData = await getMe(newToken)
              setUser(userData)
              setToken(newToken)
              startRefreshTimer()
              return
            } catch {
              // Fall through to clear tokens
            }
          }
        }
      }
      clearTokens()
    } finally {
      setIsLoading(false)
    }
  }, [clearTokens, doRefreshToken, startRefreshTimer])

  useEffect(() => {
    refreshUser()
    
    // Cleanup on unmount
    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current)
      }
    }
  }, [refreshUser])

  const login = async (credential: string, secret: string) => {
    // Determine if credential is email or card number based on format
    const isCardLogin = /^LSC\d{6}$/i.test(credential)

    const response = isCardLogin
      ? await apiLogin(credential, secret) // This will be handled by backend as card login
      : await apiLogin(credential, secret) // Standard email login

    localStorage.setItem(AUTH_TOKEN_KEY, response.access_token)
    localStorage.setItem(REFRESH_TOKEN_KEY, response.refresh_token)
    setToken(response.access_token)

    const userData = await getMe(response.access_token)
    setUser(userData)

    // Start refresh timer
    startRefreshTimer()
  }

  const register = async (data: RegisterData) => {
    await apiRegister(data)
    await login(data.email, data.password)
  }

  const logout = async () => {
    const currentToken = localStorage.getItem(AUTH_TOKEN_KEY)
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    
    // Try to logout on server (revoke refresh token)
    if (currentToken && refreshToken) {
      try {
        await apiLogout(currentToken, refreshToken)
      } catch {
        // Ignore errors, still clear local state
      }
    }
    
    clearTokens()
  }

  const updateProfile = async (data: UpdateProfileData) => {
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY)
    if (!storedToken) throw new Error('Not authenticated')
    const updatedUser = await updateMe(storedToken, data)
    setUser(updatedUser)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
