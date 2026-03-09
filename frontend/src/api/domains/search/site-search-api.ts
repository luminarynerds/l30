import { fetchApi } from '@/lib/api-client'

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
  const query = new URLSearchParams()
  query.set('q', params.q)
  if (params.page) query.set('page', String(params.page))
  if (params.per_page) query.set('per_page', String(params.per_page))

  return fetchApi<SiteSearchResponse>(`/search?${query.toString()}`)
}
