import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface KnowledgeBaseEntry {
  id: number
  title: string
  content: string
  summary: string | null
  category: string
  tags: string[]
  entry_type: 'faq' | 'guide' | 'policy' | 'how-to' | 'read-alike'
  status: 'draft' | 'published' | 'archived'
  helpful_count: number
  view_count: number
  author_id: number
  author_name?: string
  related_entries?: number[]
  created_at: string
  updated_at: string
}

export interface ReadAlike {
  id: number
  source_title: string
  source_author: string
  recommended_title: string
  recommended_author: string
  reason: string
  similarity_tags: string[]
  catalog_item_id?: number
}

export interface KnowledgeBaseCreateData {
  title: string
  content: string
  summary?: string
  category: string
  tags?: string[]
  entry_type: string
  related_entries?: number[]
}

export interface KnowledgeBaseUpdateData {
  title?: string
  content?: string
  summary?: string
  category?: string
  tags?: string[]
  entry_type?: string
  status?: string
  related_entries?: number[]
}

export interface KnowledgeBaseStats {
  total: number
  published: number
  draft: number
  by_category: Record<string, number>
  by_type: Record<string, number>
  most_viewed: KnowledgeBaseEntry[]
  most_helpful: KnowledgeBaseEntry[]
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
export async function getKnowledgeBaseEntries(params?: {
  category?: string
  entry_type?: string
  q?: string
  tags?: string[]
  page?: number
  per_page?: number
}): Promise<{ items: KnowledgeBaseEntry[]; total: number; page: number }> {
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.set('category', params.category)
  if (params?.entry_type) searchParams.set('entry_type', params.entry_type)
  if (params?.q) searchParams.set('q', params.q)
  if (params?.tags) params.tags.forEach(tag => searchParams.append('tags', tag))
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/knowledge-base${query}`)
}

export async function getKnowledgeBaseEntry(id: number): Promise<KnowledgeBaseEntry> {
  return authFetch(`${API_BASE}/knowledge-base/${id}`)
}

export async function markEntryHelpful(id: number): Promise<{ helpful_count: number }> {
  return authFetch(`${API_BASE}/knowledge-base/${id}/helpful`, {
    method: 'POST',
  })
}

export async function getReadAlikes(params?: {
  title?: string
  author?: string
  page?: number
}): Promise<{ items: ReadAlike[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.title) searchParams.set('title', params.title)
  if (params?.author) searchParams.set('author', params.author)
  if (params?.page) searchParams.set('page', params.page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/knowledge-base/read-alikes${query}`)
}

export async function getFAQs(params?: {
  category?: string
  page?: number
}): Promise<{ items: KnowledgeBaseEntry[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.set('category', params.category)
  if (params?.page) searchParams.set('page', params.page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/knowledge-base/faqs${query}`)
}

// Admin API
export async function createKnowledgeBaseEntry(data: KnowledgeBaseCreateData): Promise<KnowledgeBaseEntry> {
  return authFetch(`${API_BASE}/knowledge-base`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateKnowledgeBaseEntry(id: number, data: KnowledgeBaseUpdateData): Promise<KnowledgeBaseEntry> {
  return authFetch(`${API_BASE}/knowledge-base/admin/entries/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteKnowledgeBaseEntry(id: number): Promise<void> {
  return authFetch(`${API_BASE}/knowledge-base/admin/entries/${id}`, {
    method: 'DELETE',
  })
}

export async function getKnowledgeBaseStats(): Promise<KnowledgeBaseStats> {
  return authFetch(`${API_BASE}/knowledge-base/admin/entries/stats/summary`)
}
