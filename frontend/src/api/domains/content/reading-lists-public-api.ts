/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Public Reading Lists API Service
 *
 * Handles discovery, searching, and browsing of public reading lists
 * created by library patrons. Provides search, filtering, sorting,
 * and pagination functionality.
 */

import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Types ====================

/** Sort options for public reading lists */
export type PublicReadingListSortBy = 'newest' | 'most_popular' | 'alphabetical' | 'most_shared'

/** Creator information embedded in reading list responses */
export interface ReadingListCreator {
  id: number
  name: string
  avatar: string | null
}

/** Share statistics for a reading list */
export interface ReadingListShareStats {
  total_shares: number
  bluesky_shares: number
  mastodon_shares: number
  email_shares: number
}

/** Preview of a public reading list for discovery browsing */
export interface PublicReadingListPreview {
  id: number
  name: string
  description: string | null
  creator: ReadingListCreator
  item_count: number
  share_count: number
  share_stats: ReadingListShareStats | null
  created_at: string | null
  updated_at: string | null
}

/** Pagination information for list responses */
export interface PaginationInfo {
  total_count: number
  page: number
  per_page: number
  total_pages: number
  has_next: boolean
  has_previous: boolean
}

/** Filters applied to the current search */
export interface SearchFilters {
  search: string | null
  sort: PublicReadingListSortBy
  creator_id: number | null
}

/** Response from browse public reading lists endpoint */
export interface BrowsePublicListsResponse {
  success: boolean
  data: PublicReadingListPreview[]
  pagination: PaginationInfo
  filters: SearchFilters
}

/** Creator search result */
export interface CreatorSearchResult {
  id: number
  name: string
  avatar: string | null
  public_lists_count: number
}

/** Response from search creators endpoint */
export interface SearchCreatorsResponse {
  success: boolean
  creators: CreatorSearchResult[]
  count: number
}

/** Item within a reading list */
export interface ReadingListItem {
  id: number
  catalog_item_id: number
  title: string
  author: string | null
  isbn: string | null
  cover_image: string | null
  added_at: string | null
}

/** Detailed public reading list with items */
export interface PublicReadingListDetail {
  id: number
  name: string
  description: string | null
  creator: ReadingListCreator
  item_count: number
  share_count: number
  share_stats: ReadingListShareStats | null
  created_at: string | null
  updated_at: string | null
  items: ReadingListItem[]
}

/** Response from get public list preview endpoint */
export interface GetPublicListPreviewResponse {
  success: boolean
  list: PublicReadingListDetail
}

/** Trending list preview */
export interface TrendingListPreview {
  id: number
  name: string
  creator: ReadingListCreator
  item_count: number
  share_count: number
  created_at: string | null
}

/** Response from get trending lists endpoint */
export interface GetTrendingListsResponse {
  success: boolean
  trending: TrendingListPreview[]
  count: number
}

/** Parameters for browsing public reading lists */
export interface BrowsePublicListsParams {
  search?: string
  sort?: PublicReadingListSortBy
  creator_id?: number
  page?: number
  per_page?: number
}

// ==================== API Functions ====================

/**
 * Browse and search public reading lists.
 *
 * @param params - Optional search, sort, filter, and pagination parameters
 * @returns Paginated list of public reading lists with metadata
 */
export async function browsePublicReadingLists(
  params: BrowsePublicListsParams = {}
): Promise<BrowsePublicListsResponse> {
  const searchParams = new URLSearchParams()

  if (params.search) {
    searchParams.append('search', params.search)
  }
  if (params.sort) {
    searchParams.append('sort', params.sort)
  }
  if (params.creator_id !== undefined) {
    searchParams.append('creator_id', params.creator_id.toString())
  }
  if (params.page !== undefined) {
    searchParams.append('page', params.page.toString())
  }
  if (params.per_page !== undefined) {
    searchParams.append('per_page', params.per_page.toString())
  }

  const queryString = searchParams.toString()
  const endpoint = `/reading-lists/public${queryString ? `?${queryString}` : ''}`

  try {
    return await fetchApi<BrowsePublicListsResponse>(endpoint)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to browse public reading lists')
    }
    throw error
  }
}

/**
 * Search for creators who have public reading lists.
 *
 * Used for the creator filter dropdown in the browse UI.
 *
 * @param query - Search term for creator username
 * @param limit - Maximum number of results (1-50, default 10)
 * @returns List of matching creators with their public list counts
 */
export async function searchReadingListCreators(
  query: string,
  limit: number = 10
): Promise<SearchCreatorsResponse> {
  if (!query || query.length < 1) {
    throw new Error('Search query must be at least 1 character')
  }
  if (limit < 1 || limit > 50) {
    throw new Error('Limit must be between 1 and 50')
  }

  const searchParams = new URLSearchParams()
  searchParams.append('query', query)
  searchParams.append('limit', limit.toString())

  try {
    return await fetchApi<SearchCreatorsResponse>(
      `/reading-lists/public/search/creators?${searchParams}`
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to search for creators')
    }
    throw error
  }
}

/**
 * Get detailed preview of a public reading list.
 *
 * Shows all items in the list along with list metadata.
 * Only works for public lists.
 *
 * @param listId - The ID of the public reading list
 * @returns Detailed list information including all items
 */
export async function getPublicReadingListPreview(
  listId: number
): Promise<GetPublicListPreviewResponse> {
  try {
    return await fetchApi<GetPublicListPreviewResponse>(
      `/reading-lists/public/${listId}/preview`
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 404) {
        throw new Error('Public reading list not found')
      }
      throw new Error(error.detail || 'Failed to fetch reading list preview')
    }
    throw error
  }
}

/**
 * Get trending public reading lists based on recent shares.
 *
 * @param limit - Number of lists to return (1-50, default 10)
 * @param days - Time window in days for trending calculation (1-365, default 30)
 * @returns List of trending public reading lists
 */
export async function getTrendingReadingLists(
  limit: number = 10,
  days: number = 30
): Promise<GetTrendingListsResponse> {
  if (limit < 1 || limit > 50) {
    throw new Error('Limit must be between 1 and 50')
  }
  if (days < 1 || days > 365) {
    throw new Error('Days must be between 1 and 365')
  }

  const searchParams = new URLSearchParams()
  searchParams.append('limit', limit.toString())
  searchParams.append('days', days.toString())

  try {
    return await fetchApi<GetTrendingListsResponse>(
      `/reading-lists/public/stats/trending?${searchParams}`
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch trending reading lists')
    }
    throw error
  }
}
