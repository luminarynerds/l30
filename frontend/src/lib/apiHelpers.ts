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

export function hasApiErrorDetail(
  error: unknown
): error is { detail: string | unknown } {
  return error !== null && typeof error === 'object' && 'detail' in error
}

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
