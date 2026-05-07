/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Federated Search API Service
 *
 * Handles communication with the federated search backend API.
 * Provides methods for executing searches, managing sources, and handling caching.
 */

import { fetchApi, isApiError } from '@/lib/api-client'
import type {
  FederatedSearchQuery,
  FederatedSearchResponse,
  SearchSourceConfig,
  SearchSource,
  FederatedSearchError,
} from '../types/federated-search.types'

// ==================== Constants ====================

const API_BASE_PATH = '/federated-search'
const REQUEST_TIMEOUT = 30000 // 30 seconds

// ==================== Types ====================

/**
 * Request abort controller for cancelling searches
 */
let searchAbortController: AbortController | null = null

// ==================== API Methods ====================

/**
 * Execute a federated search query
 *
 * @param query - The search query parameters
 * @param token - Optional authentication token
 * @returns Promise resolving to search results
 * @throws FederatedSearchError on failure
 *
 * @example
 * const results = await executeFederatedSearch({
 *   q: 'JavaScript programming',
 *   sources: ['local-catalog', 'open-library'],
 *   perPage: 20
 * })
 */
export async function executeFederatedSearch(
  query: FederatedSearchQuery,
  token?: string
): Promise<FederatedSearchResponse> {
  try {
    // Cancel any previous search
    if (searchAbortController) {
      searchAbortController.abort()
    }

    searchAbortController = new AbortController()
    const { signal } = searchAbortController
    const timeout = query.timeout || REQUEST_TIMEOUT

    // Build query parameters
    const params = new URLSearchParams()
    params.set('q', query.q)
    params.set('page', (query.page ?? 1).toString())
    params.set('per_page', (query.perPage ?? 20).toString())
    params.set('sort_by', query.sortBy ?? 'relevance')
    params.set('sort_direction', query.sortDirection ?? 'desc')

    if (query.sources && query.sources.length > 0) {
      params.set('sources', query.sources.join(','))
    }

    if (query.filters) {
      if (query.filters.yearFrom) params.set('year_from', query.filters.yearFrom.toString())
      if (query.filters.yearTo) params.set('year_to', query.filters.yearTo.toString())
      if (query.filters.itemTypes) params.set('item_types', query.filters.itemTypes.join(','))
      if (query.filters.languages) params.set('languages', query.filters.languages.join(','))
      if (query.filters.availability) params.set('availability', query.filters.availability)
      if (query.filters.minRating) params.set('min_rating', query.filters.minRating.toString())
      if (query.filters.subjects) params.set('subjects', query.filters.subjects.join(','))
      if (query.filters.authors) params.set('authors', query.filters.authors.join(','))
    }

    const response = await Promise.race([
      fetchApi<FederatedSearchResponse>(`${API_BASE_PATH}/search?${params}`, { ...(token ? { token } : {}), signal }),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(createFederatedSearchError('timeout', 'Search request timed out')),
          timeout
        )
      ),
    ])

    return response
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'AbortError') {
      throw createFederatedSearchError('timeout', 'Search was cancelled')
    }

    if (isApiError(error)) {
      if (error.status === 400) {
        throw createFederatedSearchError('invalid-query', error.detail || 'Invalid search query')
      }
      if (error.status === 403) {
        throw createFederatedSearchError('permission-denied', 'You do not have permission to search these sources')
      }
      if (error.status >= 500) {
        throw createFederatedSearchError('network', 'Search service is temporarily unavailable')
      }
    }

    throw createFederatedSearchError('unknown', 'An unexpected error occurred during search')
  }
}

/**
 * Get available search sources
 *
 * @param token - Optional authentication token
 * @returns Promise resolving to array of source configurations
 *
 * @example
 * const sources = await getAvailableSources()
 * console.log(sources.map(s => s.name))
 */
export async function getAvailableSources(token?: string): Promise<SearchSourceConfig[]> {
  try {
    return await fetchApi<SearchSourceConfig[]>(`${API_BASE_PATH}/sources`, token ? { token } : {})
  } catch (error: unknown) {
    if (isApiError(error) && error.status === 404) {
      return getDefaultSources()
    }
    throw createFederatedSearchError('network', 'Failed to fetch available sources')
  }
}

/**
 * Get configuration for a specific source
 *
 * @param source - Source ID
 * @param token - Optional authentication token
 * @returns Promise resolving to source configuration
 *
 * @example
 * const config = await getSourceConfig('open-library')
 */
export async function getSourceConfig(source: SearchSource, token?: string): Promise<SearchSourceConfig> {
  try {
    return await fetchApi<SearchSourceConfig>(`${API_BASE_PATH}/sources/${source}`, token ? { token } : {})
  } catch (_error: unknown) {
    throw createFederatedSearchError('network', `Failed to fetch configuration for source: ${source}`)
  }
}

/**
 * Test connectivity and health of a search source
 *
 * @param source - Source ID to test
 * @param token - Optional authentication token
 * @returns Promise resolving to health status
 *
 * @example
 * const health = await testSourceHealth('open-library')
 * console.log(health.status) // 'healthy', 'degraded', or 'unhealthy'
 */
