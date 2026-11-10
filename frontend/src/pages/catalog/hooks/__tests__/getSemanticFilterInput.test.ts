import { describe, expect, it } from 'vitest'
import { getSemanticFilterInput } from '../useCatalogSearch'
import { EMPTY_FILTERS, type CatalogFilters } from '@/pages/catalog/utils/catalogFilters'

const withFilters = (overrides: Partial<CatalogFilters>) => getSemanticFilterInput({ ...EMPTY_FILTERS, ...overrides })

describe('getSemanticFilterInput page limits', () => {
  it('maps reading-time brackets to page ranges', () => {
    expect(withFilters({ reading_time: 'under_2h' })).toMatchObject({ min_pages: undefined, max_pages: 149 })
    expect(withFilters({ reading_time: '2_to_4h' })).toMatchObject({ min_pages: 150, max_pages: 299 })
    expect(withFilters({ reading_time: 'over_4h' })).toMatchObject({ min_pages: 300, max_pages: undefined })
  })

  it('caps short & gentle below 200 pages, matching its "under 200 pages" label', () => {
    expect(withFilters({ access: 'short_gentle' })).toMatchObject({ max_pages: 199 })
  })

  it('keeps the stricter cap when reading time and short & gentle are both set', () => {
    expect(withFilters({ reading_time: 'under_2h', access: 'short_gentle' })).toMatchObject({ max_pages: 149 })
    expect(withFilters({ reading_time: '2_to_4h', access: 'short_gentle' })).toMatchObject({ min_pages: 150, max_pages: 199 })
  })
})
