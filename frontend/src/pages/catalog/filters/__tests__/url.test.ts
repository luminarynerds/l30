/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest'
import {
  hasAnyFilterUrlParam,
  parseFiltersFromUrl,
  parseSiblingBoolsFromUrl,
  serializeFiltersToUrl,
  serializeSiblingBoolsToUrl,
} from '../url'
import { EMPTY_FILTERS, EMPTY_SIBLING_BOOLS } from '../types'

const sp = (init: Record<string, string>) => new URLSearchParams(init)

describe('parseFiltersFromUrl', () => {
  it('reads item_type from `type` and `item_type` aliases', () => {
    expect(parseFiltersFromUrl(sp({ type: 'ebook' }))).toEqual({ item_type: 'ebook' })
    expect(parseFiltersFromUrl(sp({ item_type: 'audiobook' }))).toEqual({ item_type: 'audiobook' })
  })

  it('primary `type` key wins when both aliases are present', () => {
    expect(parseFiltersFromUrl(sp({ type: 'ebook', item_type: 'audiobook' })))
      .toEqual({ item_type: 'ebook' })
  })

  it('accepts status only when it is `available` or `all`', () => {
    expect(parseFiltersFromUrl(sp({ status: 'available' }))).toEqual({ status: 'available' })
    expect(parseFiltersFromUrl(sp({ status: 'all' }))).toEqual({ status: 'all' })
    expect(parseFiltersFromUrl(sp({ status: 'checked_out' }))).toEqual({})
    expect(parseFiltersFromUrl(sp({ status: '' }))).toEqual({})
  })

  it('parseInt-round-trips year and lexile fields, dropping NaN', () => {
    expect(parseFiltersFromUrl(sp({
      year_min: '2010',
      year_max: '2020.5',
      min_lexile: '500',
      max_lexile: 'bogus',
    }))).toEqual({
      year_min: '2010',
      year_max: '2020',
      min_lexile: 500,
    })
  })

  it('caps language at 10 chars', () => {
    expect(parseFiltersFromUrl(sp({ language: 'engxxxxxxxxxxxxx' })))
      .toEqual({ language: 'engxxxxxxx' })
  })

  it('ignores filters with `url: null` in the schema', () => {
    expect(parseFiltersFromUrl(sp({
      reading_time: 'short',
      access: 'audio',
      topic: 'young_adult',
    }))).toEqual({})
  })

  it('round-trips location through the URL (PR #941 / issue #884)', () => {
    expect(parseFiltersFromUrl(sp({ location: 'Adult Fiction' })))
      .toEqual({ location: 'Adult Fiction' })
  })

  it('round-trips publisher through the URL (PR #945 / issue #885)', () => {
    expect(parseFiltersFromUrl(sp({ publisher: 'Penguin' })))
      .toEqual({ publisher: 'Penguin' })
  })

  it('returns an empty partial when no filter params are present', () => {
    expect(parseFiltersFromUrl(sp({ q: 'hello', sort: 'title' }))).toEqual({})
  })
})

describe('parseSiblingBoolsFromUrl', () => {
  it('reads showNewArrivals from is_new=true', () => {
    expect(parseSiblingBoolsFromUrl(sp({ is_new: 'true' }))).toEqual({ showNewArrivals: true })
  })

  it('treats any non-`true` is_new value as false', () => {
    expect(parseSiblingBoolsFromUrl(sp({ is_new: '1' }))).toEqual({ showNewArrivals: false })
    expect(parseSiblingBoolsFromUrl(sp({ is_new: 'yes' }))).toEqual({ showNewArrivals: false })
  })

  it('omits sibling bools with `url: null` (showLargePrintOnly)', () => {
    expect(parseSiblingBoolsFromUrl(sp({}))).toEqual({})
  })
})

