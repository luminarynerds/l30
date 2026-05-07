/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest'
import { summarizePositivity } from '../../pages/StaffPositivityHubPage'

describe('summarizePositivity', () => {
  it('returns empty state when no complaints and no praise are logged', () => {
    const result = summarizePositivity(0, 0)

    expect(result.praiseCount).toBe(0)
    expect(result.ratioLabel).toBe('No entries yet')
  })

  it('returns all-praise state when no complaints are logged', () => {
    const result = summarizePositivity(5, 0)

    expect(result.praiseCount).toBe(5)
    expect(result.ratioLabel).toBe('All praise this month')
  })

  it('calculates praise-to-complaint ratio for balanced tracking', () => {
    const result = summarizePositivity(3, 2)

    expect(result.praiseCount).toBe(3)
    expect(result.ratioLabel).toBe('1.5:1 praise-to-complaint')
  })

  it('handles 1:1 ratio', () => {
    const result = summarizePositivity(4, 4)

    expect(result.praiseCount).toBe(4)
    expect(result.ratioLabel).toBe('1.0:1 praise-to-complaint')
  })

  it('handles more complaints than praise', () => {
    const result = summarizePositivity(1, 5)

    expect(result.praiseCount).toBe(1)
    expect(result.ratioLabel).toBe('0.2:1 praise-to-complaint')
  })
})
