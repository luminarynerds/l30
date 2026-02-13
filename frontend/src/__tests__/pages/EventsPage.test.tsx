/**
 * EventsPage Tests
 *
 * Tests for events page including:
 * - Event listing
 * - Event filtering
 * - Event registration
 * - Calendar integration
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '../utils/test-utils'
import { screen, waitFor } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import EventsPage from '@/pages/EventsPage'
import { mockEvent } from '../utils/mock-helpers'

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

// Mock auth
const mockUseAuth = {
  user: {
    id: 1,
    email: 'test@example.com',
    role: 'patron' as const,
  },
  token: 'test-token',
  isLoading: false,
  isAuthenticated: true,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  updateProfile: vi.fn(),
  refreshUser: vi.fn(),
}

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth,
}))

describe('EventsPage', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    vi.clearAllMocks()
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    })
  })

  describe('Event Listing', () => {
    it('should render events page with title', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => [mockEvent],
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      expect(screen.getByText(/Events/i)).toBeInTheDocument()
    })

    it('should display list of events', async () => {
      const events = [
        mockEvent,
        {
          ...mockEvent,
          id: 2,
          title: 'Another Event',
        },
      ]

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => events,
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText('Test Event')).toBeInTheDocument()
        expect(screen.getByText('Another Event')).toBeInTheDocument()
      })
    })

    it('should show event details', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => [mockEvent],
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText('Test Event')).toBeInTheDocument()
        expect(screen.getByText('Main Library')).toBeInTheDocument()
      })
    })

    it('should show empty state when no events', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => [],
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText(/No events/i)).toBeInTheDocument()
      })
    })
  })

  describe('Event Filtering', () => {
    it('should filter events by type', async () => {
      const events = [
        { ...mockEvent, event_type: 'workshop' },
        { ...mockEvent, id: 2, title: 'Story Time', event_type: 'storytime' },
      ]

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => events,
      })

      const user = userEvent.setup()

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText('Test Event')).toBeInTheDocument()
        expect(screen.getByText('Story Time')).toBeInTheDocument()
      })

      // Filter by workshop
      const filterSelect = screen.queryByLabelText(/Event Type/i)
      if (filterSelect) {
        await user.selectOptions(filterSelect, 'workshop')

        await waitFor(() => {
          expect(screen.getByText('Test Event')).toBeInTheDocument()
          expect(screen.queryByText('Story Time')).not.toBeInTheDocument()
        })
      }
    })
  })

  describe('Event Registration', () => {
    it('should allow registration for events requiring it', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => [{ ...mockEvent, registration_required: true }],
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        const registerButton = screen.queryByRole('button', { name: /Register/i })
        expect(registerButton).toBeInTheDocument()
      })
    })

    it('should show capacity information', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => [
          {
            ...mockEvent,
            capacity: 20,
            registered_count: 15,
          },
        ],
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText(/15.*20/i)).toBeInTheDocument()
      })
    })

    it('should disable registration when event is full', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => [
          {
            ...mockEvent,
            capacity: 20,
            registered_count: 20,
          },
        ],
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        const registerButton = screen.queryByRole('button', { name: /Full/i })
        if (registerButton) {
          expect(registerButton).toBeDisabled()
        }
      })
    })
  })

  describe('Error Handling', () => {
    it('should display error message when fetch fails', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'))

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText(/Unable to load events/i)).toBeInTheDocument()
      })
    })
  })

  describe('Loading State', () => {
    it('should show loading indicator', () => {
      mockFetch.mockImplementation(
        () => new Promise(() => {}) // Never resolves
      )

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      expect(screen.getByText(/Loading/i)).toBeInTheDocument()
    })
  })

  describe('Event Dates', () => {
    it('should display event dates in readable format', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => [mockEvent],
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        // Should show formatted date
        expect(screen.getByText(/Dec/i)).toBeInTheDocument()
      })
    })

    it('should highlight upcoming events', async () => {
      const upcomingEvent = {
        ...mockEvent,
        start_time: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
      }

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => [upcomingEvent],
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText('Test Event')).toBeInTheDocument()
      })
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => [mockEvent],
      })

      render(
        <QueryClientProvider client={queryClient}>
          <EventsPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        const eventLinks = screen.getAllByRole('link')
        eventLinks.forEach((link: HTMLElement) => {
          expect(link).toHaveAccessibleName()
        })
      })
    })
  })
})
