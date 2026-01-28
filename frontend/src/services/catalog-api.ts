import { fetchApi, isApiError } from '@/lib/api-client'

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

  try {
    return await fetchApi<CatalogSearchResult>(`/catalog?${params}`)
  } catch {
    throw new Error('Failed to search catalog')
  }
}

export async function getCatalogItem(id: number): Promise<CatalogItem> {
  try {
    return await fetchApi<CatalogItem>(`/catalog/${id}`)
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 404) throw new Error('Item not found')
    }
    throw new Error('Failed to fetch catalog item')
  }
}
