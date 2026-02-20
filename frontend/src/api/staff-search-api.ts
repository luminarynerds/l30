/**
 * Staff Search API Client
 *
 * Provides access to advanced unified staff search functionality
 * for searching across patrons, items, checkouts, and events.
 */

import { ApiResponse } from './types';

export interface StaffSearchMetadata {
  [key: string]: any;
}

export interface StaffSearchResult {
  id: string;
  entity_type: 'patron' | 'item' | 'checkout' | 'event';
  title: string;
  subtitle?: string;
  snippet?: string;
  url?: string;
  score: number;
  source: string;
  metadata: StaffSearchMetadata;
}

export interface StaffSearchResponse {
  query: string;
  total_results: number;
  results: StaffSearchResult[];
  page: number;
  per_page: number;
  has_more: boolean;
  suggestions: string[];
}

export interface RecentSearchesResponse {
  searches: string[];
}

/**
 * Perform unified staff search across all entities
 */
export async function unifiedSearch(
  query: string,
  options?: {
    page?: number;
    per_page?: number;
    types?: string[];
    signal?: AbortSignal;
  }
): Promise<ApiResponse<StaffSearchResponse>> {
  const params = new URLSearchParams();
  params.append('q', query);

  if (options?.page) {
    params.append('page', options.page.toString());
  }
  if (options?.per_page) {
    params.append('per_page', options.per_page.toString());
  }
  if (options?.types && options.types.length > 0) {
    params.append('types', options.types.join(','));
  }

  try {
    const response = await fetch(
      `/api/v1/staff/search/unified?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: options?.signal,
        credentials: 'include',
      }
    );

    if (!response.ok) {
      throw new Error(`Search failed: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        success: false,
        error: 'Search cancelled',
      };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Search failed',
    };
  }
}

/**
 * Get recent searches for the current user
 */
export async function getRecentSearches(
  limit?: number
): Promise<ApiResponse<RecentSearchesResponse>> {
  const params = new URLSearchParams();
  if (limit) {
    params.append('limit', limit.toString());
  }

  try {
    const response = await fetch(
      `/api/v1/staff/search/recent?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch recent searches: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch recent searches',
    };
  }
}
