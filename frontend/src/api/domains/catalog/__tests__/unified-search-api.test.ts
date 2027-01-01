import { describe, it, expect, vi, beforeEach } from 'vitest'
import { toDisplayItem } from '@/pages/catalog/utils/catalogDisplayItem'
import { fetchCatalogFacets, unifiedSearch } from '../unified-search-api'

const fetchApi = vi.hoisted(() => vi.fn())
vi.mock('@/lib/api-client', () => ({ fetchApi, isApiError: vi.fn() }))

describe('unifiedSearch fallback behavior', () => {
  beforeEach(() => fetchApi.mockReset())

  it('does not throw or fall back when lexile is requested', async () => {
    fetchApi.mockResolvedValueOnce({ query: 'x', total_results: 0, results: [], sources_searched: ['local'], source_counts: {}, search_time_ms: 1, has_more: false })
    await unifiedSearch({ query: 'x', min_lexile: 500 })
    expect(fetchApi).toHaveBeenCalledTimes(1)
    expect(fetchApi.mock.calls[0]![0]).toContain('/search/unified')
  })

  it('returns zero-result unified response without re-querying /catalog/search', async () => {
    fetchApi.mockResolvedValueOnce({ query: 'x', total_results: 0, results: [], sources_searched: ['local'], source_counts: {}, search_time_ms: 1, has_more: false })
    const res = await unifiedSearch({ query: 'x' })
    expect(fetchApi).toHaveBeenCalledTimes(1)
    expect(res.total_results).toBe(0)
  })

  it('falls back to /catalog/search on a genuine failure', async () => {
    fetchApi.mockRejectedValueOnce(new Error('network'))
    fetchApi.mockResolvedValueOnce({ items: [], total: 0, page: 1, per_page: 20, pages: 0 })
    await unifiedSearch({ query: 'x' })
    expect(fetchApi).toHaveBeenCalledTimes(2)
    expect(fetchApi.mock.calls[1]![0]).toContain('/catalog/search')
  })

  it('does not offer a local hold for a different collection with a matching numeric ID', async () => {
    fetchApi.mockResolvedValueOnce({
      query: 'garden', total_results: 2, sources_searched: ['local', 'indie'],
      results: [
        { source: 'local', source_id: '7', title: 'Garden', format: 'book', is_available: false },
        { source: 'indie', source_id: 'indie:7', title: 'Garden notes', format: 'audiobook', is_available: true },
      ],
    })
    const { results } = await unifiedSearch({ query: 'garden' })
    expect(results.map(toDisplayItem)).toMatchObject([
      { id: 7, status: 'checked_out', available_for_hold: true },
      { id: 7, source: 'indie', available_for_hold: false },
    ])
  })

  it('keeps hold eligibility distinct from shelf availability through fallback and display', async () => {
    fetchApi.mockRejectedValueOnce(new Error('network'))
    fetchApi.mockResolvedValueOnce({
      items: [
        { id: 42, title: 'Reference book', status: 'reference', available_for_hold: false },
        { id: 43, title: 'Reserved book', status: 'on_hold', available_for_hold: true, is_large_print: true },
        { id: 44, title: 'Borrowed book', status: 'checked_out', available_for_hold: true },
      ],
      total: 3, page: 1, per_page: 20, pages: 1,
    })
    const { results } = await unifiedSearch({ query: '*' })
    expect(results.map(toDisplayItem)).toMatchObject([
      { status: 'reference', available_for_hold: false },
      { status: 'on_hold', available_for_hold: true, is_large_print: true },
      { status: 'checked_out', available_for_hold: true },
    ])
  })

  it('forwards language to /search/unified and does not fall back', async () => {
    fetchApi.mockResolvedValueOnce({ query: 'x', total_results: 0, results: [], sources_searched: ['local'], source_counts: {}, search_time_ms: 1, has_more: false })
    await unifiedSearch({ query: 'x', language: ['eng'] })
    expect(fetchApi).toHaveBeenCalledTimes(1)
    const calledUrl = fetchApi.mock.calls[0]![0] as string
    expect(calledUrl).toContain('/search/unified')
    expect(calledUrl).toContain('language=eng')
  })

  it('forwards repeated facets to the primary unified search request', async () => {
    fetchApi.mockResolvedValueOnce({ query: 'x', total_results: 0, results: [], sources_searched: ['local'], source_counts: {}, search_time_ms: 1, has_more: false })
    await unifiedSearch({
      query: 'x',
      subject_facets: ['Fiction', 'Memoir'],
      author_facets: ['Morrison, Toni'],
      series_facets: ['Earthsea', 'Hainish'],
    })

    expect(fetchApi).toHaveBeenCalledTimes(1)
    const calledUrl = new URL(fetchApi.mock.calls[0]![0] as string, 'https://example.test')
    expect(calledUrl.pathname).toBe('/search/unified')
    expect(calledUrl.searchParams.getAll('subject_facets')).toEqual(['Fiction', 'Memoir'])
    expect(calledUrl.searchParams.getAll('author_facets')).toEqual(['Morrison, Toni'])
    expect(calledUrl.searchParams.getAll('series_facets')).toEqual(['Earthsea', 'Hainish'])
  })

  it('forwards page-count bounds to primary and fallback search requests', async () => {
    fetchApi.mockRejectedValueOnce(new Error('network'))
    fetchApi.mockResolvedValueOnce({ items: [], total: 0, page: 1, per_page: 20, pages: 0 })

    await unifiedSearch({ query: 'x', min_pages: 150, max_pages: 299 })

    for (const call of fetchApi.mock.calls) {
      const url = new URL(call[0] as string, 'https://example.test')
      expect(url.searchParams.get('min_pages')).toBe('150')
      expect(url.searchParams.get('max_pages')).toBe('299')
    }
  })
  it('keeps title grouping and filters consistent across results, fallback and facet counts', async () => {
    const filters = {
      query: 'mysteries', is_large_print: true, is_new: true, available_for_hold: true,
      publisher: 'Upland', location: 'West', language: ['eng', 'spa'], subject_facets: ['Fiction'],
      offset: 100, limit: 100,
    }
    fetchApi.mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ items: [], total: 0, page: 2, per_page: 100, pages: 2 })
      .mockResolvedValueOnce({ facets: {} })
    await unifiedSearch(filters)
    await fetchCatalogFacets(filters)
    const requests = fetchApi.mock.calls.map(([path]) => new URL(path, 'https://example.test').searchParams)
    expect(requests).toHaveLength(3)
    for (const params of requests) {
      expect(params.get('is_large_print')).toBe('true')
      expect(params.get('is_new')).toBe('true')
      expect(params.get('available_for_hold')).toBe('true')
      expect(params.get('location')).toBe('West')
      expect(params.get('publisher')).toBe('Upland')
      expect(params.getAll('language')).toEqual(['eng', 'spa'])
      expect(params.getAll('subject_facets')).toEqual(['Fiction'])
    }
    expect(requests[1]!.get('page')).toBe('2')
    expect(requests[1]!.get('group_titles')).toBe('true')
    expect(requests[2]!.get('group_titles')).toBe('true')
  })

  it('avoids local results and facets on an indie-only search outage', async () => {
    const filters = { query: '*', sources: ['indie' as const] }
    fetchApi.mockRejectedValueOnce(new Error('network'))
    await expect(unifiedSearch(filters)).rejects.toThrow('network')
    expect((await fetchCatalogFacets(filters)).author).toEqual([])
    expect(fetchApi).toHaveBeenCalledTimes(1)
  })

  it('sends all local formats for non-book results and sidebar counts', async () => {
    const params = { query: '*', formats: ['dvd', 'bluray', 'video_streaming', 'music'] as const }
    fetchApi.mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ items: [], total: 0, page: 1, per_page: 20, pages: 0 })
      .mockResolvedValueOnce({ facets: {} })
    await unifiedSearch({ ...params, formats: [...params.formats] })
    await fetchCatalogFacets({ ...params, formats: [...params.formats] })
    expect(fetchApi).toHaveBeenCalledTimes(3)
    for (const [url] of fetchApi.mock.calls.slice(1)) {
      const query = new URL(String(url), 'http://localhost').searchParams
      expect(query.getAll('item_types')).toEqual(['dvd', 'bluray'])
      expect(query.has('item_type')).toBe(false)
    }
  })

  it('keeps subjects returned as an array when falling back to the catalog API', async () => {
    fetchApi.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({
      items: [{ id: 1, title: 'Birds', subjects: ['Nature', 'Birds'] }],
      total: 1, page: 1, per_page: 100, pages: 1,
    })
    const result = await unifiedSearch({ query: 'birds' })
    expect(result.results[0]?.subjects).toEqual(['Nature', 'Birds'])
  })

})
