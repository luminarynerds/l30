/**
 * Tests for EventCard Component
 *
 * Tests event display, interactions, and accessibility
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EventCard } from '../../../components/events/EventCard'

// Mock toast notifications
vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

describe('EventCard', () => {
  const mockEvent = {
    id: 1,
    title: 'Book Club Meeting',
    description: 'Monthly book club discussion',
    date: '2026-02-15T18:00:00Z',
    location: 'Main Library',
    capacity: 30,
    registered: 15,
    image: '/images/book-club.jpg',
    tags: ['books', 'community'],
    price: 0,
    status: 'upcoming',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ========== RENDERING TESTS ==========

  describe('Rendering', () => {
    it('renders event card with title', () => {
      render(<EventCard event={mockEvent} />)
      expect(screen.getByText('Book Club Meeting')).toBeInTheDocument()
    })

    it('displays event description', () => {
      render(<EventCard event={mockEvent} />)
      expect(screen.getByText('Monthly book club discussion')).toBeInTheDocument()
    })

    it('shows event date and time', () => {
      render(<EventCard event={mockEvent} />)
      const dateText = screen.getByText(/February 15|Feb 15/)
      expect(dateText).toBeInTheDocument()
    })

    it('displays event location', () => {
      render(<EventCard event={mockEvent} />)
      expect(screen.getByText('Main Library')).toBeInTheDocument()
    })

    it('shows capacity information', () => {
      render(<EventCard event={mockEvent} />)
      expect(screen.getByText(/15 \/ 30|15 of 30/)).toBeInTheDocument()
    })

    it('displays event image', () => {
      render(<EventCard event={mockEvent} />)
      const image = screen.getByRole('img', { name: /book club/i })
      expect(image).toHaveAttribute('src', '/images/book-club.jpg')
    })

    it('renders event tags', () => {
      render(<EventCard event={mockEvent} />)
      expect(screen.getByText('books')).toBeInTheDocument()
      expect(screen.getByText('community')).toBeInTheDocument()
    })

    it('shows free event badge when price is 0', () => {
      render(<EventCard event={mockEvent} />)
      expect(screen.getByText(/free/i)).toBeInTheDocument()
    })

    it('displays price when event is not free', () => {
      const paidEvent = { ...mockEvent, price: 15.99 }
      render(<EventCard event={paidEvent} />)
      expect(screen.getByText(/\$15\.99|15\.99/)).toBeInTheDocument()
    })
  })

  // ========== STATUS INDICATORS TESTS ==========

  describe('Status Indicators', () => {
    it('shows upcoming status badge', () => {
      render(<EventCard event={mockEvent} />)
      expect(screen.getByText(/upcoming/i)).toBeInTheDocument()
    })

    it('shows sold out status when capacity reached', () => {
      const soldOut = { ...mockEvent, registered: 30, capacity: 30 }
      render(<EventCard event={soldOut} />)
      expect(screen.getByText(/sold out|full/i)).toBeInTheDocument()
    })

    it('shows event full warning at high capacity', () => {
      const almostFull = { ...mockEvent, registered: 27, capacity: 30 }
      render(<EventCard event={almostFull} />)
      const fullnessText = screen.getByText(/27 \/ 30|27 of 30/)
      expect(fullnessText).toBeInTheDocument()
    })
  })

  // ========== INTERACTION TESTS ==========

  describe('User Interactions', () => {
    it('has register button', () => {
      render(<EventCard event={mockEvent} />)
      const registerButton = screen.getByRole('button', { name: /register|sign up/i })
      expect(registerButton).toBeInTheDocument()
    })

    it('handles register button click', async () => {
      const user = userEvent.setup()
      const onRegister = vi.fn()
      render(<EventCard event={mockEvent} onRegister={onRegister} />)

      const registerButton = screen.getByRole('button', { name: /register|sign up/i })
      await user.click(registerButton)

      expect(onRegister).toHaveBeenCalledWith(mockEvent.id)
    })

    it('disables register button when event is full', () => {
      const fullEvent = { ...mockEvent, registered: 30, capacity: 30 }
      render(<EventCard event={fullEvent} />)

      const registerButton = screen.getByRole('button', { name: /register|sign up/i })
      expect(registerButton).toBeDisabled()
    })

    it('shows save button for bookmarking', () => {
      render(<EventCard event={mockEvent} />)
      const saveButton = screen.getByRole('button', { name: /save|bookmark/i })
      expect(saveButton).toBeInTheDocument()
    })

    it('handles save button click', async () => {
      const user = userEvent.setup()
      const onSave = vi.fn()
      render(<EventCard event={mockEvent} onSave={onSave} />)

      const saveButton = screen.getByRole('button', { name: /save|bookmark/i })
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith(mockEvent.id)
    })

    it('shows share button', () => {
      render(<EventCard event={mockEvent} />)
      const shareButton = screen.getByRole('button', { name: /share/i })
      expect(shareButton).toBeInTheDocument()
    })

    it('opens event details when card is clicked', async () => {
      const user = userEvent.setup()
      const onViewDetails = vi.fn()
      render(<EventCard event={mockEvent} onViewDetails={onViewDetails} />)

      const card = screen.getByRole('article')
      await user.click(card)

      expect(onViewDetails).toHaveBeenCalledWith(mockEvent.id)
    })
  })

  // ========== STYLING TESTS ==========

  describe('Styling and Display', () => {
    it('applies correct styling classes', () => {
      render(<EventCard event={mockEvent} />)
      const card = screen.getByRole('article')
      expect(card).toHaveClass('event-card')
    })

    it('applies upcoming status styling', () => {
      render(<EventCard event={mockEvent} />)
      const statusBadge = screen.getByText(/upcoming/i)
      expect(statusBadge).toHaveClass('status-upcoming')
    })

    it('applies sold out styling when appropriate', () => {
      const soldOut = { ...mockEvent, registered: 30, capacity: 30 }
      render(<EventCard event={soldOut} />)
      const statusBadge = screen.getByText(/sold out|full/i)
      expect(statusBadge).toHaveClass('status-full')
    })

    it('supports dark mode styling', () => {
      const html = document.documentElement
      html.classList.add('dark')

      render(<EventCard event={mockEvent} />)
      const card = screen.getByRole('article')
      expect(card).toHaveClass('dark:bg-gray-800')

      html.classList.remove('dark')
    })
  })

  // ========== RESPONSIVE DESIGN TESTS ==========

  describe('Responsive Design', () => {
    it('has responsive layout classes', () => {
      render(<EventCard event={mockEvent} />)
      const card = screen.getByRole('article')
      expect(card).toHaveClass('w-full', 'md:w-80', 'lg:w-96')
    })

    it('displays image with correct aspect ratio', () => {
      render(<EventCard event={mockEvent} />)
      const image = screen.getByRole('img', { name: /book club/i })
      const container = image.parentElement
      expect(container).toHaveClass('aspect-video')
    })
  })

  // ========== ERROR HANDLING TESTS ==========

  describe('Error Handling', () => {
    it('handles missing image gracefully', () => {
      const noImageEvent = { ...mockEvent, image: null }
      render(<EventCard event={noImageEvent} />)

      const placeholder = screen.getByAltText(/event placeholder/i)
      expect(placeholder).toBeInTheDocument()
    })

    it('handles missing description', () => {
      const noDescEvent = { ...mockEvent, description: null }
      render(<EventCard event={noDescEvent} />)

      const card = screen.getByRole('article')
      expect(card).toBeInTheDocument()
    })

    it('handles empty tags array', () => {
      const noTagsEvent = { ...mockEvent, tags: [] }
      render(<EventCard event={noTagsEvent} />)

      const card = screen.getByRole('article')
      expect(card).toBeInTheDocument()
    })
  })

  // ========== ACCESSIBILITY TESTS ==========

  describe('Accessibility (WCAG AA)', () => {
    it('has semantic article element', () => {
      render(<EventCard event={mockEvent} />)
      expect(screen.getByRole('article')).toBeInTheDocument()
    })

    it('image has alt text', () => {
      render(<EventCard event={mockEvent} />)
      const image = screen.getByRole('img')
      expect(image).toHaveAttribute('alt')
    })

    it('buttons have accessible labels', () => {
      render(<EventCard event={mockEvent} />)

      const registerBtn = screen.getByRole('button', { name: /register|sign up/i })
      expect(registerBtn).toHaveAttribute('aria-label')

      const saveBtn = screen.getByRole('button', { name: /save|bookmark/i })
      expect(saveBtn).toHaveAttribute('aria-label')
    })

    it('time element has machine-readable datetime', () => {
      render(<EventCard event={mockEvent} />)
      const timeElement = screen.getByRole('time')
      expect(timeElement).toHaveAttribute('dateTime')
    })

    it('capacity information is semantic', () => {
      render(<EventCard event={mockEvent} />)
      const capacity = screen.getByText(/15 \/ 30|15 of 30/)
      expect(capacity).toHaveClass('sr-only')
    })

    it('status badge has proper role', () => {
      render(<EventCard event={mockEvent} />)
      const statusBadge = screen.getByText(/upcoming/i)
      expect(statusBadge).toHaveAttribute('role', 'status')
    })

    it('is keyboard navigable', async () => {
      const user = userEvent.setup()
      render(<EventCard event={mockEvent} />)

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
      render(<EventCard event={mockEvent} />)

      // All key information should be present
      expect(screen.getByText('Book Club Meeting')).toBeInTheDocument()
      expect(screen.getByText('Monthly book club discussion')).toBeInTheDocument()
      expect(screen.getByText('Main Library')).toBeInTheDocument()
      expect(screen.getByText(/books/)).toBeInTheDocument()
    })

    it('handles event data updates', () => {
      const { rerender } = render(<EventCard event={mockEvent} />)

      expect(screen.getByText('15 / 30')).toBeInTheDocument()

      // Update capacity
      const updatedEvent = { ...mockEvent, registered: 20 }
      rerender(<EventCard event={updatedEvent} />)

      expect(screen.getByText('20 / 30')).toBeInTheDocument()
    })

    it('reflects full event status changes', () => {
      const { rerender } = render(<EventCard event={mockEvent} />)

      const registerBtn = screen.getByRole('button', { name: /register|sign up/i })
      expect(registerBtn).not.toBeDisabled()

      // Update to full
      const fullEvent = { ...mockEvent, registered: 30, capacity: 30 }
      rerender(<EventCard event={fullEvent} />)

      const updatedBtn = screen.getByRole('button', { name: /register|sign up/i })
      expect(updatedBtn).toBeDisabled()
    })
  })
})
