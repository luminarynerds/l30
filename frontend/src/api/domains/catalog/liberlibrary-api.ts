import { apiClient } from '@/lib/api-client'

export interface LiberLibraryEbook {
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
  entry_type?: 'ebook' | 'indie_ebook'
  available_copies?: number
  total_copies?: number
}

export interface LiberLibraryCatalogResponse {
  items: LiberLibraryEbook[]
  total: number
  page: number
  pages: number
}

export interface LiberLibraryBorrowResponse {
  access_id: number
  ebook_id: number
  status: string
  expires_at: string | null
  download_url: string
}

export interface LiberLibraryCheckout {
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

export async function browseLiberLibraryEbooks(params: {
  q?: string
  source_type?: 'open_access' | 'indie'
  page?: number
  per_page?: number
}): Promise<LiberLibraryCatalogResponse> {
  return apiClient<LiberLibraryCatalogResponse>('/ebooks', { params: params as any })
}

export async function getLiberLibraryEbook(id: number): Promise<LiberLibraryEbook> {
  return apiClient<LiberLibraryEbook>(`/ebooks/${id}`)
}

export async function getLiberLibraryFeatured(): Promise<LiberLibraryCatalogResponse> {
  return apiClient<LiberLibraryCatalogResponse>('/ebooks/featured')
}

export async function getLiberLibraryPopular(limit = 20): Promise<LiberLibraryCatalogResponse> {
  return apiClient<LiberLibraryCatalogResponse>(`/ebooks/popular?limit=${limit}`)
}

export async function getLiberLibraryCollections(): Promise<{ items: Array<{ id: number; title: string; description: string }>; total: number }> {
  return apiClient('/ebooks/collections')
}

export async function borrowLiberLibraryEbook(ebookId: number): Promise<LiberLibraryBorrowResponse> {
  return apiClient<LiberLibraryBorrowResponse>(`/ebooks/${ebookId}/borrow`, { method: 'POST' })
}

export async function placeLiberLibraryHold(ebookId: number): Promise<{ hold_id: number; position: number; status: string }> {
  return apiClient(`/ebooks/${ebookId}/hold`, { method: 'POST' })
}

export async function getLiberLibraryDownloadUrl(ebookId: number): Promise<{ download_url: string }> {
  return apiClient(`/ebooks/${ebookId}/download`)
}

export async function returnLiberLibraryEbook(accessId: number, rating?: number): Promise<{ status: string }> {
  const body = rating ? { rating } : {}
  return apiClient(`/ebooks/${accessId}/return`, { method: 'POST', body: JSON.stringify(body) })
}

export async function getMyLiberLibraryCheckouts(): Promise<LiberLibraryCheckout[]> {
  const result = await apiClient<LiberLibraryCheckout[] | { items: LiberLibraryCheckout[] }>('/ebooks/me/checkouts')
  return Array.isArray(result) ? result : result.items || []
}

export async function overflowPurchase(ebookId: number): Promise<{ checkout_url: string; session_id: string }> {
  return apiClient(`/ebooks/${ebookId}/buy`, { method: 'POST' })
}
