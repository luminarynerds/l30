import { fetchApi, isApiError } from '@/lib/api-client'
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

// Public API
export async function getKnowledgeBaseEntries(params?: {
  category?: string
  entry_type?: string
  q?: string
  tags?: string[]
  page?: number
  per_page?: number
}): Promise<{ items: KnowledgeBaseEntry[]; total: number; page: number }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.set('category', params.category)
  if (params?.entry_type) searchParams.set('entry_type', params.entry_type)
  if (params?.q) searchParams.set('q', params.q)
  if (params?.tags) params.tags.forEach(tag => searchParams.append('tags', tag))
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<{ items: KnowledgeBaseEntry[]; total: number; page: number }>(`/knowledge-base${query}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getKnowledgeBaseEntry(id: number): Promise<KnowledgeBaseEntry> {
  const token = getAccessToken()
  try {
    return await fetchApi<KnowledgeBaseEntry>(`/knowledge-base/${id}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function markEntryHelpful(id: number): Promise<{ helpful_count: number }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ helpful_count: number }>(`/knowledge-base/${id}/helpful`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getReadAlikes(params?: {
  title?: string
  author?: string
  page?: number
}): Promise<{ items: ReadAlike[]; total: number }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.title) searchParams.set('title', params.title)
  if (params?.author) searchParams.set('author', params.author)
  if (params?.page) searchParams.set('page', params.page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<{ items: ReadAlike[]; total: number }>(`/knowledge-base/read-alikes${query}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getFAQs(params?: {
  category?: string
  page?: number
}): Promise<{ items: KnowledgeBaseEntry[]; total: number }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.set('category', params.category)
  if (params?.page) searchParams.set('page', params.page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<{ items: KnowledgeBaseEntry[]; total: number }>(`/knowledge-base/faqs${query}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

// Admin API
export async function createKnowledgeBaseEntry(data: KnowledgeBaseCreateData): Promise<KnowledgeBaseEntry> {
  const token = getAccessToken()
  try {
    return await fetchApi<KnowledgeBaseEntry>('/knowledge-base', {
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

export async function updateKnowledgeBaseEntry(id: number, data: KnowledgeBaseUpdateData): Promise<KnowledgeBaseEntry> {
  const token = getAccessToken()
  try {
    return await fetchApi<KnowledgeBaseEntry>(`/knowledge-base/admin/entries/${id}`, {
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

export async function deleteKnowledgeBaseEntry(id: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/knowledge-base/admin/entries/${id}`, {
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

export async function getKnowledgeBaseStats(): Promise<KnowledgeBaseStats> {
  const token = getAccessToken()
  try {
    return await fetchApi<KnowledgeBaseStats>('/knowledge-base/admin/entries/stats/summary', { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}
