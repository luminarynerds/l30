/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest'

import { formatCurrency, formatDate, formatDateTime, formatStatus } from '../format-utils'

describe('format-utils', () => {
  describe('formatStatus', () => {
    it('converts snake_case to title case', () => {
      expect(formatStatus('written_off')).toBe('Written Off')
    })
  })

  describe('formatDate', () => {
    it('returns fallback for missing values', () => {
      expect(formatDate(null)).toBe('-')
      expect(formatDate(undefined)).toBe('-')
    })

    it('returns fallback for invalid date strings', () => {
      expect(formatDate('not-a-date')).toBe('-')
      expect(formatDate('')).toBe('-')
      expect(formatDate('2025-13-45')).toBe('-')
      expect(formatDate('abc123')).toBe('-')
    })

    it('formats valid ISO date strings correctly', () => {
      const result = formatDate('2025-03-15T12:00:00Z')
      // Result should contain month, day, year - exact format varies by locale
      expect(result).toMatch(/Mar.*15.*2025/)
    })

    it('formats valid date strings without time', () => {
      const result = formatDate('2025-06-01')
      expect(result).toMatch(/Jun.*1.*2025/)
    })
  })

  describe('formatDateTime', () => {
    it('returns fallback for missing values', () => {
      expect(formatDateTime(null)).toBe('-')
      expect(formatDateTime(undefined)).toBe('-')
    })

    it('returns fallback for invalid date strings', () => {
      expect(formatDateTime('not-a-date')).toBe('-')
      expect(formatDateTime('')).toBe('-')
      expect(formatDateTime('2025-13-45')).toBe('-')
      expect(formatDateTime('abc123')).toBe('-')
    })

    it('formats valid ISO datetime strings correctly', () => {
      const result = formatDateTime('2025-03-15T14:30:00Z')
      // Result should contain month, day, year, and time
      expect(result).toMatch(/Mar.*15.*2025/)
      expect(result).toMatch(/14.*30/)
    })

    it('formats valid date strings without time', () => {
      const result = formatDateTime('2025-06-01')
      expect(result).toMatch(/Jun.*1.*2025/)
    })
  })

  describe('formatCurrency', () => {
    it('formats numbers as USD currency string', () => {
      expect(formatCurrency(12.5)).toBe('$12.50')
    })

    it('returns fallback for nullish amount', () => {
      expect(formatCurrency(null)).toBe('-')
      expect(formatCurrency(undefined)).toBe('-')
    })
  })
})
