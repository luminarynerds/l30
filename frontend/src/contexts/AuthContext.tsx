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
import { setAccessToken, clearAccessToken } from '../utils/tokenStore'

interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (credential: string, secret: string) => Promise<void>
  register: (data: RegisterData) => Promise<User>
  logout: () => Promise<void>
  updateProfile: (data: UpdateProfileData) => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

// Refresh token 5 minutes before it expires (access tokens are 15 min)
const REFRESH_INTERVAL_MS = 10 * 60 * 1000 // 10 minutes

export function AuthProvider({ children }: { children: ReactNode }): React.ReactElement {
  // Access token stored in memory only (not localStorage) for XSS protection
  // Refresh token is handled via httpOnly cookie by the browser
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const refreshTimerRef = useRef<number | null>(null)

  const clearAuth = useCallback(() => {
    setUser(null)
    setToken(null)
    clearAccessToken() // Clear token from memory store
    if (refreshTimerRef.current) {
      clearInterval(refreshTimerRef.current)
      refreshTimerRef.current = null
    }
  }, [])

  const doRefreshToken = useCallback(async (): Promise<string | null> => {
    // Refresh token is sent automatically via httpOnly cookie
    try {
      const response = await refreshAccessToken()
      const newToken = response.access_token
      setToken(newToken)
      setAccessToken(newToken) // Update token store for API helpers
      return newToken
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Token refresh failed:', error)
      }
      clearAuth()
      return null
    }
  }, [clearAuth])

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
    // On page load, try to refresh the token using httpOnly cookie
    // If successful, we have a valid session
    try {
      const newToken = await doRefreshToken()
      if (newToken) {
        const userData = await getMe(newToken)
        setUser(userData)
        startRefreshTimer()
      }
    } catch {
      // No valid session, user needs to login
      clearAuth()
    } finally {
      setIsLoading(false)
    }
  }, [clearAuth, doRefreshToken, startRefreshTimer])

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

    // Access token stored in memory only (refresh token is in httpOnly cookie)
    setToken(response.access_token)
    setAccessToken(response.access_token) // Update token store for API helpers

    const userData = await getMe(response.access_token)
    setUser(userData)

    // Start refresh timer
    startRefreshTimer()
  }

  const register = async (data: RegisterData): Promise<User> => {
    const newUser = await apiRegister(data)
    await login(data.email, data.password)
    return newUser
  }

  const logout = async () => {
    // Try to logout on server (revoke refresh token via httpOnly cookie)
    if (token) {
      try {
        await apiLogout(token)
      } catch {
        // Ignore errors, still clear local state
      }
    }

    clearAuth()
  }

  const updateProfile = async (data: UpdateProfileData) => {
    if (!token) throw new Error('Not authenticated')
    const updatedUser = await updateMe(token, data)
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