describe('hasAnyFilterUrlParam', () => {
  it('returns true for filter keys, aliases, sibling bool keys, and non-filter sentinel keys', () => {
    expect(hasAnyFilterUrlParam(sp({ type: 'ebook' }))).toBe(true)
    expect(hasAnyFilterUrlParam(sp({ item_type: 'ebook' }))).toBe(true)
    expect(hasAnyFilterUrlParam(sp({ is_new: 'true' }))).toBe(true)
    expect(hasAnyFilterUrlParam(sp({ q: 'cats' }))).toBe(true)
    expect(hasAnyFilterUrlParam(sp({ sort: 'title' }))).toBe(true)
    expect(hasAnyFilterUrlParam(sp({ sort_dir: 'asc' }))).toBe(true)
  })

  it('returns false for unrelated keys', () => {
    expect(hasAnyFilterUrlParam(sp({ subject: 'cats' }))).toBe(false)
    expect(hasAnyFilterUrlParam(sp({ saved: '42' }))).toBe(false)
    expect(hasAnyFilterUrlParam(sp({}))).toBe(false)
  })
})

describe('serializeFiltersToUrl', () => {
  it('writes only filters with non-default values and url config', () => {
    const params = new URLSearchParams()
    serializeFiltersToUrl({
      ...EMPTY_FILTERS,
      item_type: 'ebook',
      status: 'available',
      year_min: '2010',
      min_lexile: 500,
      language: 'eng',
      // skipped (no url config): reading_time, access, topic
      location: 'Adult',
      publisher: 'Penguin',
      topic: 'young_adult',
    }, params)
    expect(Array.from(params.entries()).sort()).toEqual([
      ['language', 'eng'],
      ['location', 'Adult'],
      ['min_lexile', '500'],
      ['publisher', 'Penguin'],
      ['status', 'available'],
      ['type', 'ebook'],
      ['year_min', '2010'],
    ])
  })

  it('uses primary `type` key for item_type even though `item_type` is a read alias', () => {
    const params = new URLSearchParams()
    serializeFiltersToUrl({ ...EMPTY_FILTERS, item_type: 'audiobook' }, params)
    expect(params.get('type')).toBe('audiobook')
    expect(params.has('item_type')).toBe(false)
  })

  it('omits status when value is `all` or empty', () => {
    const a = new URLSearchParams()
    serializeFiltersToUrl({ ...EMPTY_FILTERS, status: 'all' }, a)
    expect(a.has('status')).toBe(false)

    const b = new URLSearchParams()
    serializeFiltersToUrl({ ...EMPTY_FILTERS, status: '' }, b)
    expect(b.has('status')).toBe(false)
  })

  it('omits null/empty numeric and string fields', () => {
    const params = new URLSearchParams()
    serializeFiltersToUrl(EMPTY_FILTERS, params)
    expect(Array.from(params.entries())).toEqual([])
  })
})

describe('serializeSiblingBoolsToUrl', () => {
  it('writes is_new=true only when showNewArrivals is true', () => {
    const params = new URLSearchParams()
    serializeSiblingBoolsToUrl({ ...EMPTY_SIBLING_BOOLS, showNewArrivals: true }, params)
    expect(params.get('is_new')).toBe('true')
  })

  it('omits is_new when false', () => {
    const params = new URLSearchParams()
    serializeSiblingBoolsToUrl(EMPTY_SIBLING_BOOLS, params)
    expect(params.has('is_new')).toBe(false)
  })

  it('never writes large-print bool (no url config in schema)', () => {
    const params = new URLSearchParams()
    serializeSiblingBoolsToUrl({ showNewArrivals: false, showLargePrintOnly: true }, params)
    expect(params.has('is_large_print')).toBe(false)
  })
})

describe('round-trip', () => {
  it('parse(serialize(x)) preserves URL-serializable filters', () => {
    const original: typeof EMPTY_FILTERS = {
      ...EMPTY_FILTERS,
      item_type: 'ebook',
      status: 'available',
      year_min: '2010',
      year_max: '2020',
      language: 'eng',
      min_lexile: 500,
      max_lexile: 1200,
    }
    const params = new URLSearchParams()
    serializeFiltersToUrl(original, params)
    const reparsed = parseFiltersFromUrl(params)
    expect({ ...EMPTY_FILTERS, ...reparsed }).toEqual(original)
  })
})
