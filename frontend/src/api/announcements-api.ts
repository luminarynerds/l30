import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../utils/tokenStore'
import { buildQueryString, extractErrorMessage } from '@/lib/api-helpers'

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
  const query = buildQueryString({
    category: params?.category,
    status: params?.status,
    page: params?.page,
    page_size: params?.per_page,
  })
  try {
    const response = await fetchApi<{ data: Announcement[]; pagination: { page: number; total: number } }>(`/announcements${query}`, { ...(token ? { token } : {}) })
    return {
      items: response.data,
      total: response.pagination.total,
      page: response.pagination.page,
    }
  } catch (error: unknown) {
    throw new Error(extractErrorMessage(error, 'Request failed'))
  }
}

export async function getAnnouncement(id: number): Promise<Announcement> {
  const token = getAccessToken()
  try {
    return await fetchApi<Announcement>(`/announcements/${id}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    throw new Error(extractErrorMessage(error, 'Request failed'))
  }
}

// Admin API
export async function createAnnouncement(data: AnnouncementCreateData): Promise<Announcement> {
  const token = getAccessToken()
  try {
    return await fetchApi<Announcement>('/announcements', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    throw new Error(extractErrorMessage(error, 'Request failed'))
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
    throw new Error(extractErrorMessage(error, 'Request failed'))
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
    throw new Error(extractErrorMessage(error, 'Request failed'))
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
    throw new Error(extractErrorMessage(error, 'Request failed'))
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
    throw new Error(extractErrorMessage(error, 'Request failed'))
  }
}

export async function getAnnouncementStats(): Promise<AnnouncementStats> {
  const token = getAccessToken()
  try {
    return await fetchApi<AnnouncementStats>('/announcements/admin/announcements/stats/summary', { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    throw new Error(extractErrorMessage(error, 'Request failed'))
  }
}
