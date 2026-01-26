import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface Announcement {
  id: number
  title: string
  content: string
  summary: string | null
  category: 'general' | 'event' | 'closure' | 'program' | 'service' | 'emergency'
  priority: 'low' | 'normal' | 'high' | 'urgent'
  status: 'draft' | 'published' | 'archived'
  published_at: string | null
  expires_at: string | null
  author_id: number
  author_name?: string
  pinned: boolean
  created_at: string
  updated_at: string
}

export interface AnnouncementCreateData {
  title: string
  content: string
  summary?: string
  category?: string
  priority?: string
  expires_at?: string
  pinned?: boolean
}

export interface AnnouncementUpdateData {
  title?: string
  content?: string
  summary?: string
  category?: string
  priority?: string
  expires_at?: string
  pinned?: boolean
}

export interface AnnouncementStats {
  total: number
  published: number
  draft: number
  archived: number
  by_category: Record<string, number>
  by_priority: Record<string, number>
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

// Public API
export async function getAnnouncements(params?: {
  category?: string
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: Announcement[]; total: number; page: number }> {
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.set('category', params.category)
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/announcements${query}`)
}

export async function getAnnouncement(id: number): Promise<Announcement> {
  return authFetch(`${API_BASE}/announcements/${id}`)
}

// Admin API
export async function createAnnouncement(data: AnnouncementCreateData): Promise<Announcement> {
  return authFetch(`${API_BASE}/announcements`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateAnnouncement(id: number, data: AnnouncementUpdateData): Promise<Announcement> {
  return authFetch(`${API_BASE}/announcements/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteAnnouncement(id: number): Promise<void> {
  return authFetch(`${API_BASE}/announcements/${id}`, {
    method: 'DELETE',
  })
}

export async function publishAnnouncement(id: number): Promise<Announcement> {
  return authFetch(`${API_BASE}/announcements/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'published' }),
  })
}

export async function archiveAnnouncement(id: number): Promise<Announcement> {
  return authFetch(`${API_BASE}/announcements/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'archived' }),
  })
}

export async function getAnnouncementStats(): Promise<AnnouncementStats> {
  return authFetch(`${API_BASE}/announcements/admin/announcements/stats/summary`)
}