export async function testSourceHealth(
  source: SearchSource,
  token?: string
): Promise<{ source: SearchSource; status: 'healthy' | 'degraded' | 'unhealthy'; responseTimeMs: number }> {
  try {
    const start = performance.now()
    await fetchApi(`${API_BASE_PATH}/sources/${source}/health`, token ? { token } : {})
    const responseTimeMs = Math.round(performance.now() - start)

    return { source, status: 'healthy', responseTimeMs }
  } catch (_error: unknown) {
    return { source, status: 'unhealthy', responseTimeMs: REQUEST_TIMEOUT }
  }
}

/**
 * Get popular searches (trending queries)
 *
 * @param limit - Maximum number of results
 * @param token - Optional authentication token
 * @returns Promise resolving to array of trending queries
 *
 * @example
 * const trending = await getPopularSearches(10)
 */
export async function getPopularSearches(limit = 10, token?: string): Promise<string[]> {
  try {
    const result = await fetchApi<{ searches: string[] }>(
      `${API_BASE_PATH}/popular?limit=${limit}`, token ? { token } : {})
    return result.searches
  } catch (_error: unknown) {
    return []
  }
}

/**
 * Get search suggestions based on partial query
 *
 * @param partial - Partial search query
 * @param sources - Sources to get suggestions from (optional)
 * @param token - Optional authentication token
 * @returns Promise resolving to array of suggestions
 *
 * @example
 * const suggestions = await getSearchSuggestions('java')
 */
export async function getSearchSuggestions(
  partial: string,
  sources?: SearchSource[],
  token?: string
): Promise<string[]> {
  try {
    const params = new URLSearchParams()
    params.set('q', partial)
    if (sources && sources.length > 0) {
      params.set('sources', sources.join(','))
    }

    const result = await fetchApi<{ suggestions: string[] }>(
      `${API_BASE_PATH}/suggestions?${params}`, token ? { token } : {})
    return result.suggestions
  } catch (_error: unknown) {
    return []
  }
}

/**
 * Get advanced search filters/facets
 *
 * @param sources - Sources to get filters from
 * @param token - Optional authentication token
 * @returns Promise resolving to available filters
 *
 * @example
 * const filters = await getSearchFilters(['local-catalog', 'open-library'])
 */
export async function getSearchFilters(
  sources: SearchSource[],
  token?: string
): Promise<{
  years: { min: number; max: number }
  itemTypes: { value: string; label: string; count: number }[]
  languages: { value: string; label: string; count: number }[]
}> {
  try {
    const params = new URLSearchParams()
    if (sources.length > 0) {
      params.set('sources', sources.join(','))
    }

    return await fetchApi(
      `${API_BASE_PATH}/filters?${params}`, token ? { token } : {})
  } catch (_error: unknown) {
    return {
      years: { min: 1900, max: new Date().getFullYear() },
      itemTypes: [],
      languages: [],
    }
  }
}

/**
 * Cancel the current search operation
 *
 * @example
 * // Start a search
 * const searchPromise = executeFederatedSearch({ q: 'test' })
 *
 * // Cancel it after 2 seconds
 * setTimeout(() => cancelCurrentSearch(), 2000)
 */
export function cancelCurrentSearch(): void {
  if (searchAbortController) {
    searchAbortController.abort()
    searchAbortController = null
  }
}

// ==================== Utility Functions ====================

/**
 * Create a FederatedSearchError
 *
 * @internal
 */
function createFederatedSearchError(
  code: FederatedSearchError['code'],
  message: string,
  details?: Record<string, unknown>
): FederatedSearchError {
  return { code, message, ...(details !== undefined ? { details } : {}) }
}

/**
 * Get default search sources when API is unavailable
 *
 * @internal
 */
function getDefaultSources(): SearchSourceConfig[] {
  return [
    {
      id: 'local-catalog',
      name: 'Local Catalog',
      description: 'Search your library catalog',
      icon: 'database',
      enabled: true,
      requiresAuth: false,
      averageConfidence: 95,
      estimatedResponseTime: 200,
    },
    {
      id: 'open-library',
      name: 'Open Library',
      description: 'Open Library (community-maintained catalog)',
      icon: 'globe',
      enabled: true,
      requiresAuth: false,
      averageConfidence: 85,
      estimatedResponseTime: 1000,
    },
    {
      id: 'google-books',
      name: 'Google Books',
      description: 'Google Books metadata and previews',
      icon: 'book',
      enabled: true,
      requiresAuth: false,
      averageConfidence: 90,
      estimatedResponseTime: 800,
    },
    {
      id: 'worldcat',
      name: 'WorldCat',
      description: 'WorldCat library federation',
      icon: 'network',
      enabled: false,
      requiresAuth: true,
      averageConfidence: 92,
      estimatedResponseTime: 2000,
    },
    {
      id: 'isbn-search',
      name: 'ISBN Search',
      description: 'ISBN-based search and metadata',
      icon: 'barcode',
      enabled: false,
      requiresAuth: false,
      averageConfidence: 98,
      estimatedResponseTime: 500,
    },
  ]
}

// ==================== Type Exports ====================

export type { FederatedSearchQuery, FederatedSearchResponse, SearchSourceConfig, SearchSource }