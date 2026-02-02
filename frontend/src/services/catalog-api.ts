import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Catalog Types ====================

// Item types supported by the catalog
export type ItemType =
  | 'book'
  | 'audiobook'
  | 'ebook'
  | 'dvd'
  | 'bluray'
  | 'cd'
  | 'vinyl'
  | 'magazine'
  | 'game'
  | 'equipment'
  | 'kit'
  | 'other'

// Media format for audio/video items
export type MediaFormat =
  | 'dvd'
  | 'bluray'
  | 'cd'
  | 'vinyl_lp'
  | 'vinyl_45'
  | 'cassette'
  | 'vhs'
  | 'laserdisc'
  | 'other'

// Content ratings (MPAA, ESRB, Music)
export type ContentRating =
  | 'G'
  | 'PG'
  | 'PG-13'
  | 'R'
  | 'NC-17'  // MPAA
  | 'E'
  | 'E10+'
  | 'T'
  | 'M'
  | 'AO'     // ESRB
  | 'Explicit'
  | 'Clean'  // Music
  | 'Unrated'
  | 'Not Rated'

export interface CatalogItem {
  id: number
  title: string
  author: string | null
  item_type: ItemType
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

  // Multimedia fields - DVD/Blu-ray/Video
  director: string | null
  actors: string | null
  runtime_minutes: number | null
  media_format: MediaFormat | null
  content_rating: ContentRating | null
  disc_count: number | null
  studio: string | null

  // Multimedia fields - CD/Vinyl/Audio
  artist: string | null
  track_count: number | null
  music_genre: string | null

  // Multimedia fields - Games
  platform: string | null
  player_count: string | null
  game_genre: string | null

  // Multimedia fields - Equipment/Kits
  brand: string | null
  model_number: string | null
  dimensions: string | null
  material: string | null
  kit_contents: string | null
}

export interface CatalogSearchResult {
  items: CatalogItem[]
  total: number
  page: number
  per_page: number
  pages: number
}

export type CatalogSortBy = 'relevance' | 'title' | 'author' | 'year' | 'rating'
export type CatalogSortDirection = 'asc' | 'desc'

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
  sort_by?: CatalogSortBy
  sort_direction?: CatalogSortDirection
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
  if (params.sort_by) urlParams.set('sort_by', params.sort_by)
  if (params.sort_direction) urlParams.set('sort_direction', params.sort_direction)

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

// ==================== Duplicate Detection Types ====================

export interface DuplicateCandidate {
  id: number
  title: string
  author: string | null
  isbn: string | null
  item_type: ItemType
  publication_year: number | null
  match_type: 'isbn' | 'title_author' | 'title'
  match_confidence: number
}

export interface DuplicateCheckRequest {
  isbn?: string
  title?: string
  author?: string
  exclude_id?: number
}

export interface DuplicateCheckResponse {
  has_duplicates: boolean
  duplicates: DuplicateCandidate[]
  message: string | null
}

// ==================== Bulk Update Types ====================

export interface BulkUpdateRequest {
  item_ids: number[]
  updates: Record<string, string>
}

export interface BulkUpdateResponse {
  success_count: number
  failure_count: number
  errors: Array<{ id: number; error: string }>
}

// ==================== Duplicate Detection Functions ====================

/**
 * Check for potential duplicate catalog items.
 * Used to warn staff before creating duplicates.
 */
export async function checkDuplicates(
  token: string,
  request: DuplicateCheckRequest
): Promise<DuplicateCheckResponse> {
  try {
    return await fetchApi<DuplicateCheckResponse>('/catalog/check-duplicates', {
      method: 'POST',
      token,
      body: JSON.stringify(request),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to check for duplicates')
    }
    throw new Error('Failed to check for duplicates')
  }
}

// ==================== Bulk Update Functions ====================

/**
 * Bulk update multiple catalog items.
 * Supports: status, location, subjects.
 */
export async function bulkUpdateCatalogItems(
  token: string,
  itemIds: number[],
  updates: Record<string, string>
): Promise<BulkUpdateResponse> {
  try {
    return await fetchApi<BulkUpdateResponse>('/catalog/bulk-update', {
      method: 'POST',
      token,
      body: JSON.stringify({ item_ids: itemIds, updates }),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to bulk update items')
    }
    throw new Error('Failed to bulk update items')
  }
}
