import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Unified Search Types ====================

/**
 * Content sources available for unified search
 */
export type ContentSource = 'local' | 'overdrive' | 'hoopla' | 'kanopy' | 'indie'

/**
 * Content formats available for filtering
 */
export type ContentFormat =
  | 'book'
  | 'ebook'
  | 'audiobook'
  | 'dvd'
  | 'bluray'
  | 'cd'
  | 'magazine'
  | 'video_streaming'
  | 'music'

/**
 * Information about a related source for a search result
 */
export interface RelatedSourceInfo {
  source: string
  source_id: string
  format: string
  is_available: boolean
  formats_available: string[]
}

/**
 * A single unified search result
 */
export interface UnifiedSearchResult {
  id: string
  source: string
  source_id: string
  title: string
  author: string | null
  authors: string[]
  format: string
  format_details: string[]
  description: string | null
  cover_url: string | null
  isbn: string | null
  publisher: string | null
  publication_year: number | null
  subjects: string[]
  language: string | null
  is_available: boolean
  copies_available: number | null
  copies_total: number | null
  hold_count: number | null
  estimated_wait_days: number | null
  download_formats: string[]
  relevance_score: number
  related_sources: RelatedSourceInfo[]
}

/**
 * Response from unified search endpoint
 */
export interface UnifiedSearchResponse {
  query: string
  total_results: number
  results: UnifiedSearchResult[]
  sources_searched: string[]
  source_counts: Record<string, number>
  search_time_ms: number
  has_more: boolean
}

/**
 * A quick search suggestion item
 */
export interface QuickSearchSuggestion {
  id: string
  title: string
  author: string | null
  format: string
  source: string
  is_available: boolean
  cover_url: string | null
}

/**
 * Response from quick search (autocomplete) endpoint
 */
export interface QuickSearchResponse {
  query: string
  suggestions: QuickSearchSuggestion[]
}

/**
 * Information about a search source
 */
export interface SearchSourceInfo {
  id: string
  name: string
  description: string
  enabled: boolean
}

/**
 * Information about a content format
 */
export interface SearchFormatInfo {
  id: string
  name: string
}

/**
 * Response from available sources endpoint
 */
export interface AvailableSourcesResponse {
  sources: SearchSourceInfo[]
  formats: SearchFormatInfo[]
}

/**
 * Item details with availability summary
 */
export interface UnifiedItemDetailsResponse {
  item: UnifiedSearchResult
  availability_summary: {
    any_available: boolean
    sources_with_item: string[]
  }
}

/**
 * Parameters for unified search
 */
export interface UnifiedSearchParams {
  query: string
  sources?: ContentSource[]
  formats?: ContentFormat[]
  available_only?: boolean
  deduplicate?: boolean
  limit?: number
  offset?: number
}

/**
 * Parameters for quick search
 */
export interface QuickSearchParams {
  query: string
  limit?: number
}

// ==================== Unified Search Functions ====================

/**
 * Search across all library content sources.
 *
 * This endpoint provides unified search across:
 * - Local catalog: Physical books, DVDs, CDs, etc.
 * - OverDrive: Digital ebooks and audiobooks
 * - Hoopla: Streaming movies, music, audiobooks
 * - Kanopy: Streaming films and documentaries
 * - Indie: Self-published ebooks
 *
 * Results are automatically deduplicated by ISBN, so a title available
 * in both physical and digital formats appears as one result with
 * availability information for all sources.
 */
