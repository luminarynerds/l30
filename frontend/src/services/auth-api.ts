import { fetchApi, isApiError } from '@/lib/api-client'
import { AuthError } from '../utils/authErrors'
import { AUTH_CONFIG } from '../constants/authConfig'
import { MessageResponse } from './types'

// ==================== Auth Types ====================

export interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'STAFF' | 'PATRON' | 'CHILD' | 'BOOKMOBILE' | 'HOMEBOND'
  is_active: boolean
  library_card: string | null
  phone: string | null
  address: string | null
  email_verified: boolean
  track_reading_history: boolean
  created_at: string
}

export interface RegisterData {
  email: string
  password: string
  first_name: string
  last_name: string
  phone?: string
  address?: string
}

export interface UpdateProfileData {
  first_name?: string
  last_name?: string
  phone?: string
  address?: string
  track_reading_history?: boolean
}

export interface TokenResponse {
  access_token: string
  token_type: string
  // refresh_token is now stored in httpOnly cookie, not returned in body
}

export interface RefreshTokenResponse {
  access_token: string
  token_type: string
}

export interface Session {
  id: number
  device_info: string | null
  ip_address: string | null
  created_at: string
  last_active_at: string | null
  is_current: boolean
}

export interface RevokeAllSessionsResponse {
  message: string
  revoked_count: number
}

// ==================== Auth Functions ====================

export async function login(email: string, password: string): Promise<TokenResponse> {
  try {
    return await fetchApi<TokenResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    })
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 423) throw new AuthError(error.detail || AUTH_CONFIG.ERROR_MESSAGES.ACCOUNT_LOCKED, 423, false)
      if (error.status === 429) throw new AuthError(AUTH_CONFIG.ERROR_MESSAGES.RATE_LIMITED, 429, true)
      if (error.status === 401) throw new AuthError(AUTH_CONFIG.ERROR_MESSAGES.INVALID_CREDENTIALS, 401, false)
      if (error.status >= 500) throw new AuthError(AUTH_CONFIG.ERROR_MESSAGES.SERVER_ERROR, error.status, true)
      throw new AuthError(error.detail || AUTH_CONFIG.ERROR_MESSAGES.GENERIC_LOGIN_FAILED, error.status, false)
    }
    if (error instanceof TypeError) {
      throw new AuthError(AUTH_CONFIG.ERROR_MESSAGES.NETWORK_ERROR, undefined, true)
    }
    throw new AuthError(AUTH_CONFIG.ERROR_MESSAGES.GENERIC_LOGIN_FAILED, undefined, false)
  }
}

export async function register(data: RegisterData): Promise<User> {
  try {
    return await fetchApi<User>('/auth/register', {
      method: 'POST',
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new AuthError(error.detail || AUTH_CONFIG.ERROR_MESSAGES.GENERIC_REGISTER_FAILED, error.status, false)
    }
    if (error instanceof TypeError) {
      throw new AuthError(AUTH_CONFIG.ERROR_MESSAGES.NETWORK_ERROR, undefined, true)
    }
    throw new AuthError(AUTH_CONFIG.ERROR_MESSAGES.GENERIC_REGISTER_FAILED, undefined, false)
  }
}

export async function logout(token: string): Promise<void> {
  // Refresh token is sent automatically via httpOnly cookie
  await fetchApi('/auth/logout', {
    method: 'POST',
    token,
    skipJsonParse: true,
  })
}

export async function refreshAccessToken(): Promise<RefreshTokenResponse> {
  // Refresh token is sent automatically via httpOnly cookie
  try {
    return await fetchApi<RefreshTokenResponse>('/auth/refresh', {
      method: 'POST',
    })
  } catch {
    throw new Error('Failed to refresh token')
  }
}

export async function forgotPassword(email: string): Promise<MessageResponse> {
  try {
    return await fetchApi<MessageResponse>('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to send reset email')
    }
    throw error
  }
}

export async function resetPassword(token: string, newPassword: string): Promise<MessageResponse> {
  try {
    return await fetchApi<MessageResponse>('/auth/reset-password', {
      method: 'POST',
      body: { token, new_password: newPassword },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to reset password')
    }
    throw error
  }
}

export async function verifyEmail(token: string): Promise<MessageResponse> {
  try {
    return await fetchApi<MessageResponse>('/auth/verify-email', {
      method: 'POST',
      body: { token },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to verify email')
    }
    throw error
  }
}

export async function resendVerification(email: string): Promise<MessageResponse> {
  try {
    return await fetchApi<MessageResponse>('/auth/resend-verification', {
      method: 'POST',
      body: { email },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to resend verification')
    }
    throw error
  }
}

export async function changePassword(token: string, currentPassword: string, newPassword: string): Promise<MessageResponse> {
  try {
    return await fetchApi<MessageResponse>('/auth/change-password', {
      method: 'POST',
      token,
      body: { current_password: currentPassword, new_password: newPassword },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to change password')
    }
    throw error
  }
}

export async function getSessions(token: string): Promise<{ sessions: Session[] }> {
  try {
    return await fetchApi<{ sessions: Session[] }>('/auth/sessions', { token })
  } catch {
    throw new Error('Failed to get sessions')
  }
}

export async function revokeSession(token: string, sessionId: number): Promise<MessageResponse> {
  try {
    return await fetchApi<MessageResponse>(`/auth/sessions/${sessionId}`, {
      method: 'DELETE',
      token,
    })
  } catch {
    throw new Error('Failed to revoke session')
  }
}

export async function revokeAllOtherSessions(token: string): Promise<RevokeAllSessionsResponse> {
  try {
    return await fetchApi<RevokeAllSessionsResponse>('/auth/sessions/revoke-all-others', {
      method: 'POST',
      token,
    })
  } catch {
    throw new Error('Failed to revoke sessions')
  }
}

export async function getMe(token: string): Promise<User> {
  try {
    return await fetchApi<User>('/auth/me', { token })
  } catch {
    throw new Error('Failed to get user profile')
  }
}

export async function updateMe(token: string, data: UpdateProfileData): Promise<User> {
  try {
    return await fetchApi<User>('/auth/me', {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Update failed')
    }
    throw error
  }
}
