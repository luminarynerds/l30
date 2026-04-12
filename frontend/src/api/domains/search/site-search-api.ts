import { apiClient } from '@/lib/api-client'

export interface SiteSearchResult {
  id: string
  entity_type: 'catalog' | 'ebook' | 'event' | 'announcement'
  title: string
  snippet: string | null
  url: string
  score: number
  source: 'catalog' | 'ebooks' | 'events' | 'announcements'
}

export interface SiteSearchResponse {
  query: string
  total_results: number
  results: SiteSearchResult[]
  page: number
  per_page: number
  has_more: boolean
}

export async function performSiteSearch(params: {
  q: string
  page?: number
  per_page?: number
}): Promise<SiteSearchResponse> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return apiClient<SiteSearchResponse>('/search', { params: params as Record<string, string | number | undefined> })
}
