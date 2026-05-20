/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest'

import {
  bannedBooksWeekFor,
  formatBannedBooksWeek,
  nextBannedBooksWeek,
} from '../bannedBooksWeek'

describe('bannedBooksWeek', () => {
  describe('bannedBooksWeekFor', () => {
    it('returns Sep 20-26 for 2026 (Sep 30 is Wed; prior Sat is Sep 26)', () => {
      const w = bannedBooksWeekFor(2026)
      expect(w.start.getMonth()).toBe(8) // September (0-indexed)
      expect(w.start.getDate()).toBe(20)
      expect(w.start.getDay()).toBe(0) // Sunday
      expect(w.end.getMonth()).toBe(8)
      expect(w.end.getDate()).toBe(26)
      expect(w.end.getDay()).toBe(6) // Saturday
    })

    it('returns Sep 22-28 for 2024 (known ALA date)', () => {
      const w = bannedBooksWeekFor(2024)
      expect(w.start.getDate()).toBe(22)
      expect(w.end.getDate()).toBe(28)
      expect(w.start.getDay()).toBe(0)
      expect(w.end.getDay()).toBe(6)
    })

    it('returns Sep 21-27 for 2025', () => {
      const w = bannedBooksWeekFor(2025)
      expect(w.start.getDate()).toBe(21)
      expect(w.end.getDate()).toBe(27)
    })

    it('returns a Sun-Sat window that ends on or before Sep 30 every year', () => {
      for (let y = 2020; y <= 2035; y++) {
        const w = bannedBooksWeekFor(y)
        expect(w.start.getMonth()).toBe(8)
        expect(w.end.getMonth()).toBe(8)
        expect(w.start.getDay()).toBe(0)
        expect(w.end.getDay()).toBe(6)
        expect(w.end.getDate()).toBeLessThanOrEqual(30)
        // The next Saturday would be in October -- confirms "last full"
        expect(w.end.getDate() + 7).toBeGreaterThan(30)
      }
    })
  })

  describe('formatBannedBooksWeek', () => {
    it('formats as "September DD-DD, YYYY"', () => {
      const w = bannedBooksWeekFor(2026)
      expect(formatBannedBooksWeek(w)).toBe('September 20-26, 2026')
    })
  })

  describe('nextBannedBooksWeek', () => {
    it('returns the current year window when "now" is before September', () => {
      const r = nextBannedBooksWeek(new Date(2026, 0, 15))
      expect(r.formatted).toBe('September 20-26, 2026')
    })

    it('returns the current year window in early October (within 6 months)', () => {
      const r = nextBannedBooksWeek(new Date(2026, 9, 5))
      expect(r.formatted).toBe('September 20-26, 2026')
    })

    it('advances to next year once the current window is >6 months past', () => {
      // May 2027 is ~8 months after Sep 26 2026 -- should roll forward
      const r = nextBannedBooksWeek(new Date(2027, 4, 1))
      expect(r.formatted).toBe('September 19-25, 2027')
    })

    it('still returns current year during BBW itself', () => {
      const r = nextBannedBooksWeek(new Date(2026, 8, 22)) // Tue of BBW
      expect(r.formatted).toBe('September 20-26, 2026')
    })

    it('handles late December (advances if >6 months past)', () => {
      // Dec 2025 is ~3 months after Sep 2025 -- still current year window
      const r = nextBannedBooksWeek(new Date(2025, 11, 31))
      expect(r.formatted).toBe('September 21-27, 2025')
    })
  })
})
