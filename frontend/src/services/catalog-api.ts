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

export interface CatalogSearchParams {
  query?: string
  item_type?: string
  status?: string
  year_min?: string
  year_max?: string
  location?: string
  is_new?: boolean
  page?: number
  per_page?: number
}

// ==================== Catalog Functions ====================

export async function searchCatalog(
  params: CatalogSearchParams = {}
): Promise<CatalogSearchResult> {
  const urlParams = new URLSearchParams()

  if (params.query) urlParams.set('q', params.query)
  if (params.item_type) urlParams.set('item_type', params.item_type)
  if (params.status) urlParams.set('status', params.status)
  if (params.year_min) urlParams.set('year_min', params.year_min)
  if (params.year_max) urlParams.set('year_max', params.year_max)
  if (params.location) urlParams.set('location', params.location)
  if (params.is_new) urlParams.set('is_new', 'true')
  if (params.page) urlParams.set('page', params.page.toString())
  if (params.per_page) urlParams.set('per_page', params.per_page.toString())

  try {
    const queryString = urlParams.toString()
    return await fetchApi<CatalogSearchResult>(`/catalog${queryString ? '?' + queryString : ''}`)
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

// ==================== Cover Image Types ====================

export interface CoverStats {
  total_items: number
  with_covers: number
  without_covers: number
  with_isbn_no_cover: number
  coverage_percent: number
}

export interface CoverPopulateResult {
  id: number
  title: string
  status: 'updated' | 'no_cover_found' | 'error'
  cover_url?: string
  error?: string
}

export interface CoverPopulateResponse {
  processed: number
  updated: number
  skipped: number
  failed: number
  results: CoverPopulateResult[]
}

// ==================== Cover Image Functions ====================

export async function getCoverStats(): Promise<CoverStats> {
  try {
    return await fetchApi<CoverStats>('/catalog/covers/stats')
  } catch {
    throw new Error('Failed to fetch cover statistics')
  }
}

export async function fetchCoverForItem(
  token: string,
  itemId: number
): Promise<CatalogItem> {
  try {
    return await fetchApi<CatalogItem>(`/catalog/${itemId}/fetch-cover`, {
      method: 'POST',
      token,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch cover')
    }
    throw new Error('Failed to fetch cover')
  }
}

export async function populateCovers(
  token: string,
  options?: { limit?: number; overwrite?: boolean }
): Promise<CoverPopulateResponse> {
  try {
    const params = new URLSearchParams()
    if (options?.limit) params.set('limit', options.limit.toString())
    if (options?.overwrite) params.set('overwrite', 'true')
    const queryString = params.toString() ? `?${params.toString()}` : ''

    return await fetchApi<CoverPopulateResponse>(`/catalog/covers/populate${queryString}`, {
      method: 'POST',
      token,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to populate covers')
    }
    throw new Error('Failed to populate covers')
  }
}
