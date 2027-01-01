/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi, isApiError } from '@/lib/api-client'
import type { SearchFacets } from '@/api/domains/catalog/catalog-api'

/**
 * Empty facets payload mirroring the deployed backend shape. Returned when
 * the parallel facets fetch fails so the main search still renders.
 */
export const EMPTY_FACETS: SearchFacets = {
  item_type: [],
  status: [],
  publication_year: [],
  location: [],
  subject: [],
  author: [],
  series: [],
}

// ==================== Unified Search Types ====================

export type ContentSource = 'local' | 'palace' | 'indie'

export type ContentFormat =
  | 'book'
  | 'ebook'
  | 'audiobook'
  | 'dvd'
  | 'bluray'
  | 'cd'
  | 'vinyl'
  | 'magazine'
  | 'game'
  | 'equipment'
  | 'kit'
  | 'tool'
  | 'video_streaming'
  | 'music'

export interface RelatedSourceInfo {
  source: string
  source_id: string
  format: string
  is_available: boolean
  formats_available: string[]
}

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
  status?: string | null
  available_for_hold?: boolean | null
  is_large_print?: boolean
  copies_available: number | null
  copies_total: number | null
  hold_count: number | null
  estimated_wait_days: number | null
  download_formats: string[]
  relevance_score: number
  related_sources: RelatedSourceInfo[]
}

export interface UnifiedSearchResponse {
  query: string
  total_results: number
  results: UnifiedSearchResult[]
  sources_searched: string[]
  source_counts: Record<string, number>
  search_time_ms: number
  has_more: boolean
  /**
   * True when the user's query consisted entirely of English FTS stopwords
   * (the, of, and, ...). The backend falls through to an unfiltered browse
   * in this case; the UI should show a banner explaining the query was
   * ignored rather than silently surfacing the broader result set.
   *
   * Only populated by the /catalog/search fallback path -- the unified
   * search endpoint does not currently emit this flag, so callers should
   * treat undefined as false.
   */
  query_was_all_stopwords?: boolean
}

export interface QuickSearchSuggestion {
  id: string
  title: string
  author: string | null
  format: string
  source: string
  is_available: boolean
  cover_url: string | null
}

export interface QuickSearchResponse {
  query: string
  suggestions: QuickSearchSuggestion[]
}

export interface SearchSourceInfo {
  id: string
  name: string
  description: string
  enabled: boolean
}

export interface SearchFormatInfo {
  id: string
  name: string
}

export interface AvailableSourcesResponse {
  sources: SearchSourceInfo[]
  formats: SearchFormatInfo[]
}

export interface UnifiedItemDetailsResponse {
  item: UnifiedSearchResult
  availability_summary: {
    any_available: boolean
    sources_with_item: string[]
  }
}

export interface UnifiedSearchParams {
  query: string
  sources?: ContentSource[]
  formats?: ContentFormat[]
  available_only?: boolean
  deduplicate?: boolean
  year_min?: number
  year_max?: number
  limit?: number
  offset?: number
  sort_by?: string
  sort_direction?: string
  min_lexile?: number | null
  max_lexile?: number | null
  min_pages?: number
  max_pages?: number
  // ISO 639-2/B codes (eng, spa, fre, ...). year/lexile/language are all
  // forwarded to /search/unified, which now honors them (local via BIBFRAME;
  // indie dropped when lexile/language is set).
  language?: string[]
  /** Drops indie source (large-print is a physical-book property). */
  is_large_print?: boolean
  is_new?: boolean
  /**
   * #889: Filter by holdability. When true, returns only items where placing a
   * hold is meaningful (i.e. not lost/withdrawn/missing/reference/restricted).
   * Both search endpoints restrict this filter to the local collection.
   */
  available_for_hold?: boolean
  /** Free-text publisher contains-match (local source only). */
  publisher?: string
  /** Free-text location/shelf contains-match (local source only). */
  location?: string
  /** Sidebar subject facets (local source only). Exact-label match; AND-joined across facets; capped at 20. */
  subject_facets?: string[]
  /** Sidebar author facets (local source only). Exact-match; capped at 20. */
  author_facets?: string[]
  /** Sidebar series facets (local source only). Exact-match; capped at 20. */
  series_facets?: string[]
}

export interface QuickSearchParams {
  query: string
  limit?: number
}

// ==================== Unified Search Functions ====================

// These filters apply to all three requests. Keeping their encoding together
// prevents the sidebar and the fallback endpoint from counting different books.
function searchFilters(params: UnifiedSearchParams): URLSearchParams {
  const filters = new URLSearchParams()
  for (const key of [
    'year_min', 'year_max', 'min_lexile', 'max_lexile', 'min_pages', 'max_pages',
    'is_large_print', 'is_new', 'available_for_hold', 'publisher', 'location',
  ] as const) {
    const value = params[key]
    if (value != null && value !== '') filters.set(key, String(value))
  }
  for (const key of ['language', 'subject_facets', 'author_facets', 'series_facets'] as const) {
    for (const value of params[key] ?? []) filters.append(key, value)
  }
  return filters
}

