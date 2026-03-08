import { fetchApi } from '@/lib/api-client'

export interface MetisLibEbook {
  id: number
  title: string
  author_name: string
  description: string | null
  isbn: string | null
  cover_url: string | null
  source_type: 'open_access' | 'indie'
  format: string
  language: string | null
  page_count: number | null
  average_rating: number | null
  total_ratings: number
  entry_type: 'ebook' | 'indie_ebook'
}

export interface MetisLibCatalogResponse {
  items: MetisLibEbook[]
  total: number
  page: number
  pages: number
}

export interface MetisLibBorrowResponse {
  access_id: number
  status: string
  expires_at: string | null
  download_url: string
}

export async function browseMetisLibEbooks(params: {
  q?: string
  source_type?: 'open_access' | 'indie'
  page?: number
  per_page?: number
}): Promise<MetisLibCatalogResponse> {
  const query = new URLSearchParams()
  if (params.q) query.set('q', params.q)
  if (params.source_type) query.set('source_type', params.source_type)
  if (params.page) query.set('page', String(params.page))
  if (params.per_page) query.set('per_page', String(params.per_page))
  const qs = query.toString()
  return fetchApi<MetisLibCatalogResponse>(`/ebooks${qs ? `?${qs}` : ''}`)
}

export async function getMetisLibEbook(id: number): Promise<MetisLibEbook> {
  return fetchApi<MetisLibEbook>(`/ebooks/${id}`)
}

export async function getMetisLibFeatured(): Promise<MetisLibCatalogResponse> {
  return fetchApi<MetisLibCatalogResponse>('/ebooks/featured')
}

export async function getMetisLibPopular(limit = 20): Promise<MetisLibCatalogResponse> {
  return fetchApi<MetisLibCatalogResponse>(`/ebooks/popular?limit=${limit}`)
}

export async function borrowMetisLibEbook(ebookId: number): Promise<MetisLibBorrowResponse> {
  return fetchApi<MetisLibBorrowResponse>(`/ebooks/${ebookId}/borrow`, { method: 'POST' })
}

export async function placeMetisLibHold(ebookId: number): Promise<{ hold_id: number; position: number; status: string }> {
  return fetchApi(`/ebooks/${ebookId}/hold`, { method: 'POST' })
}

export interface MetisLibCheckout {
  access_id: number
  ebook_id: number
  title: string
  author_name: string
  cover_url: string | null
  format: string
  status: string
  expires_at: string | null
  download_url: string | null
}

export async function getMyMetisLibCheckouts(): Promise<MetisLibCheckout[]> {
  return fetchApi<MetisLibCheckout[]>('/ebooks/me/checkouts')
}
