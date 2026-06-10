/// <reference types="@testing-library/jest-dom" />
/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
// `render` from test-utils wraps with I18nProvider + MemoryRouter +
// QueryClientProvider + accessibility/branding providers so that
// ItemAvailability's nested Button (which calls useTranslation) renders.
import { render, screen } from '../../../../__tests__/utils/test-utils'
import { ItemAvailability, formatStatusLabel, getLocationDetails } from '../ItemAvailability'
import type { CatalogItem } from '@/api/api'

const createMockItem = (overrides?: Partial<CatalogItem>): CatalogItem => ({
  id: 1,
  title: 'Test Book',
  author: 'Test Author',
  item_type: 'book',
  status: 'available',
  isbn: '978-0123456789',
  publisher: 'Test Publisher',
  publication_year: 2023,
  description: 'A test book',
  subjects: 'Test',
  cover_url: '/test.jpg',
  page_count: 300,
  location: 'Main Library - Fiction - F',
  barcode: '123456789',
  created_at: '2023-01-01T00:00:00Z',
  ...overrides,
} as CatalogItem)

describe('ItemAvailability', () => {
  describe('getLocationDetails', () => {
    it('extracts branch and shelf location from full location string', () => {
      const details = getLocationDetails(createMockItem({
        location: 'Downtown Branch - Fiction - Contemporary',
      }))

      expect(details.branchName).toBe('Downtown Branch')
      expect(details.shelfLocation).toBe('Fiction • Contemporary')
    })

    it('uses neutral placeholders when location data is missing', () => {
      const details = getLocationDetails(createMockItem({ location: '   ' }))

      expect(details.branchName).toBe('—')
      expect(details.shelfLocation).toBe('—')
    })

    it('handles null location', () => {
      const details = getLocationDetails(createMockItem({ location: null as unknown as string }))

      expect(details.branchName).toBe('—')
      expect(details.shelfLocation).toBe('—')
    })
  })

  describe('formatStatusLabel', () => {
    it('formats underscored statuses into title-cased labels', () => {
      expect(formatStatusLabel('checked_out')).toBe('Checked Out')
      expect(formatStatusLabel('in_transit')).toBe('In Transit')
    })

    it('returns placeholder for empty status', () => {
      expect(formatStatusLabel('')).toBe('—')
    })

    it('formats single-word status', () => {
      expect(formatStatusLabel('available')).toBe('Available')
    })
  })

  describe('component rendering', () => {
    it('renders location section with real values', () => {
      const item = createMockItem({
        location: 'Main Library - Fiction - Contemporary',
        status: 'checked_out',
      })
      render(<ItemAvailability item={item} isStaffUser={false} />)

      expect(screen.getByRole('heading', { name: 'Location' })).toBeInTheDocument()
      expect(screen.getByText('Main Library')).toBeInTheDocument()
      expect(screen.getByText('Fiction • Contemporary')).toBeInTheDocument()
      expect(screen.getByText('Checked Out')).toBeInTheDocument()
    })

    it('does not render removed hardcoded messaging', () => {
      const item = createMockItem()
      render(<ItemAvailability item={item} isStaffUser={false} />)

      expect(screen.queryByText(/On shelf NOW/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/Last known location/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/Branch map/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/Real-time shelf status refreshes/i)).not.toBeInTheDocument()
    })

    it('shows neutral placeholders rather than hardcoded locations when missing', () => {
      render(<ItemAvailability item={createMockItem({ location: '   ' })} isStaffUser={false} />)

      expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2)
    })

    it('shows request button for staff users when callback provided', () => {
      render(
        <ItemAvailability
          item={createMockItem()}
          isStaffUser={true}
          onRequestFromShelf={() => {}}
        />
      )

      expect(screen.getByText(/Request from shelf/i)).toBeInTheDocument()
    })
  })
  describe('copy counts', () => {
    it('shows "X of Y available" when the title has multiple copies', () => {
      render(
        <ItemAvailability
          item={createMockItem({ status: 'checked_out' })}
          isStaffUser={false}
          copySummary={{ available: 2, total: 3 }}
        />
      )

      expect(screen.getByText(/2 of 3 available/)).toBeInTheDocument()
    })

    it('does not show a count for single-copy titles', () => {
      render(
        <ItemAvailability
          item={createMockItem()}
          isStaffUser={false}
          copySummary={{ available: 1, total: 1 }}
        />
      )

      expect(screen.queryByText(/1 of 1 available/)).not.toBeInTheDocument()
    })

    it('does not show a count for digital sources', () => {
      render(
        <ItemAvailability
          item={createMockItem()}
          isStaffUser={false}
          source="indie"
          copySummary={{ available: 2, total: 3 }}
        />
      )

      expect(screen.queryByText(/2 of 3 available/)).not.toBeInTheDocument()
    })
  })
})