function localCatalogFilters(params: UnifiedSearchParams): URLSearchParams | null {
  if (params.sources?.length && !params.sources.includes('local')) return null
  const filters = searchFilters(params)
  if (params.query && params.query !== '*') filters.set('q', params.query)
  if (params.formats?.length) {
    const local = params.formats.filter(format => format !== 'video_streaming' && format !== 'music')
    if (!local.length) return null
    if (local.length === 1) filters.set('item_type', local[0]!)
    else for (const format of local) filters.append('item_types', format)
  }
  if (params.available_only) filters.set('status', 'available')
  filters.set('group_titles', String(params.deduplicate !== false))
  return filters
}

export async function unifiedSearch(
  params: UnifiedSearchParams
): Promise<UnifiedSearchResponse> {
  const urlParams = searchFilters(params)
  urlParams.set('q', params.query)
  if (params.sources?.length) urlParams.set('sources', params.sources.join(','))
  if (params.formats?.length) urlParams.set('formats', params.formats.join(','))
  for (const key of ['available_only', 'deduplicate', 'limit', 'offset', 'sort_by', 'sort_direction'] as const) {
    if (params[key] != null) urlParams.set(key, String(params[key]))
  }

  let fallbackParams
  try {
    // /search/unified now honors year/lexile/language. A successful call is
    // authoritative, including a zero-result response (drop-source can
    // legitimately empty a source). /catalog/search remains only as an
    // outage resilience net in the catch below.
    return await fetchApi<UnifiedSearchResponse>(`/search/unified?${urlParams}`)
  } catch (error) {
    fallbackParams = localCatalogFilters(params)
    if (!fallbackParams) throw error
  }

  if (params.limit !== undefined) fallbackParams.set('per_page', String(params.limit))
  if (params.offset !== undefined) {
    const page = Math.floor(params.offset / (params.limit || 20)) + 1
    fallbackParams.set('page', String(page))
  }
  if (params.sort_by) fallbackParams.set('sort_by', params.sort_by)
  if (params.sort_direction) fallbackParams.set('sort_direction', params.sort_direction)

  const qs = fallbackParams.toString()
  const catalogResponse = await fetchApi<{
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    items: Array<Record<string, any>>
    total: number
    page: number
    per_page: number
    pages: number
    query_was_all_stopwords?: boolean
  }>(`/catalog/search${qs ? `?${qs}` : ''}`)

  const results: UnifiedSearchResult[] = catalogResponse.items.map((item) => ({
    id: String(item.id),
    source: 'local',
    source_id: String(item.id),
    title: item.title || '',
    author: item.author || null,
    authors: item.author ? [item.author] : [],
    format: item.item_type || 'book',
    format_details: [],
    description: item.description || null,
    cover_url: item.cover_url || null,
    isbn: item.isbn || null,
    publisher: item.publisher || null,
    publication_year: item.publication_year || null,
    subjects: Array.isArray(item.subjects)
      ? item.subjects
      : typeof item.subjects === 'string' ? item.subjects.split(',').map(s => s.trim()).filter(Boolean) : [],
    language: null,
    is_available: item.status === 'available',
    status: item.status,
    available_for_hold: item.available_for_hold,
    is_large_print: item.is_large_print ?? false,
    copies_available: null,
    copies_total: null,
    hold_count: null,
    estimated_wait_days: null,
    download_formats: [],
    relevance_score: 1,
    related_sources: [],
  }))

  return {
    query: params.query,
    total_results: catalogResponse.total,
    results,
    sources_searched: ['local'],
    source_counts: { local: catalogResponse.total },
    search_time_ms: 0,
    has_more: catalogResponse.page < catalogResponse.pages,
    query_was_all_stopwords: catalogResponse.query_was_all_stopwords ?? false,
  }
}


export async function fetchCatalogFacets(
  params: UnifiedSearchParams
): Promise<SearchFacets> {
  const qp = localCatalogFilters(params)
  if (!qp) return EMPTY_FACETS
  qp.set('include_facets', 'true')
  qp.set('per_page', '1')

  const response = await fetchApi<{
    facets?: SearchFacets
  }>(`/catalog/search?${qp}`)

  return response.facets ?? EMPTY_FACETS
}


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

export async function quickSearch(
  params: QuickSearchParams
): Promise<QuickSearchResponse> {
  const urlParams = new URLSearchParams()

  urlParams.set('q', params.query)

  if (params.limit !== undefined) {
    urlParams.set('limit', String(params.limit))
  }

  // Skip unified search for browse-all queries — catalog handles these better
  if (params.query === "*") {
    return {
      query: params.query,
      suggestions: [],
    }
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

export function getSourceLabel(source: ContentSource | string): string {
  const labels: Record<string, string> = {
    local: 'Physical Catalog',
    palace: 'Palace Project',
    indie: 'eBooks',
  }
  return labels[source] || source
}

export function getFormatLabel(format: ContentFormat | string): string {
  const labels: Record<string, string> = {
    book: 'Physical Book',
    ebook: 'eBook',
    audiobook: 'Audiobook',
    dvd: 'DVD',
    bluray: 'Blu-ray',
    cd: 'CD',
    vinyl: 'Vinyl',
    magazine: 'Magazine',
    game: 'Game',
    equipment: 'Equipment',
    kit: 'Kit',
    tool: 'Tool',
    video_streaming: 'Streaming Video',
    music: 'Music',
  }
  return labels[format] || format
}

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

export function hasMultipleSources(result: UnifiedSearchResult): boolean {
  return result.related_sources.length > 0
}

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
