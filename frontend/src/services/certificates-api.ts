import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface Certificate {
  id: number
  user_id: number
  course_id: number
  course_title: string
  certificate_number: string
  issued_at: string
  user_name: string
  completion_date: string
}

export interface CertificateVerification {
  valid: boolean
  certificate?: Certificate
  message: string
}

// Helper function for authenticated requests
async function authFetch(url: string, options?: RequestInit) {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string> || {}),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (options?.body) headers['Content-Type'] = 'application/json'

  const res = await fetch(url, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.status === 204 ? null : res.json()
}

// Certificate API
export async function issueCertificate(courseId: number): Promise<Certificate> {
  return authFetch(`${API_BASE}/learning/courses/${courseId}/certificate`, {
    method: 'POST',
  })
}

export async function getMyCertificates(): Promise<Certificate[]> {
  return authFetch(`${API_BASE}/learning/certificates`)
}

export async function verifyCertificate(certificateNumber: string): Promise<CertificateVerification> {
  return authFetch(`${API_BASE}/learning/certificates/${encodeURIComponent(certificateNumber)}/verify`)
}

export async function downloadCertificate(courseId: number): Promise<Blob> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/learning/certificates/${courseId}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new Error('Download failed')
  return res.blob()
}
