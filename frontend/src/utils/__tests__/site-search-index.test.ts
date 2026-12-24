/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest'
import { searchStaticSiteIndex } from '../site-search-index'

describe('searchStaticSiteIndex', () => {
  it('returns matching public pages for a keyword', () => {
    const results = searchStaticSiteIndex('branches')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0]?.url).toBe('/branches')
  })

  it('does not offer the removed public makerspace page', () => {
    // The patron makerspace page was cut on 2026-06-10; /makerspace renders Page not found.
    expect(searchStaticSiteIndex('makerspace').map((r) => r.url)).not.toContain('/makerspace')
  })

  it('returns an empty array for empty query', () => {
    expect(searchStaticSiteIndex('   ')).toEqual([])
  })
})
