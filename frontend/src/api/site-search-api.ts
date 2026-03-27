import { fetchApi } from '@/lib/api-client'

export interface SiteSearchResultItem {
  id: string
  entity_type: 'catalog' | 'ebook' | 'event' | 'announcement' | 'indie_author' | 'page' | string
  title: string
  snippet: string | null
  url: string
  score: number
  source: string
}

export interface SiteSearchResponse {
  query: string
  total_results: number
  results: SiteSearchResultItem[]
  page: number
  per_page: number
  has_more: boolean
}

export async function siteSearch(
  query: string,
  page: number = 1,
  perPage: number = 20,
): Promise<SiteSearchResponse> {
  const params = new URLSearchParams()
  params.set('q', query)
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())

  return fetchApi<SiteSearchResponse>(`/search?${params.toString()}`)
}
