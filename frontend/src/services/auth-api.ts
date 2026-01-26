import { API_BASE, MessageResponse } from './types'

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
  is_current: boolean
}

// ==================== Auth Functions ====================

export async function login(email: string, password: string): Promise<TokenResponse> {
  const formData = new URLSearchParams()
  formData.append('username', email)
  formData.append('password', password)
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData,
    credentials: 'include', // Required for httpOnly cookie handling
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Login failed' }))
    if (res.status === 423) throw new Error('Account is temporarily locked. Please try again later.')
    if (res.status === 429) throw new Error('Too many login attempts. Please wait a minute.')
    throw new Error(err.detail || 'Login failed')
  }
  return res.json()
}

export async function register(data: RegisterData): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Registration failed' }))
    throw new Error(err.detail || 'Registration failed')
  }
  return res.json()
}

export async function logout(token: string): Promise<void> {
  // Refresh token is sent automatically via httpOnly cookie
  await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    credentials: 'include', // Required for httpOnly cookie handling
  })
}

export async function refreshAccessToken(): Promise<RefreshTokenResponse> {
  // Refresh token is sent automatically via httpOnly cookie
  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include', // Required for httpOnly cookie handling
  })
  if (!res.ok) throw new Error('Failed to refresh token')
  return res.json()
}

export async function forgotPassword(email: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Failed to send reset email')
  }
  return res.json()
}

export async function resetPassword(token: string, newPassword: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, new_password: newPassword }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Reset failed' }))
    throw new Error(err.detail || 'Failed to reset password')
  }
  return res.json()
}

export async function verifyEmail(token: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Verification failed' }))
    throw new Error(err.detail || 'Failed to verify email')
  }
  return res.json()
}

export async function resendVerification(email: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/resend-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Failed to resend verification')
  }
  return res.json()
}

export async function changePassword(token: string, currentPassword: string, newPassword: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Change failed' }))
    throw new Error(err.detail || 'Failed to change password')
  }
  return res.json()
}

export async function getSessions(token: string): Promise<{ sessions: Session[] }> {
  const res = await fetch(`${API_BASE}/auth/sessions`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Failed to get sessions')
  return res.json()
}

export async function revokeSession(token: string, sessionId: number): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/sessions/${sessionId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Failed to revoke session')
  return res.json()
}

export async function getMe(token: string): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to get user profile')
  return res.json()
}

export async function updateMe(token: string, data: UpdateProfileData): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Update failed' }))
    throw new Error(err.detail || 'Update failed')
  }
  return res.json()
}
