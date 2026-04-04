import { fetchApi } from '@/lib/api-client'

export interface OAuthLoginResponse {
  authorization_url: string
}

export interface OAuthAccount {
  id: number
  provider: string
  provider_email: string | null
  created_at: string
  last_used_at: string
}

export async function getOAuthLoginUrl(provider: string): Promise<OAuthLoginResponse> {
  return fetchApi(`/auth/oauth/${provider}/login`)
}

export async function linkOAuthProvider(provider: string): Promise<OAuthLoginResponse> {
  return fetchApi(`/auth/oauth/${provider}/link`, { method: 'POST' })
}

export async function unlinkOAuthProvider(provider: string): Promise<{ message: string }> {
  return fetchApi(`/auth/oauth/${provider}/unlink`, { method: 'POST' })
}
