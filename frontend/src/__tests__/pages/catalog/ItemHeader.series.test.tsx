/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
*/
/// <reference types="@testing-library/jest-dom/vitest" />
import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClientProvider, QueryClient } from '@tanstack/react-query'
import { I18nProvider } from '@/i18n/I18nContext'
import { BrandingProvider } from '@/contexts/BrandingContext'
import { ItemHeader } from '@/pages/catalog/components/ItemHeader'
import type { CatalogItem } from '@/api/api'

function makeItem(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return ({
    id: 1,
    title: 'Catching Fire',
    author: 'Suzanne Collins',
    item_type: 'book',
    status: 'available',
    description: null,
    subjects: null,
    cover_url: null,
    page_count: null,
    location: null,
    barcode: null,
    created_at: '2026-01-01',
    updated_at: null,
    is_large_print: false,
    available_for_hold: true,
    images: [],
    series_name: null,
    series_number: null,
    call_number: null,
    dewey_decimal: null,
    total_checkouts: 0,
    ...overrides,
  } as unknown) as CatalogItem
}

function renderHeader(item: CatalogItem, showImages = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <BrandingProvider>
        <I18nProvider>
          <MemoryRouter>
            <ItemHeader item={item} simplifiedView={false} showImages={showImages} />
          </MemoryRouter>
        </I18nProvider>
      </BrandingProvider>
    </QueryClientProvider>,
  )
}

describe('ItemHeader -- series context block', () => {
  it('renders "Part of the X series" linking to the exact series filter', () => {
    renderHeader(makeItem({ series_name: 'The Hunger Games' }))
    const link = screen.getByRole('link', { name: /view all titles in the the hunger games series/i })
    expect(link).toHaveTextContent('Part of the The Hunger Games series')
    expect(link.getAttribute('href')).toBe('/catalog?series_facets=The%20Hunger%20Games')
  })

  it('shows a numbered label when series_number is a bare number', () => {
    renderHeader(makeItem({ series_name: 'The Hunger Games', series_number: '2' }))
    const link = screen.getByRole('link', { name: /view all titles in the the hunger games series/i })
    expect(link).toHaveTextContent('The Hunger Games series · #2')
  })

  it('keeps freeform series_number values as-is', () => {
    renderHeader(makeItem({ series_name: 'Maus', series_number: 'Vol. 2' }))
    const link = screen.getByRole('link', { name: /view all titles in the maus series/i })
    expect(link).toHaveTextContent('Maus series · Vol. 2')
  })

  it('renders no series block when series_name is null', () => {
    renderHeader(makeItem({ series_name: null, series_number: '4' }))
    expect(screen.queryByRole('link', { name: /series/i })).toBeNull()
  })
})

describe('ItemHeader covers', () => {
  it('keeps one accessible heading and shows the real title and author on a missing cover', () => {
    const { container } = renderHeader(makeItem(), true)
    const cover = screen.getAllByText('Catching Fire').find(element => element.closest('[aria-hidden="true"]'))
    expect(cover).toBeDefined()
    expect(cover?.closest('[aria-hidden="true"]')).toHaveTextContent('Suzanne Collins')
    expect(screen.getAllByRole('heading', { name: 'Catching Fire' })).toHaveLength(1)
    expect(container.querySelector('img')).toBeNull()
  })

  it.each(['error', 'empty pixel'])('falls back after a proxy %s without fetching remote art', failure => {
    const { container } = renderHeader(makeItem({ cover_url: 'https://example.org/cover.jpg' }), true)
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toBe('/api/v1/catalog/covers/1')
    if (failure === 'error') fireEvent.error(img)
    else {
      Object.defineProperties(img, { naturalWidth: { value: 1 }, naturalHeight: { value: 1 } })
      fireEvent.load(img)
    }
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getAllByText('Suzanne Collins')).toHaveLength(2)
  })

  it('keeps uploaded gallery images in their primary order and changes the selected image', () => {
    const item = makeItem({ images: [
      { image_url: '/uploads/back.png', is_primary: false, display_order: 0, caption: 'Back cover' },
      { image_url: '/uploads/front.png', is_primary: true, display_order: 1, caption: 'Front cover' },
    ] as CatalogItem['images'] })
    const { container } = renderHeader(item, true)
    expect(container.querySelector('img')).toHaveAttribute('src', '/uploads/front.png')
    fireEvent.click(screen.getByRole('button', { name: 'View image 2' }))
    expect(container.querySelector('img')).toHaveAttribute('src', '/uploads/back.png')
  })

  it('respects the preference to hide cover art', () => {
    const { container } = renderHeader(makeItem({ cover_url: 'https://example.org/cover.jpg' }))
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getAllByText('Catching Fire')).toHaveLength(1)
  })
})
