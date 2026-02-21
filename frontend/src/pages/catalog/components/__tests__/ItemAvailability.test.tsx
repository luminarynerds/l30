/**
 * ItemAvailability Component Tests
 *
 * Tests for the ItemAvailability component including:
 * - Status-based UI display (available, checked_out, on_hold, etc.)
 * - Queue position display logic (should only show for non-available items)
 * - Shelf status insights calculation
 * - Confidence labels based on status
 */

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ItemAvailability, buildShelfStatusInsights } from '../ItemAvailability'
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
})

describe('ItemAvailability Component', () => {
  describe('buildShelfStatusInsights', () => {
    it('should return 0 people ahead when item is available', () => {
      const item = createMockItem({ id: 5, status: 'available' })
      const insights = buildShelfStatusInsights(item)

      expect(insights.peopleAhead).toBe(0)
    })

    it('should return queue position > 0 when item is checked_out', () => {
      const item = createMockItem({ id: 10, status: 'checked_out' })
      const insights = buildShelfStatusInsights(item)

      expect(insights.peopleAhead).toBeGreaterThan(0)
      // checked_out adds 2 to the base calculation
      expect(insights.peopleAhead).toBeGreaterThanOrEqual(2)
    })

    it('should return queue position > 0 when item is on_hold', () => {
      const item = createMockItem({ id: 7, status: 'on_hold' })
      const insights = buildShelfStatusInsights(item)

      expect(insights.peopleAhead).toBeGreaterThan(0)
    })

    it('should return queue position > 0 when item is in_transit', () => {
      const item = createMockItem({ id: 3, status: 'in_transit' })
      const insights = buildShelfStatusInsights(item)

      expect(insights.peopleAhead).toBeGreaterThan(0)
    })

    it('should set confidence to High when status is available', () => {
      const item = createMockItem({ status: 'available' })
      const insights = buildShelfStatusInsights(item)

      expect(insights.confidenceLabel).toBe('High confidence')
    })

    it('should set confidence to Medium when status is in_transit or on_hold', () => {
      const itemTransit = createMockItem({ status: 'in_transit' })
      const insightsTransit = buildShelfStatusInsights(itemTransit)

      const itemHold = createMockItem({ status: 'on_hold' })
      const insightsHold = buildShelfStatusInsights(itemHold)

      expect(insightsTransit.confidenceLabel).toBe('Medium confidence')
      expect(insightsHold.confidenceLabel).toBe('Medium confidence')
    })

    it('should set confidence to Low for other statuses', () => {
      const item = createMockItem({ status: 'checked_out' })
      const insights = buildShelfStatusInsights(item)

      expect(insights.confidenceLabel).toBe('Low confidence')
    })

    it('should extract branch name from location', () => {
      const item = createMockItem({
        location: 'Downtown Branch - Fiction - F',
      })
      const insights = buildShelfStatusInsights(item)

      expect(insights.branchName).toBe('Downtown Branch')
    })

    it('should handle missing location gracefully', () => {
      const item = createMockItem({ location: '' })
      const insights = buildShelfStatusInsights(item)

      expect(insights.branchName).toBe('Main Library')
    })

    it('should include shelving area in lastKnownLocation', () => {
      const item = createMockItem({
        location: 'Main Library - Fiction - Contemporary',
      })
      const insights = buildShelfStatusInsights(item)

      expect(insights.lastKnownLocation).toContain('Fiction')
      expect(insights.lastKnownLocation).toContain('Contemporary')
    })

    it('should set availability pattern based on item type', () => {
      const book = createMockItem({ item_type: 'book' })
      const bookInsights = buildShelfStatusInsights(book)

      const dvd = createMockItem({ item_type: 'dvd' })
      const dvdInsights = buildShelfStatusInsights(dvd)

      expect(bookInsights.availabilityPattern).toContain('Tuesdays')
      expect(dvdInsights.availabilityPattern).toContain('weekday')
    })

    it('should calculate queue position based on item ID for non-available items', () => {
      // Queue position formula: (item.id % 5) + (status === 'checked_out' ? 2 : 1)
      const item1 = createMockItem({ id: 1, status: 'on_hold' })
      const item2 = createMockItem({ id: 6, status: 'on_hold' })

      const insights1 = buildShelfStatusInsights(item1)
      const insights2 = buildShelfStatusInsights(item2)

      // id=1: (1%5) + 1 = 2
      expect(insights1.peopleAhead).toBe(2)

      // id=6: (6%5) + 1 = 2 (6%5 = 1)
      expect(insights2.peopleAhead).toBe(2)
    })

    it('should add extra queue position for checked_out vs other statuses', () => {
      const checkoutItem = createMockItem({ id: 5, status: 'checked_out' })
      const holdItem = createMockItem({ id: 5, status: 'on_hold' })

      const checkoutInsights = buildShelfStatusInsights(checkoutItem)
      const holdInsights = buildShelfStatusInsights(holdItem)

      // Both use id=5: (5%5) + X where X is 2 for checked_out, 1 for others
      // 5%5 = 0, so: checked_out = 0+2=2, hold = 0+1=1
      expect(checkoutInsights.peopleAhead).toBe(2)
      expect(holdInsights.peopleAhead).toBe(1)
    })
  })

  describe('ItemAvailability Component Rendering', () => {
    it('should render "On shelf NOW" message when available', () => {
      const item = createMockItem({ status: 'available' })
      render(<ItemAvailability item={item} isStaffUser={false} />)

      expect(screen.getByText(/On shelf NOW/i)).toBeInTheDocument()
    })

    it('should display 0 people ahead when item is available', () => {
      const item = createMockItem({ status: 'available' })
      render(<ItemAvailability item={item} isStaffUser={false} />)

      expect(screen.getByText(/0 people ahead of you/i)).toBeInTheDocument()
    })

    it('should display queue count > 0 when item is not available', () => {
      const item = createMockItem({ id: 5, status: 'checked_out' })
      render(<ItemAvailability item={item} isStaffUser={false} />)

      // id=5, checked_out: (5%5) + 2 = 2
      expect(screen.getByText(/2 people ahead of you/i)).toBeInTheDocument()
    })

    it('should display confidence label', () => {
      const item = createMockItem({ status: 'available' })
      render(<ItemAvailability item={item} isStaffUser={false} />)

      expect(screen.getByText(/High confidence/i)).toBeInTheDocument()
    })

    it('should display last known location', () => {
      const item = createMockItem({
        location: 'Main Library - Fiction - Contemporary',
      })
      render(<ItemAvailability item={item} isStaffUser={false} />)

      expect(screen.getByText(/Last known location:/i)).toBeInTheDocument()
      const locationElements = screen.getAllByText(/Fiction/)
      expect(locationElements.length).toBeGreaterThan(0)
    })

    it('should display availability pattern', () => {
      const item = createMockItem({ item_type: 'book' })
      render(<ItemAvailability item={item} isStaffUser={false} />)

      expect(screen.getByText(/Usually available on Tuesdays/i)).toBeInTheDocument()
    })

    it('should not show request button for non-staff users', () => {
      const item = createMockItem({ status: 'available' })
      render(<ItemAvailability item={item} isStaffUser={false} />)

      expect(screen.queryByText(/Request from shelf/i)).not.toBeInTheDocument()
    })

    it('should show request button for staff users when callback provided', () => {
      const item = createMockItem({ status: 'available' })
      const mockCallback = () => {}
      render(
        <ItemAvailability
          item={item}
          isStaffUser={true}
          onRequestFromShelf={mockCallback}
        />
      )

      expect(screen.getByText(/Request from shelf/i)).toBeInTheDocument()
    })

    it('should display item status in table', () => {
      const item = createMockItem({ status: 'checked_out' })
      render(<ItemAvailability item={item} isStaffUser={false} />)

      const statusElements = screen.getAllByText(/checked out/i)
      expect(statusElements.length).toBeGreaterThan(0)
    })
  })

  describe('Edge Cases', () => {
    it('should handle item with no location gracefully', () => {
      const item = createMockItem({ location: '' })
      const insights = buildShelfStatusInsights(item)

      expect(insights.branchName).toBe('Main Library')
      expect(insights.lastKnownLocation).toContain('stacks')
    })

    it('should handle magazine item type', () => {
      const item = createMockItem({ item_type: 'magazine' })
      const insights = buildShelfStatusInsights(item)

      expect(insights.availabilityPattern).toContain('Tuesdays')
    })

    it('should handle various item types with same pattern', () => {
      const audiobook = createMockItem({ item_type: 'audiobook' })
      const dvd = createMockItem({ item_type: 'dvd' })

      const audiobookInsights = buildShelfStatusInsights(audiobook)
      const dvdInsights = buildShelfStatusInsights(dvd)

      expect(audiobookInsights.availabilityPattern).toContain('weekday')
      expect(dvdInsights.availabilityPattern).toContain('weekday')
    })
  })
})
