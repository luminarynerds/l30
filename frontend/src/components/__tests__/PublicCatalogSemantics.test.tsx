/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FooterAddress } from '@/components/footer/FooterAddress'
import StaffPicksSection from '@/pages/catalog/components/StaffPicksSection'

vi.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => ({
    data: queryKey[0] === 'library-is-open'
      ? { is_open: true, closes_at: '20:00' }
      : {
          title: 'Staff picks',
          description: 'Chosen by librarians',
          items: [{
            id: 1,
            catalog_item_id: 137,
            catalog_item: { id: 137, title: 'Braiding Sweetgrass', cover_url: null, item_type: 'book' },
            staff_notes: null,
          }],
        },
  }),
}))

vi.mock('@/contexts/BrandingContext', () => ({
  useBranding: () => ({ phone: '', address_line1: '', address_line2: '', city: '' }),
}))

vi.mock('@/i18n/I18nContext', () => ({
  useTranslation: () => ({
    t: (key: string, params?: { time?: string }) => {
      if (key === 'navigation.hoursAndLocations') return 'Hours & Locations'
      if (key === 'footer.openUntil') return `Open until ${params?.time}`
      if (key === 'catalog.staffPicks.ariaLabel') return 'Staff picks'
      return key
    },
  }),
}))

describe('public catalog semantics', () => {
  it('names the footer hours link even though its text is a status', () => {
    render(<MemoryRouter><FooterAddress /></MemoryRouter>)

    expect(screen.getByRole('link', { name: 'Hours & Locations: Open until 8 PM' }))
      .toHaveAttribute('href', '/branches#hours')
  })

  it('exposes staff picks as both list items and book links', () => {
    render(<MemoryRouter><StaffPicksSection showImages={false} /></MemoryRouter>)

    const list = screen.getByRole('list', { name: 'Staff picks' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(within(list).getByRole('link', { name: 'Braiding Sweetgrass' }))
      .toHaveAttribute('href', '/catalog/137')
  })
})
