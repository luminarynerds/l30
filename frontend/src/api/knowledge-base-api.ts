import { fetchApi } from '../lib/api-client'

export interface KnowledgeBaseEntry {
  id: number
  category: string
  title: string
  content: string
  tags: string | null
  is_featured: boolean
  view_count: number
  helpful_count: number
  added_by_name: string | null
  created_at: string
  updated_at: string
}

export interface ReadAlike {
  id: number
  if_you_liked: string
  if_you_liked_author: string | null
  then_try: string
  then_try_author: string | null
  reason: string
  added_by_name: string | null
  created_at: string
}

export async function getKnowledgeBaseEntries(params?: {
  category?: string
  search?: string
  featured_only?: boolean
  limit?: number
}): Promise<KnowledgeBaseEntry[]> {
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.append('category', params.category)
  if (params?.search) searchParams.append('search', params.search)
  if (params?.featured_only) searchParams.append('featured_only', 'true')
  if (params?.limit) searchParams.append('limit', String(params.limit))
  const qs = searchParams.toString()
  return fetchApi(`/knowledge${qs ? `?${qs}` : ''}`)
}

export async function getKnowledgeBaseEntry(id: number): Promise<KnowledgeBaseEntry> {
  return fetchApi(`/knowledge/${id}`)
}

export async function markEntryHelpful(id: number): Promise<void> {
  return fetchApi(`/knowledge/${id}/helpful`, { method: 'POST' })
}

export async function getReadAlikes(params?: {
  title?: string
  author?: string
}): Promise<ReadAlike[]> {
  const searchParams = new URLSearchParams()
  if (params?.title) searchParams.append('search', params.title)
  if (params?.author) searchParams.append('search', params.author)
  const qs = searchParams.toString()
  return fetchApi(`/knowledge/read-alikes${qs ? `?${qs}` : ''}`)
}

export async function getFAQs(params?: {
  category?: string
  search?: string
}): Promise<KnowledgeBaseEntry[]> {
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.append('category', params.category)
  if (params?.search) searchParams.append('search', params.search)
  const qs = searchParams.toString()
  return fetchApi(`/knowledge/faqs${qs ? `?${qs}` : ''}`)
}
