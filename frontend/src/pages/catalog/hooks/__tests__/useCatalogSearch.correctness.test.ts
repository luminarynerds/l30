/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest'
import {
  getCatalogResultWindow,
  getInitialLargePrintOnly,
  getSelectedFacetInput,
  hasClientPostFilters,
} from '@/pages/catalog/hooks/useCatalogSearch'
import { EMPTY_FILTERS } from '@/pages/catalog/utils/catalogFilters'

describe('useCatalogSearch correctness helpers', () => {
  it('forwards selected subject, author, and series facets', () => {
    expect(getSelectedFacetInput({
      ...EMPTY_FILTERS,
      subject_facets: ['Fiction', 'Memoir'],
      author_facets: ['Morrison, Toni'],
      series_facets: ['Earthsea'],
    })).toEqual({
      subject_facets: ['Fiction', 'Memoir'],
      author_facets: ['Morrison, Toni'],
      series_facets: ['Earthsea'],
    })
  })

  it('omits empty facet arrays from the API input', () => {
    expect(getSelectedFacetInput(EMPTY_FILTERS)).toEqual({
      subject_facets: undefined,
      author_facets: undefined,
      series_facets: undefined,
    })
  })

  it('hydrates the large-print toggle from a shared URL', () => {
    expect(getInitialLargePrintOnly(new URLSearchParams('is_large_print=true'))).toBe(true)
    expect(getInitialLargePrintOnly(new URLSearchParams())).toBe(false)
  })

  it.each(['reading_time', 'topic', 'access'] as const)(
    'uses a bounded, unpaginated result window for the client-side %s filter',
    (key) => {
      const filters = { ...EMPTY_FILTERS, [key]: 'example' }
      expect(hasClientPostFilters(filters)).toBe(true)
      expect(getCatalogResultWindow(true, true, 4)).toEqual({ limit: 100, offset: 0 })
    },
  )

  it('preserves normal backend pagination without client-side filters', () => {
    expect(hasClientPostFilters(EMPTY_FILTERS)).toBe(false)
    expect(getCatalogResultWindow(false, true, 4)).toEqual({ limit: 20, offset: 60 })
    expect(getCatalogResultWindow(false, false, 4)).toEqual({ limit: 100, offset: 0 })
  })
})
