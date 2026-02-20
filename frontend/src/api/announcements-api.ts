import { fetchApi, isApiError } from '@/lib/api-client'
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

// Public API
export async function getAnnouncements(params?: {
  category?: string
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: Announcement[]; total: number; page: number }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.set('category', params.category)
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<{ items: Announcement[]; total: number; page: number }>(`/api/v1/announcements${query}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getAnnouncement(id: number): Promise<Announcement> {
  const token = getAccessToken()
  try {
    return await fetchApi<Announcement>(`/announcements/${id}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

// Admin API
export async function createAnnouncement(data: AnnouncementCreateData): Promise<Announcement> {
  const token = getAccessToken()
  try {
    return await fetchApi<Announcement>('/api/v1/announcements', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function updateAnnouncement(id: number, data: AnnouncementUpdateData): Promise<Announcement> {
  const token = getAccessToken()
  try {
    return await fetchApi<Announcement>(`/announcements/${id}`, {
      method: 'PUT',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function deleteAnnouncement(id: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/announcements/${id}`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function publishAnnouncement(id: number): Promise<Announcement> {
  const token = getAccessToken()
  try {
    return await fetchApi<Announcement>(`/announcements/${id}`, {
      method: 'PATCH',
      ...(token ? { token } : {}),
      body: { status: 'published' },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function archiveAnnouncement(id: number): Promise<Announcement> {
  const token = getAccessToken()
  try {
    return await fetchApi<Announcement>(`/announcements/${id}`, {
      method: 'PATCH',
      ...(token ? { token } : {}),
      body: { status: 'archived' },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getAnnouncementStats(): Promise<AnnouncementStats> {
  const token = getAccessToken()
  try {
    return await fetchApi<AnnouncementStats>('/api/v1/announcements/admin/announcements/stats/summary', { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}
