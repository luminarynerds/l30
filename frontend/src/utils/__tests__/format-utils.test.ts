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
    })
  })

  describe('formatDateTime', () => {
    it('returns fallback for missing values', () => {
      expect(formatDateTime(null)).toBe('-')
      expect(formatDateTime(undefined)).toBe('-')
    })

    it('returns fallback for invalid date strings', () => {
      expect(formatDateTime('not-a-date')).toBe('-')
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
