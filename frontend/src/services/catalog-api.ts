import { API_BASE } from './types'

// ==================== Catalog Types ====================

export interface CatalogItem {
  id: number
  title: string
  author: string | null
  item_type: string
  status: string
  isbn: string | null
  publisher: string | null
  publication_year: number | null
  description: string | null
  subjects: string | null
  cover_url: string | null
  page_count: number | null
  location: string | null
  barcode: string | null
  created_at: string
}

export interface CatalogSearchResult {
  items: CatalogItem[]
  total: number
  page: number
  per_page: number
  pages: number
}

// ==================== Catalog Functions ====================

export async function searchCatalog(query: string, page = 1): Promise<CatalogSearchResult> {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  params.set('page', page.toString())
  params.set('per_page', '20')
  const res = await fetch(`${API_BASE}/catalog?${params}`)
  if (!res.ok) throw new Error('Failed to search catalog')
  return res.json()
}

export async function getCatalogItem(id: number): Promise<CatalogItem> {
  const res = await fetch(`${API_BASE}/catalog/${id}`)
  if (!res.ok) {
    if (res.status === 404) throw new Error('Item not found')
    throw new Error('Failed to fetch catalog item')
  }
  return res.json()
}
