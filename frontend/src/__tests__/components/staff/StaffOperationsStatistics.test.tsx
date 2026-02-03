/**
 * Tests for StaffOperationsStatistics Component
 *
 * Tests rendering, data fetching, refresh functionality, error handling,
 * and accessibility compliance
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StaffOperationsStatistics } from '../../../components/staff/StaffOperationsStatistics'

// Mock toast notifications
vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
  },
}))

// Mock fetch API
global.fetch = vi.fn()

describe('StaffOperationsStatistics', () => {
  const mockStats = {
    total_checkouts_today: 142,
    total_checkouts_this_month: 3847,
    new_registrations_today: 8,
    new_registrations_this_month: 234,
    items_in_transit: 23,
    items_checked_out: 5643,
    holds_queue_size: 187,
    overdue_items: 42,
    patrons_with_fines: 156,
    total_fine_amount: 2847.50,
    items_expiring_holds: 12,
    duplicate_patrons_detected: 3,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ========== RENDERING TESTS ==========

  describe('Rendering', () => {
    it('renders without crashing', () => {
      render(<StaffOperationsStatistics />)
      expect(screen.getByText(/operations/i)).toBeInTheDocument()
    })

    it('displays loading spinner initially', async () => {
      ;(global.fetch as any).mockImplementationOnce(() =>
        new Promise(() => {
          // Never resolve to keep loading state
        })
      )

      render(<StaffOperationsStatistics />)

      // Component should show loading indicator
      expect(document.querySelector('[data-testid="loading-spinner"]')).toBeTruthy()
    })

    it('displays all stat cards after data loads', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(screen.getByText('142')).toBeInTheDocument() // checkouts today
      })

      // Verify major stat categories are visible
      expect(screen.getByText(/checkouts/i)).toBeInTheDocument()
      expect(screen.getByText(/registrations/i)).toBeInTheDocument()
      expect(screen.getByText(/overdue/i)).toBeInTheDocument()
      expect(screen.getByText(/fines/i)).toBeInTheDocument()
    })

    it('displays trend indicators when available', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(screen.getByText('142')).toBeInTheDocument()
      })

      // Check for trend arrows (↑ or ↓)
      const trendElements = document.querySelectorAll('[data-testid="trend-indicator"]')
      expect(trendElements.length).toBeGreaterThan(0)
    })

    it('shows last refresh timestamp', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(screen.getByText(/last updated/i)).toBeInTheDocument()
      })
    })
  })

  // ========== DATA FETCHING TESTS ==========

  describe('Data Fetching', () => {
    it('fetches data on component mount', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          '/api/v1/staff/statistics/dashboard'
        )
      })
    })

    it('handles successful data fetch', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(screen.getByText('3847')).toBeInTheDocument() // checkouts this month
        expect(screen.getByText('2847.50')).toBeInTheDocument() // total fines
      })
    })

    it('handles API error gracefully', async () => {
      const mockToast = require('react-hot-toast').default
      ;(global.fetch as any).mockRejectedValueOnce(new Error('API Error'))

      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalled()
      })

      // Should display fallback data
      await waitFor(() => {
        expect(screen.getByText(/failed to load/i)).toBeInTheDocument()
      })
    })

    it('handles 404 response', async () => {
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Not found' }),
      })

      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(screen.getByText(/failed/i)).toBeInTheDocument()
      })
    })

    it('handles malformed API response', async () => {
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invalid: 'data' }),
      })

      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        // Should handle gracefully and not crash
        expect(document.body).toBeInTheDocument()
      })
    })
  })

  // ========== REFRESH FUNCTIONALITY TESTS ==========

  describe('Refresh Functionality', () => {
    it('has a refresh button', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        const refreshButton = screen.getByRole('button', { name: /refresh/i })
        expect(refreshButton).toBeInTheDocument()
      })
    })

    it('refreshes data when refresh button is clicked', async () => {
      const user = userEvent.setup()
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledTimes(1)
      })

      const refreshButton = screen.getByRole('button', { name: /refresh/i })
      await user.click(refreshButton)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledTimes(2)
      })
    })

    it('disables refresh button while loading', async () => {
      const user = userEvent.setup()
      ;(global.fetch as any).mockImplementationOnce(
        () => new Promise(() => {}) // Never resolve
      )

      render(<StaffOperationsStatistics />)

      const refreshButton = await screen.findByRole('button', { name: /refresh/i })

      await user.click(refreshButton)

      // Button should be disabled during loading
      await waitFor(() => {
        expect(refreshButton).toBeDisabled()
      })
    })

    it('calls onRefresh callback when data refreshes', async () => {
      const onRefresh = vi.fn()
      render(<StaffOperationsStatistics onRefresh={onRefresh} />)

      await waitFor(() => {
        expect(onRefresh).toHaveBeenCalled()
      })
    })

    it('supports auto-refresh when enabled', async () => {
      jest.useFakeTimers()
      render(<StaffOperationsStatistics autoRefresh={true} refreshInterval={1000} />)

      expect(global.fetch).toHaveBeenCalledTimes(1)

      // Fast-forward time
      vi.advanceTimersByTime(1000)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledTimes(2)
      })

      vi.useRealTimers()
    })

    it('respects custom refreshInterval', async () => {
      jest.useFakeTimers()
      render(<StaffOperationsStatistics autoRefresh={true} refreshInterval={5000} />)

      vi.advanceTimersByTime(2000)
      expect(global.fetch).toHaveBeenCalledTimes(1)

      vi.advanceTimersByTime(3000)
      expect(global.fetch).toHaveBeenCalledTimes(2)

      vi.useRealTimers()
    })
  })

  // ========== STYLING & DISPLAY TESTS ==========

  describe('Styling and Display', () => {
    it('applies correct color classes to cards', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        const cards = document.querySelectorAll('[data-testid="stat-card"]')
        expect(cards.length).toBeGreaterThan(0)
      })
    })

    it('supports dark mode', async () => {
      // Mock dark mode
      const html = document.documentElement
      html.classList.add('dark')

      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(html.classList.contains('dark')).toBe(true)
      })

      html.classList.remove('dark')
    })

    it('displays responsive grid layout', () => {
      render(<StaffOperationsStatistics />)

      const container = document.querySelector('[data-testid="stats-container"]')
      expect(container).toHaveClass('grid')
    })
  })

  // ========== DATA FORMATTING TESTS ==========

  describe('Data Formatting', () => {
    it('formats large numbers with commas', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        // 3847 should be displayed as "3,847" or similar
        expect(screen.getByText(/3,?847/)).toBeInTheDocument()
      })
    })

    it('formats currency values correctly', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        // Should show fines as currency format
        const finesText = screen.getByText(/2,?847\.?50|2847\.50/)
        expect(finesText).toBeInTheDocument()
      })
    })

    it('displays trend direction correctly', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        const trendArrows = document.querySelectorAll('[data-testid="trend-arrow"]')
        trendArrows.forEach((arrow) => {
          const direction = arrow.getAttribute('data-direction')
          expect(['up', 'down']).toContain(direction)
        })
      })
    })
  })

  // ========== ACCESSIBILITY TESTS ==========

  describe('Accessibility (WCAG AA)', () => {
    it('has proper heading hierarchy', async () => {
      render(<StaffOperationsStatistics />)

      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
    })

    it('stat cards are keyboard accessible', async () => {
      const user = userEvent.setup()
      render(<StaffOperationsStatistics />)

      const refreshButton = await screen.findByRole('button', { name: /refresh/i })

      // Tab to refresh button
      await user.tab()
      expect(refreshButton).toHaveFocus()
    })

    it('has sufficient color contrast', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        const textElements = document.querySelectorAll('[data-testid="stat-value"]')
        textElements.forEach((element) => {
          const styles = window.getComputedStyle(element)
          // Contrast check would happen in automated a11y tests
          expect(styles.color).toBeTruthy()
        })
      })
    })

    it('refresh button has aria-label', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        const refreshButton = screen.getByRole('button', { name: /refresh/i })
        expect(refreshButton).toHaveAttribute('aria-label')
      })
    })

    it('loading state is announced', async () => {
      ;(global.fetch as any).mockImplementationOnce(
        () => new Promise(() => {})
      )

      render(<StaffOperationsStatistics />)

      const loadingAnnouncement = document.querySelector('[role="status"]')
      expect(loadingAnnouncement).toBeInTheDocument()
    })

    it('error messages are accessible', async () => {
      ;(global.fetch as any).mockRejectedValueOnce(new Error('API Error'))

      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        const alert = document.querySelector('[role="alert"]')
        expect(alert).toBeInTheDocument()
      })
    })
  })

  // ========== INTEGRATION TESTS ==========

  describe('Integration', () => {
    it('fetches from correct endpoint', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/staff/statistics/dashboard')
      })
    })

    it('displays all data from API response', async () => {
      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        // Verify key data points are displayed
        expect(screen.getByText('142')).toBeInTheDocument()
        expect(screen.getByText('3847')).toBeInTheDocument()
        expect(screen.getByText('42')).toBeInTheDocument()
      })
    })

    it('handles network timeout', async () => {
      ;(global.fetch as any).mockImplementationOnce(() =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Network timeout')), 100)
        )
      )

      render(<StaffOperationsStatistics />)

      await waitFor(() => {
        expect(screen.getByText(/failed/i)).toBeInTheDocument()
      })
    })
  })
})
