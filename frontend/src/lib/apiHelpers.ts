/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
/**
 * API Helper Utilities
 * Centralized utilities for common API operations, error handling, and query string building
 */

import { isApiError } from '@/lib/api-client'

/**
 * Builds a query string from a parameters object
 * @param params - Object with query parameters
 * @returns Query string starting with '?' or empty string if no params
 *
 * @example
 * buildQueryString({ page: 1, limit: 20, search: 'test' })
 * // Returns: '?page=1&limit=20&search=test'
 */
export function buildQueryString(
  params: Record<string, string | number | boolean | null | undefined>
): string {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    // Skip null and undefined values
    if (value === null || value === undefined) {
      return
    }

    // Convert boolean to string representation
    const stringValue =
      typeof value === 'boolean' ? (value ? 'true' : 'false') : String(value)

    searchParams.set(key, stringValue)
  })

  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

/**
 * Builds a query string from array of key-value pairs
 * Useful for dynamic parameter building
 *
 * @param entries - Array of [key, value] pairs
 * @returns Query string starting with '?' or empty string if no params
 *
 * @example
 * buildQueryStringFromEntries([['page', 1], ['search', 'test']])
 * // Returns: '?page=1&search=test'
 */
export function buildQueryStringFromEntries(
  entries: Array<[string, string | number | boolean | null | undefined]>
): string {
  const params: Record<string, string | number | boolean> = {}

  entries.forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      params[key] = value
    }
  })

  return buildQueryString(params)
}

/**
 * Safe API error handler that extracts error message and ensures consistent error handling
 *
 * @param error - Unknown error object
 * @param defaultMessage - Fallback message if error details cannot be extracted
 * @returns Error message string
 *
 * @example
 * try {
 *   await fetchApi(...)
 * } catch (error) {
 *   const message = extractErrorMessage(error, 'Operation failed')
 *   toast.error(message)
 * }
 */
export function extractErrorMessage(
  error: unknown,
  defaultMessage: string
): string {
  // Handle Error objects
  if (error instanceof Error) {
    return error.message || defaultMessage
  }

  // Handle API error objects from api-client
  if (isApiError(error)) {
    return error.detail || defaultMessage
  }

  // Handle string errors
  if (typeof error === 'string') {
    return error
  }

  // Handle objects with detail property
  if (error && typeof error === 'object' && 'detail' in error) {
    const detail = (error as Record<string, unknown>).detail
    if (typeof detail === 'string') {
      return detail
    }
  }

  // Handle objects with message property
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as Record<string, unknown>).message
    if (typeof message === 'string') {
      return message
    }
  }

  return defaultMessage
}

/**
 * Type guard to check if error is an API error with detail field
 *
 * @param error - Error to check
 * @returns True if error has an API detail field
 */
export function hasApiErrorDetail(
  error: unknown
): error is { detail: string | unknown } {
  return error !== null && typeof error === 'object' && 'detail' in error
}

/**
 * Wraps an API call with consistent error handling
 * Use as an alternative to manual try-catch blocks
 *
 * @param apiCall - Async function that makes the API call
 * @param errorMessage - Error message to show if call fails
 * @returns Result or null if error occurred
 *
 * @example
 * const user = await fetchApiSafe(
 *   () => fetchApi<User>('/users/1'),
 *   'Failed to fetch user'
 * )
 */
export async function fetchApiSafe<T>(
  apiCall: () => Promise<T>,
  _errorMessage: string
): Promise<T | null> {
  try {
    return await apiCall()
  } catch (error: unknown) {
    Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    return null
  }
}

/**
 * Wraps an API call and throws error with extracted message
 * Use when you want to handle the error in catch block with proper message
 *
 * @param apiCall - Async function that makes the API call
 * @param errorMessageFallback - Fallback message if error details cannot be extracted
 * @returns The API result
 * @throws Error with extracted message
 *
 * @example
 * try {
 *   const user = await fetchApiWithErrorHandling(
 *     () => fetchApi<User>('/users/1'),
 *     'Failed to fetch user'
 *   )
 * } catch (error) {
 *   // error.message contains the extracted error details
 *   toast.error(error.message)
 * }
 */
export async function fetchApiWithErrorHandling<T>(
  apiCall: () => Promise<T>,
  errorMessageFallback: string
): Promise<T> {
  try {
    return await apiCall()
  } catch (error: unknown) {
    const message = extractErrorMessage(error, errorMessageFallback)
    throw new Error(message)
  }
}

/**
 * Combines multiple optional query parameters efficiently
 * Ignores empty strings and filters out falsy values
 *
 * @param baseUrl - Base URL for the endpoint
 * @param params - Query parameters object
 * @returns Complete URL with query string
 *
 * @example
 * buildApiUrl('/users', { search: 'john', page: 1, inactive: '' })
 * // Returns: '/users?search=john&page=1'
 */
export function buildApiUrl(
  baseUrl: string,
  params?: Record<string, string | number | boolean | null | undefined>
): string {
  if (!params) {
    return baseUrl
  }

  const query = buildQueryString(params)
  return `${baseUrl}${query}`
}

/**
 * Paginates array of items locally
 * Useful for mock data or small datasets that don't require server pagination
 *
 * @param items - Array to paginate
 * @param page - Current page (1-indexed)
 * @param perPage - Items per page
 * @returns Paginated result with metadata
 *
 * @example
 * const result = paginateArray([1,2,3,4,5], 2, 2)
 * // Returns: { items: [3, 4], page: 2, total: 5, perPage: 2 }
 */
export function paginateArray<T>(
  items: T[],
  page = 1,
  perPage = 20
): { items: T[]; page: number; total: number; perPage: number } {
  const total = items.length
  const startIndex = (page - 1) * perPage
  const endIndex = startIndex + perPage
  const paginatedItems = items.slice(startIndex, endIndex)

  return {
    items: paginatedItems,
    page,
    total,
    perPage,
  }
}
