/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Centralized utility functions for the LSC frontend
 */

import { parseDate } from './format-utils'

/**
 * Safely extract the first character of a string for use as an initial
 * Returns the uppercase first character, or a fallback character if the string is null/empty
 */
export function safeInitial(value: string | null | undefined, fallback: string = '?'): string {
  if (!value || typeof value !== 'string') return fallback
  const trimmed = value.trim()
  return trimmed.charAt(0).toUpperCase() || fallback
}

/**
 * Utility function to conditionally combine class names
 * Similar to 'clsx' or 'classnames' library but lightweight
 */
type ClsxValue = string | boolean | undefined | null | Record<string, boolean | undefined> | ClsxValue[]

export function clsx(...classes: ClsxValue[]): string {
  const result: string[] = []
  for (const cls of classes) {
    if (!cls) continue
    if (typeof cls === 'string') {
      result.push(cls)
    } else if (Array.isArray(cls)) {
      const inner = clsx(...cls)
      if (inner) result.push(inner)
    } else if (typeof cls === 'object') {
      for (const [key, val] of Object.entries(cls)) {
        if (val) result.push(key)
      }
    }
  }
  return result.join(' ')
}

/**
 * Format a date string to a readable format.
 *
 * Uses the long-month locale format (e.g. "September 1, 2025"). For the
 * short-month variant ("Sep 1, 2025") used by staff pages, see
 * {@link import('./format-utils').formatDate} in `format-utils.ts`.
 *
 * Returns '' for nullish input and 'Invalid date' for unparseable strings,
 * preserving prior caller behavior.
 */
export function formatDate(dateString: string | Date | null | undefined): string {
  if (dateString === null || dateString === undefined || dateString === '') return ''
  const date = parseDate(dateString)
  if (date === null) return 'Invalid date'

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Format a date and time string.
 */
export function formatDateTime(dateString: string | Date | null | undefined): string {
  if (dateString === null || dateString === undefined || dateString === '') return ''
  const date = parseDate(dateString)
  if (date === null) return 'Invalid date'

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Truncate text to a specific length
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '...'
}

/**
 * Debounce function for handling frequent events
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  return function (...args: Parameters<T>) {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => {
      func(...args)
      timeout = null
    }, wait)
  }
}

/**
 * Capitalize first letter of a string
 */
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Safely capitalize first letter of a string that may be null/undefined
 */
export function capitalizeFirst(str: string | null | undefined, fallback = ''): string {
  if (!str || typeof str !== 'string') return fallback
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Check if a value is empty (null, undefined, empty string, or empty array)
 */
export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim().length === 0
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === 'object') return Object.keys(value).length === 0
  return false
}

/**
 * Check if a date is overdue (in the past)
 */
export function isOverdue(dateString: string | Date): boolean {
  const date = parseDate(dateString)
  if (date === null) return false
  return date < new Date()
}