export async function unifiedSearch(
  params: UnifiedSearchParams
): Promise<UnifiedSearchResponse> {
  const urlParams = new URLSearchParams()

  urlParams.set('q', params.query)

  if (params.sources && params.sources.length > 0) {
    urlParams.set('sources', params.sources.join(','))
  }

  if (params.formats && params.formats.length > 0) {
    urlParams.set('formats', params.formats.join(','))
  }

  if (params.available_only !== undefined) {
    urlParams.set('available_only', String(params.available_only))
  }

  if (params.deduplicate !== undefined) {
    urlParams.set('deduplicate', String(params.deduplicate))
  }

  if (params.limit !== undefined) {
    urlParams.set('limit', String(params.limit))
  }

  if (params.offset !== undefined) {
    urlParams.set('offset', String(params.offset))
  }

  try {
    return await fetchApi<UnifiedSearchResponse>(`/search/unified?${urlParams}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Unified search failed')
    }
    throw new Error('Failed to perform unified search')
  }
}

/**
 * Get list of available search sources and their status.
 *
 * Returns information about which content sources are configured
 * and available for searching, along with supported formats.
 */
export async function getAvailableSources(): Promise<AvailableSourcesResponse> {
  try {
    return await fetchApi<AvailableSourcesResponse>('/search/unified/sources')
  } catch {
    // Return default empty response on error
    return {
      sources: [],
      formats: [],
    }
  }
}

/**
 * Quick search for autocomplete suggestions.
 *
 * Returns a lightweight list of title/author suggestions
 * for use in search-as-you-type interfaces.
 */
export async function quickSearch(
  params: QuickSearchParams
): Promise<QuickSearchResponse> {
  const urlParams = new URLSearchParams()

  urlParams.set('q', params.query)

  if (params.limit !== undefined) {
    urlParams.set('limit', String(params.limit))
  }

  try {
    return await fetchApi<QuickSearchResponse>(`/search/unified/quick?${urlParams}`)
  } catch {
    // Return empty suggestions on error
    return {
      query: params.query,
      suggestions: [],
    }
  }
}

/**
 * Get detailed information about a specific item.
 *
 * Retrieves full details including availability across all sources
 * for items that may have the same ISBN.
 */
export async function getUnifiedItemDetails(
  source: ContentSource,
  sourceId: string
): Promise<UnifiedItemDetailsResponse | null> {
  try {
    return await fetchApi<UnifiedItemDetailsResponse>(
      `/search/unified/item/${encodeURIComponent(source)}/${encodeURIComponent(sourceId)}`
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 404) {
        return null
      }
      throw new Error(error.detail || 'Failed to get item details')
    }
    return null
  }
}

// ==================== Helper Functions ====================

/**
 * Get a human-readable label for a content source
 */
export function getSourceLabel(source: ContentSource | string): string {
  const labels: Record<string, string> = {
    local: 'Physical Catalog',
    overdrive: 'OverDrive/Libby',
    hoopla: 'Hoopla',
    kanopy: 'Kanopy',
    indie: 'Indie Ebooks',
  }
  return labels[source] || source
}

/**
 * Get a human-readable label for a content format
 */
export function getFormatLabel(format: ContentFormat | string): string {
  const labels: Record<string, string> = {
    book: 'Physical Book',
    ebook: 'eBook',
    audiobook: 'Audiobook',
    dvd: 'DVD',
    bluray: 'Blu-ray',
    cd: 'CD',
    magazine: 'Magazine',
    video_streaming: 'Streaming Video',
    music: 'Music',
  }
  return labels[format] || format
}

/**
 * Get availability badge info for a search result
 */
export function getSearchResultAvailability(result: UnifiedSearchResult): {
  text: string
  variant: 'success' | 'warning' | 'error'
} {
  if (result.is_available) {
    if (result.copies_available !== null && result.copies_available > 0) {
      return {
        text: `${result.copies_available} available`,
        variant: 'success',
      }
    }
    return { text: 'Available', variant: 'success' }
  }

  if (result.hold_count !== null && result.hold_count > 0) {
    if (result.estimated_wait_days !== null) {
      return {
        text: `~${result.estimated_wait_days} day wait`,
        variant: 'warning',
      }
    }
    return {
      text: `${result.hold_count} holds`,
      variant: 'warning',
    }
  }

  return { text: 'Unavailable', variant: 'error' }
}

/**
 * Check if a result has related sources (available in multiple formats/sources)
 */
export function hasMultipleSources(result: UnifiedSearchResult): boolean {
  return result.related_sources.length > 0
}

/**
 * Get all sources where an item is available
 */
export function getAvailableSourcesToList(result: UnifiedSearchResult): string[] {
  const sources: string[] = []

  if (result.is_available) {
    sources.push(result.source)
  }

  for (const related of result.related_sources) {
    if (related.is_available) {
      sources.push(related.source)
    }
  }

  return sources
}
