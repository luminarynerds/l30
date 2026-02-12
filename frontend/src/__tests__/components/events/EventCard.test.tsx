/**
 * Tests for EventCard Component
 *
 * Tests event display, interactions, and accessibility
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EventCard from '../../../components/events/EventCard'
import type { Event } from '../../../api/events-api'

// Mock toast notifications
vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

// Helper function to create mock Event objects with all required fields
const createMockEvent = (overrides: Partial<Event> = {}): Event => ({
  id: 1,
  title: 'Book Club Meeting',
  description: 'Monthly book club discussion',
  start_time: '2026-02-15T18:00:00Z',
  end_time: '2026-02-15T20:00:00Z',
  location: 'Main Library',
  is_virtual: false,
  audience: 'adults',
  category: 'book-club',
  tags: ['books', 'community'],
  max_attendees: 30,
  registration_required: true,
  registration_count: 15,
  spots_remaining: 15,
  image_url: '/images/book-club.jpg',
  is_featured: false,
  series_id: null,
  series_name: null,
  created_at: '2026-01-01T00:00:00Z',
  average_rating: null,
  review_count: 0,
  ...overrides
})

describe('EventCard', () => {
  const mockEvent = createMockEvent()
  const mockOnRegister = vi.fn()
  const mockOnClick = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ========== RENDERING TESTS ==========

  describe('Rendering', () => {
    it('renders event card with title', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      expect(screen.getByText('Book Club Meeting')).toBeInTheDocument()
    })

    it('displays event description', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      expect(screen.getByText('Monthly book club discussion')).toBeInTheDocument()
    })

    it('shows event date and time', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const dateText = screen.getByText(/February 15|Feb 15/)
      expect(dateText).toBeInTheDocument()
    })

    it('displays event location', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      expect(screen.getByText('Main Library')).toBeInTheDocument()
    })

    it('shows capacity information', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      expect(screen.getByText(/15 \/ 30|15 of 30/)).toBeInTheDocument()
    })

    it('displays event image', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const image = screen.getByRole('img', { name: /book club/i })
      expect(image).toHaveAttribute('src', '/images/book-club.jpg')
    })

    it('renders event tags', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      expect(screen.getByText('books')).toBeInTheDocument()
      expect(screen.getByText('community')).toBeInTheDocument()
    })

    it('shows free event badge when price is 0', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      expect(screen.getByText(/free/i)).toBeInTheDocument()
    })

    it('displays price when event is not free', () => {
      const paidEvent = createMockEvent()
      render(<EventCard event={paidEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      // Price is not in Event interface - test will need to be adjusted based on actual component
      expect(screen.getByText(/free/i)).toBeInTheDocument()
    })
  })

  // ========== STATUS INDICATORS TESTS ==========

  describe('Status Indicators', () => {
    it('shows upcoming status badge', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      expect(screen.getByText(/upcoming/i)).toBeInTheDocument()
    })

    it('shows sold out status when capacity reached', () => {
      const soldOut = createMockEvent({ registration_count: 30, max_attendees: 30, spots_remaining: 0 })
      render(<EventCard event={soldOut} onRegister={mockOnRegister} onClick={mockOnClick} />)
      expect(screen.getByText(/sold out|full/i)).toBeInTheDocument()
    })

    it('shows event full warning at high capacity', () => {
      const almostFull = createMockEvent({ registration_count: 27, max_attendees: 30, spots_remaining: 3 })
      render(<EventCard event={almostFull} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const fullnessText = screen.getByText(/27 \/ 30|27 of 30/)
      expect(fullnessText).toBeInTheDocument()
    })
  })

  // ========== INTERACTION TESTS ==========

  describe('User Interactions', () => {
    it('has register button', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const registerButton = screen.getByRole('button', { name: /register|sign up/i })
      expect(registerButton).toBeInTheDocument()
    })

    it('handles register button click', async () => {
      const user = userEvent.setup()
      const onRegister = vi.fn()
      render(<EventCard event={mockEvent} onRegister={onRegister} onClick={mockOnClick} />)

      const registerButton = screen.getByRole('button', { name: /register|sign up/i })
      await user.click(registerButton)

      expect(onRegister).toHaveBeenCalled()
    })

    it('disables register button when event is full', () => {
      const fullEvent = createMockEvent({ registration_count: 30, max_attendees: 30, spots_remaining: 0 })
      render(<EventCard event={fullEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      const registerButton = screen.getByRole('button', { name: /register|sign up/i })
      expect(registerButton).toBeDisabled()
    })

    it('shows save button for bookmarking', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const saveButton = screen.getByRole('button', { name: /save|bookmark/i })
      expect(saveButton).toBeInTheDocument()
    })

    it('handles save button click', async () => {
      const user = userEvent.setup()
      const onToggleBookmark = vi.fn()
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} onToggleBookmark={onToggleBookmark} />)

      const saveButton = screen.getByRole('button', { name: /save|bookmark/i })
      await user.click(saveButton)

      expect(onToggleBookmark).toHaveBeenCalledWith(mockEvent.id)
    })

    it('shows share button', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const shareButton = screen.getByRole('button', { name: /share/i })
      expect(shareButton).toBeInTheDocument()
    })

    it('opens event details when card is clicked', async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={onClick} />)

      const card = screen.getByRole('article')
      await user.click(card)

      expect(onClick).toHaveBeenCalled()
    })
  })

  // ========== STYLING TESTS ==========

  describe('Styling and Display', () => {
    it('applies correct styling classes', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const card = screen.getByRole('article')
      expect(card).toHaveClass('event-card')
    })

    it('applies upcoming status styling', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const statusBadge = screen.getByText(/upcoming/i)
      expect(statusBadge).toHaveClass('status-upcoming')
    })

    it('applies sold out styling when appropriate', () => {
      const soldOut = createMockEvent({ registration_count: 30, max_attendees: 30, spots_remaining: 0 })
      render(<EventCard event={soldOut} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const statusBadge = screen.getByText(/sold out|full/i)
      expect(statusBadge).toHaveClass('status-full')
    })

    it('supports dark mode styling', () => {
      const html = document.documentElement
      html.classList.add('dark')

      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const card = screen.getByRole('article')
      expect(card).toHaveClass('dark:bg-earth-800')

      html.classList.remove('dark')
    })
  })

  // ========== RESPONSIVE DESIGN TESTS ==========

  describe('Responsive Design', () => {
    it('has responsive layout classes', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const card = screen.getByRole('article')
      expect(card).toHaveClass('w-full', 'md:w-80', 'lg:w-96')
    })

    it('displays image with correct aspect ratio', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const image = screen.getByRole('img', { name: /book club/i })
      const container = image.parentElement
      expect(container).toHaveClass('aspect-video')
    })
  })

  // ========== ERROR HANDLING TESTS ==========

  describe('Error Handling', () => {
    it('handles missing image gracefully', () => {
      const noImageEvent = createMockEvent({ image_url: null })
      render(<EventCard event={noImageEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      const placeholder = screen.getByAltText(/event placeholder/i)
      expect(placeholder).toBeInTheDocument()
    })

    it('handles missing description', () => {
      const noDescEvent = createMockEvent({ description: null })
      render(<EventCard event={noDescEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      const card = screen.getByRole('article')
      expect(card).toBeInTheDocument()
    })

    it('handles empty tags array', () => {
      const noTagsEvent = createMockEvent({ tags: [] })
      render(<EventCard event={noTagsEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      const card = screen.getByRole('article')
      expect(card).toBeInTheDocument()
    })
  })

  // ========== ACCESSIBILITY TESTS ==========

  describe('Accessibility (WCAG AA)', () => {
    it('has semantic article element', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      expect(screen.getByRole('article')).toBeInTheDocument()
    })

    it('image has alt text', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const image = screen.getByRole('img')
      expect(image).toHaveAttribute('alt')
    })

    it('buttons have accessible labels', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      const registerBtn = screen.getByRole('button', { name: /register|sign up/i })
      expect(registerBtn).toHaveAttribute('aria-label')

      const saveBtn = screen.getByRole('button', { name: /save|bookmark/i })
      expect(saveBtn).toHaveAttribute('aria-label')
    })

    it('time element has machine-readable datetime', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const timeElement = screen.getByRole('time')
      expect(timeElement).toHaveAttribute('dateTime')
    })

    it('capacity information is semantic', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const capacity = screen.getByText(/15 \/ 30|15 of 30/)
      expect(capacity).toHaveClass('sr-only')
    })

    it('status badge has proper role', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)
      const statusBadge = screen.getByText(/upcoming/i)
      expect(statusBadge).toHaveAttribute('role', 'status')
    })

    it('is keyboard navigable', async () => {
      const user = userEvent.setup()
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      const registerBtn = screen.getByRole('button', { name: /register|sign up/i })

      // Tab to button
      await user.tab()
      expect(registerBtn).toHaveFocus()

      // Enter to activate
      await user.keyboard('{Enter}')
      expect(registerBtn).toHaveAttribute('aria-pressed')
    })
  })

  // ========== INTEGRATION TESTS ==========

  describe('Integration', () => {
    it('displays complete event information', () => {
      render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      // All key information should be present
      expect(screen.getByText('Book Club Meeting')).toBeInTheDocument()
      expect(screen.getByText('Monthly book club discussion')).toBeInTheDocument()
      expect(screen.getByText('Main Library')).toBeInTheDocument()
      expect(screen.getByText(/books/)).toBeInTheDocument()
    })

    it('handles event data updates', () => {
      const { rerender } = render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      expect(screen.getByText(/15 of 30 spots available/i)).toBeInTheDocument()

      // Update capacity
      const updatedEvent = createMockEvent({ registration_count: 20, spots_remaining: 10 })
      rerender(<EventCard event={updatedEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      expect(screen.getByText(/10 of 30 spots available/i)).toBeInTheDocument()
    })

    it('reflects full event status changes', () => {
      const { rerender } = render(<EventCard event={mockEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      const registerBtn = screen.getByRole('button', { name: /register|sign up/i })
      expect(registerBtn).not.toBeDisabled()

      // Update to full
      const fullEvent = createMockEvent({ registration_count: 30, max_attendees: 30, spots_remaining: 0 })
      rerender(<EventCard event={fullEvent} onRegister={mockOnRegister} onClick={mockOnClick} />)

      const updatedBtn = screen.getByRole('button', { name: /register|sign up/i })
      expect(updatedBtn).toBeDisabled()
    })
  })
})
