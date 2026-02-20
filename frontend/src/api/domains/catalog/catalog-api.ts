import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../../../utils/tokenStore'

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
  is_large_print: boolean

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

// ==================== Suggestion Types ====================

export interface SuggestionItem {
  text: string
  type: 'title' | 'author'
  item_id?: number
}

export interface SuggestResponse {
  suggestions: SuggestionItem[]
}

// ==================== Facet Types ====================

export interface FacetValue {
  value: string
  count: number
}

export interface SearchFacets {
  item_type: FacetValue[]
  status: FacetValue[]
  publication_year: FacetValue[]
  location: FacetValue[]
  character?: FacetValue[]
  publisher?: FacetValue[]
}

export interface CatalogSearchResult {
  items: CatalogItem[]
  total: number
  page: number
  per_page: number
  pages: number
  facets?: SearchFacets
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
  is_large_print?: boolean
  character?: string
  publisher?: string
  page?: number
  per_page?: number
  sort_by?: CatalogSortBy
  sort_direction?: CatalogSortDirection
  include_facets?: boolean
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
  if (params.character) urlParams.set('character', params.character)
  if (params.publisher) urlParams.set('publisher', params.publisher)
  if (params.is_new) urlParams.set('is_new', 'true')
  if (params.is_large_print) urlParams.set('is_large_print', 'true')
  if (params.page) urlParams.set('page', params.page.toString())
  if (params.per_page) urlParams.set('per_page', params.per_page.toString())
  if (params.sort_by) urlParams.set('sort_by', params.sort_by)
  if (params.sort_direction) urlParams.set('sort_direction', params.sort_direction)
  if (params.include_facets) urlParams.set('include_facets', 'true')

  try {
    const queryString = urlParams.toString()
    return await fetchApi<CatalogSearchResult>(`/catalog${queryString ? '?' + queryString : ''}`)
  } catch {
    throw new Error('Failed to search catalog')
  }
}

/**
 * Fetch autocomplete suggestions for the search input.
 * Returns title and author suggestions matching the query.
 */
export async function fetchSuggestions(query: string): Promise<SuggestResponse> {
  try {
    const params = new URLSearchParams()
    params.set('q', query)
    return await fetchApi<SuggestResponse>(`/catalog/suggest?${params.toString()}`)
  } catch {
    // Return empty suggestions on error to avoid disrupting the search experience
    return { suggestions: [] }
  }
}

export async function getCatalogItem(id: number): Promise<CatalogItem> {
  try {
    return await fetchApi<CatalogItem>(`/catalog/${id}`)
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to bulk update items')
    }
    throw new Error('Failed to bulk update items')
  }
}

// ==================== Catalog Item Creation Types ====================

export interface CatalogItemCreateRequest {
  title: string
  author?: string | null
  item_type: ItemType
  isbn?: string | null
  publisher?: string | null
  publication_year?: number | null
  description?: string | null
  subjects?: string | null
  cover_url?: string | null
  page_count?: number | null
  location?: string | null
  barcode?: string | null
  is_large_print?: boolean
  // Multimedia fields
  director?: string | null
  actors?: string | null
  runtime_minutes?: number | null
  media_format?: MediaFormat | null
  content_rating?: ContentRating | null
  disc_count?: number | null
  studio?: string | null
  artist?: string | null
  track_count?: number | null
  music_genre?: string | null
  platform?: string | null
  player_count?: string | null
  game_genre?: string | null
  brand?: string | null
  model_number?: string | null
  dimensions?: string | null
  material?: string | null
  kit_contents?: string | null
}

// ==================== Catalog Item Creation Functions ====================

/**
 * Create a new catalog item.
 * Requires staff or admin role.
 */
export async function createCatalogItem(
  token: string,
  item: CatalogItemCreateRequest
): Promise<CatalogItem> {
  try {
    return await fetchApi<CatalogItem>('/catalog', {
      method: 'POST',
      token,
      body: JSON.stringify(item),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create catalog item')
    }
    throw new Error('Failed to create catalog item')
  }
}

// ==================== Advanced Search Types ====================

export interface AdvancedSearchQuery {
  field: 'title' | 'author' | 'artist' | 'director' | 'subject' | 'isbn' | 'publisher' | 'brand' | 'platform'
  value: string
  operator: 'AND' | 'OR' | 'NOT'
}

export interface AdvancedSearchFilters {
  item_type?: ItemType
  status?: string
  publication_year_min?: number
  publication_year_max?: number
  location?: string
}

export interface AdvancedSearchRequest {
  queries: AdvancedSearchQuery[]
  filters?: AdvancedSearchFilters
}

export interface AdvancedSearchResponse {
  items: CatalogItem[]
  total: number
  page: number
  per_page: number
  pages: number
  search_params: AdvancedSearchRequest
}

export interface SimpleAdvancedSearchRequest {
  title?: string
  author?: string
  subject?: string
  isbn?: string
  publisher?: string
  operator?: 'AND' | 'OR'
  exclude_subject?: string
  item_type?: ItemType
  status?: string
  year_min?: number
  year_max?: number
  location?: string
  page?: number
  per_page?: number
}

export interface SimpleAdvancedSearchResponse {
  results: CatalogItem[]
  total: number
  page: number
  per_page: number
  pages: number
}

// ==================== Advanced Search Functions ====================

/**
 * Advanced catalog search with Boolean operators and field-specific searches.
 * Supports AND, OR, NOT operators.
 */
export async function advancedSearch(
  request: AdvancedSearchRequest,
  page: number = 1,
  perPage: number = 20
): Promise<AdvancedSearchResponse> {
  const token = getAccessToken()
  const params = new URLSearchParams()
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())

  try {
    return await fetchApi<AdvancedSearchResponse>(`/catalog/advanced-search?${params}`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: JSON.stringify(request),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Advanced search failed')
    }
    throw new Error('Advanced search failed')
  }
}

/**
 * Simplified advanced catalog search endpoint.
 * Provides a simpler interface for common search use cases.
 */
export async function searchAdvanced(
  request: SimpleAdvancedSearchRequest
): Promise<SimpleAdvancedSearchResponse> {
  const token = getAccessToken()

  try {
    return await fetchApi<SimpleAdvancedSearchResponse>('/catalog/search/advanced', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: JSON.stringify(request),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Search failed')
    }
    throw new Error('Search failed')
  }
}

// ==================== Staff Catalog Functions ====================

/**
 * Create a new catalog item via staff endpoint.
 * Requires staff authentication.
 */
export async function staffCreateCatalogItem(
  token: string,
  item: CatalogItemCreateRequest
): Promise<CatalogItem> {
  try {
    return await fetchApi<CatalogItem>('/staff/catalog', {
      method: 'POST',
      token,
      body: JSON.stringify(item),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create catalog item')
    }
    throw new Error('Failed to create catalog item')
  }
}
