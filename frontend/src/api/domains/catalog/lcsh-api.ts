/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * LCSH (Library of Congress Subject Headings) API Service
 *
 * Provides access to controlled vocabulary subject headings for cataloging.
 * Staff-only endpoints for autocomplete, validation, and browsing of LCSH terms.
 */

import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../../../utils/tokenStore'

// ==================== Types ====================

export interface LcshSuggestion {
  heading: string
  uri?: string
  broader_term?: string
  narrower_terms?: string[]
  related_terms?: string[]
  scope_note?: string
}

export interface LcshAutocompleteResponse {
  ok: boolean
  query: string
  count: number
  suggestions: string[]
}

export interface LcshValidateResponse {
  ok: boolean
  subject: string
  is_valid: boolean
  suggestions?: string[]
}

export interface LcshBrowseResponse {
  ok: boolean
  prefix: string | null
  count: number
  subjects: string[]
}

export interface LcshAutocompleteParams {
  q: string
  limit?: number
}

export interface LcshBrowseParams {
  prefix?: string
  limit?: number
}

// ==================== API Functions ====================

const BASE_PATH = '/cataloging/subjects'

/**
 * Autocomplete subject headings using Library of Congress Subject Headings (LCSH).
 *
 * Staff-only endpoint for cataloging assistance.
 * Returns controlled vocabulary subject headings that match the query.
 *
 * @param params - Search parameters
 * @param params.q - Search query (minimum 1 character)
 * @param params.limit - Maximum results (1-50, default 10)
 */
export async function autocompleteLcshSubjects(
  params: LcshAutocompleteParams
): Promise<LcshAutocompleteResponse> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()

  searchParams.set('q', params.q)
  if (params.limit !== undefined) {
    searchParams.set('limit', params.limit.toString())
  }

  try {
    return await fetchApi<LcshAutocompleteResponse>(
      `${BASE_PATH}/autocomplete?${searchParams}`,
      { ...(token ? { token } : {}) }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 403) {
        throw new Error('Staff or admin role required for cataloging')
      }
      if (error.status === 422) {
        throw new Error('Search query must be at least 1 character')
      }
      throw new Error(error.detail || 'Failed to autocomplete subject headings')
    }
    throw error
  }
}

/**
 * Validate if a subject heading is a valid LCSH term.
 *
 * Staff-only endpoint for cataloging validation.
 * Returns whether the subject heading is in the LCSH vocabulary.
 * If not valid, also returns suggestions for similar headings.
 *
 * @param subject - The subject heading to validate
 */
export async function validateLcshSubject(
  subject: string
): Promise<LcshValidateResponse> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  searchParams.set('subject', subject)

  try {
    return await fetchApi<LcshValidateResponse>(
      `${BASE_PATH}/validate?${searchParams}`,
      { ...(token ? { token } : {}) }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 403) {
        throw new Error('Staff or admin role required for cataloging')
      }
      if (error.status === 422) {
        throw new Error('Subject heading must be at least 1 character')
      }
      throw new Error(error.detail || 'Failed to validate subject heading')
    }
    throw error
  }
}

/**
 * Browse subject headings by prefix.
 *
 * Staff-only endpoint for cataloging.
 * Useful for exploring related subject headings by topic area.
 *
 * @param params - Browse parameters
 * @param params.prefix - Browse subjects starting with this prefix (optional)
 * @param params.limit - Maximum results (1-100, default 50)
 */
export async function browseLcshSubjects(
  params: LcshBrowseParams = {}
): Promise<LcshBrowseResponse> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()

  if (params.prefix) {
    searchParams.set('prefix', params.prefix)
  }
  if (params.limit !== undefined) {
    searchParams.set('limit', params.limit.toString())
  }

  const query = searchParams.toString() ? `?${searchParams}` : ''

  try {
    return await fetchApi<LcshBrowseResponse>(
      `${BASE_PATH}/browse${query}`,
      { ...(token ? { token } : {}) }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 403) {
        throw new Error('Staff or admin role required for cataloging')
      }
      throw new Error(error.detail || 'Failed to browse subject headings')
    }
    throw error
  }
}

// ==================== Utility Functions ====================

/**
 * Get the Library of Congress authority URI for a subject heading.
 *
 * @param heading - The subject heading
 * @returns The LOC URI for the subject heading
 */
export function getLcshUri(heading: string): string {
  // Convert heading to URI-safe format (replace spaces with underscores, etc.)
  const encoded = encodeURIComponent(heading.replace(/\s+/g, '_'))
  return `https://id.loc.gov/authorities/subjects/${encoded}`
}

/**
 * Format a subject heading for display with optional scope note.
 *
 * @param heading - The subject heading
 * @param scopeNote - Optional scope note explaining the term
 * @returns Formatted display string
 */
export function formatLcshHeading(heading: string, scopeNote?: string): string {
  if (scopeNote) {
    return `${heading} (${scopeNote})`
  }
  return heading
}

/**
 * Parse a subdivided LCSH heading into its components.
 * LCSH uses "--" to separate main heading from subdivisions.
 *
 * @param heading - The full LCSH heading (e.g., "Libraries--United States--History")
 * @returns Object with main heading and subdivisions array
 */
export function parseLcshSubdivisions(heading: string): {
  mainHeading: string
  subdivisions: string[]
} {
  const parts = heading.split('--').map((part) => part.trim())
  return {
    mainHeading: parts[0] ?? '',
    subdivisions: parts.slice(1),
  }
}

/**
 * Build a subdivided LCSH heading from components.
 *
 * @param mainHeading - The main subject heading
 * @param subdivisions - Array of subdivisions (topical, geographic, chronological, form)
 * @returns Combined LCSH heading string
 */
export function buildLcshHeading(
  mainHeading: string,
  subdivisions: string[] = []
): string {
  if (subdivisions.length === 0) {
    return mainHeading
  }
  return [mainHeading, ...subdivisions].join('--')
}
