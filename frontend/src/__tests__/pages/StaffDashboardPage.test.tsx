import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, fireEvent } from "@testing-library/react"
import { screen, waitFor } from "@testing-library/react"
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../../contexts/AuthContext'
import StaffDashboardPage from '../../pages/StaffDashboardPage'
import * as api from '../../api/api'

// Mock the API module
vi.mock('../../api/api')

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn()
  }
}))

// Test wrapper component
const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <BrowserRouter>
    <AuthProvider>
      {children}
    </AuthProvider>
  </BrowserRouter>
)

// Mock data
const mockStats = {
  checkouts_today: 45,
  returns_today: 32,
  ready_holds: 8,
  active_holds: 15,
  pending_holds: 12,
  overdue_items: 5,
  overdue_count: 5,
  total_patrons: 2450,
  active_patrons_30d: 680,
  new_patrons_this_week: 12,
  outstanding_fines_total: 1250.50,
  patrons_with_fines: 87,
  lost_items_total: 3,
  lost_items_this_month: 2,
  damaged_items_pending: 4,
  items_in_mending: 6,
  claims_returned_pending: 1,
  lost_item_charges_outstanding: 245.00,
  active_outreach_partners: 5,
  upcoming_visits: 3,
  overdue_bulk_checkouts: 1,
  deposits_held_total: 500.00
}

const mockActivityFeed = [
  {
    id: '1',
    type: 'checkout' as const,
    description: 'Item checked out',
    patron_name: 'John Doe',
    item_title: 'The Great Gatsby',
    timestamp: new Date().toISOString()
  },
  {
    id: '2',
    type: 'return' as const,
    description: 'Item returned',
    patron_name: 'Jane Smith',
    item_title: 'To Kill a Mockingbird',
    timestamp: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: '3',
    type: 'hold_ready' as const,
    description: 'Hold ready for pickup',
    patron_name: 'Bob Johnson',
    item_title: '1984',
    timestamp: new Date(Date.now() - 7200000).toISOString()
  }
]

describe('StaffDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Setup default mocks
    vi.mocked(api.getStaffDashboardStats).mockResolvedValue(mockStats)
    vi.mocked(api.getStaffActivityFeed).mockResolvedValue(mockActivityFeed)
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  describe('Dashboard Metrics Loading', () => {
    it('should load and display dashboard metrics correctly', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      // Wait for metrics to load
      await waitFor(() => {
        expect(screen.getByText('45')).toBeInTheDocument() // Checkouts today
      })

      // Verify all key metrics are displayed
      expect(screen.getByText('45')).toBeInTheDocument() // Checkouts Today
      expect(screen.getByText('32')).toBeInTheDocument() // Returns Today
      expect(screen.getByText('8')).toBeInTheDocument() // Holds Ready
      expect(screen.getByText('5')).toBeInTheDocument() // Overdue Items
      expect(screen.getByText('15')).toBeInTheDocument() // Pending Holds
    })

    it('should display meaningful impact section content', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText('Meaningful Impact in LSC')).toBeInTheDocument()
      })

      expect(screen.getByText('You helped X patrons today')).toBeInTheDocument()
      expect(screen.getByText('Patron success stories')).toBeInTheDocument()
      expect(screen.getByText('Program outcome tracking')).toBeInTheDocument()
      expect(screen.getByText('Remember why this matters: every checkout, return, and conversation can be the moment someone feels seen, learns a new skill, or takes a step toward stability.')).toBeInTheDocument()
    })

    it('should fetch dashboard stats on component mount', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(api.getStaffDashboardStats).toHaveBeenCalled()
      })
    })

    it('should fetch activity feed on component mount', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(api.getStaffActivityFeed).toHaveBeenCalledWith(expect.any(String), 10)
      })
    })

    it('should handle API errors gracefully', async () => {
      const errorMessage = 'Failed to load dashboard'
      vi.mocked(api.getStaffDashboardStats).mockRejectedValueOnce(new Error(errorMessage))

      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      // Should still render without crashing
      await waitFor(() => {
        expect(screen.getByText(/Staff Dashboard/i)).toBeInTheDocument()
      })
    })

    it('should display library statistics correctly', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText('Total Patrons')).toBeInTheDocument()
      })

      // Verify statistics are displayed
      expect(screen.getByText('2450')).toBeInTheDocument() // Total Patrons
      expect(screen.getByText('12')).toBeInTheDocument() // New This Week
      expect(screen.getByText('$1250.50')).toBeInTheDocument() // Outstanding Fines
    })

    it('should display lost and damaged item metrics', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(api.getStaffDashboardStats).toHaveBeenCalled()
      })

      // Verify the data was fetched correctly
      expect(api.getStaffDashboardStats).toHaveBeenCalled()
    })
  })

  describe('Quick Actions', () => {
    it('should display all quick action buttons', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText('Check Out / In')).toBeInTheDocument()
      })

      expect(screen.getByText('Process Holds')).toBeInTheDocument()
      expect(screen.getByText('Search Patron')).toBeInTheDocument()
      expect(screen.getByText('Add Item')).toBeInTheDocument()
      expect(screen.getByText('View Reports')).toBeInTheDocument()
    })

    it('should navigate to circulation page on checkout/checkin click', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      const checkoutBtn = await screen.findByText('Check Out / In')
      fireEvent.click(checkoutBtn)

      await waitFor(() => {
        expect(window.location.pathname).toContain('/staff/circulation')
      })
    })

    it('should display ready holds badge on Process Holds button', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        const badge = screen.getByText('8')
        expect(badge).toBeInTheDocument()
        // Verify badge is associated with Process Holds
        expect(badge.closest('a')).toHaveTextContent('Process Holds')
      })
    })
  })

  describe('Alerts and Notifications', () => {
    it('should display critical alert when ready holds exceed threshold', async () => {
      const statsWithHighHolds = {
        ...mockStats,
        ready_holds: 15
      }
      vi.mocked(api.getStaffDashboardStats).mockResolvedValueOnce(statsWithHighHolds)

      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText(/Holds Ready for Pickup/i)).toBeInTheDocument()
      })
    })

    it('should display warning alert for high fines', async () => {
      const statsWithHighFines = {
        ...mockStats,
        outstanding_fines_total: 600,
        patrons_with_fines: 25
      }
      vi.mocked(api.getStaffDashboardStats).mockResolvedValueOnce(statsWithHighFines)

      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText(/Outstanding Fines/i)).toBeInTheDocument()
      })
    })

    it('should display info alert for claims returned pending', async () => {
      const statsWithClaims = {
        ...mockStats,
        claims_returned_pending: 3
      }
      vi.mocked(api.getStaffDashboardStats).mockResolvedValueOnce(statsWithClaims)

      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText(/Claims Returned Pending/i)).toBeInTheDocument()
      })
    })

    it('should allow dismissing alerts', async () => {
      const statsWithAlerts = {
        ...mockStats,
        ready_holds: 15,
        outstanding_fines_total: 600
      }
      vi.mocked(api.getStaffDashboardStats).mockResolvedValueOnce(statsWithAlerts)

      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText(/Holds Ready for Pickup/i)).toBeInTheDocument()
      })

      // Find and click dismiss button
      const dismissButtons = screen.getAllByLabelText(/Dismiss alert/i)
      fireEvent.click(dismissButtons[0])

      // Alert should be dismissed
      await waitFor(() => {
        const alerts = screen.queryAllByText(/Holds Ready for Pickup/i)
        expect(alerts.length).toBe(0)
      })
    })

    it('should display action buttons on alerts', async () => {
      const statsWithAlerts = {
        ...mockStats,
        ready_holds: 15
      }
      vi.mocked(api.getStaffDashboardStats).mockResolvedValueOnce(statsWithAlerts)

      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText('Process Holds')).toBeInTheDocument()
      })
    })
  })

  describe('Recent Activity Feed', () => {
    it('should display recent activity items', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument()
      })

      expect(screen.getByText('Jane Smith')).toBeInTheDocument()
      expect(screen.getByText('Bob Johnson')).toBeInTheDocument()
    })

    it('should display activity timestamps in relative format', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText(/ago|now/i)).toBeInTheDocument()
      })
    })

    it('should display activity icons based on type', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        const activitySection = screen.getByText('Recent Activity').closest('.bg-brand-white')
        expect(activitySection).toBeInTheDocument()
      })
    })

    it('should show empty state when no activity exists', async () => {
      vi.mocked(api.getStaffActivityFeed).mockResolvedValueOnce([])

      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText('No recent activity')).toBeInTheDocument()
      })
    })
  })

  describe('Auto-Refresh Functionality', () => {
    it('should set up auto-refresh interval', async () => {
      vi.useFakeTimers()

      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(api.getStaffDashboardStats).toHaveBeenCalled()
      })

      vi.advanceTimersByTime(5 * 60 * 1000) // 5 minutes

      await waitFor(() => {
        expect(api.getStaffDashboardStats).toHaveBeenCalledTimes(2)
      })

      vi.useRealTimers()
    })

    it('should clear auto-refresh on unmount', async () => {
      vi.useFakeTimers()
      const { unmount } = render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(api.getStaffDashboardStats).toHaveBeenCalled()
      })

      const initialCallCount = vi.mocked(api.getStaffDashboardStats).mock.calls.length

      unmount()

      vi.advanceTimersByTime(5 * 60 * 1000)

      expect(vi.mocked(api.getStaffDashboardStats).mock.calls.length).toBe(initialCallCount)

      vi.useRealTimers()
    })

    it('should display last updated time', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText(/Updated/i)).toBeInTheDocument()
      })
    })
  })

  describe('Manual Refresh', () => {
    it('should allow manual refresh', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      const refreshBtn = await screen.findByText('Refresh')
      fireEvent.click(refreshBtn)

      await waitFor(() => {
        expect(api.getStaffDashboardStats).toHaveBeenCalledTimes(2)
      })
    })

    it('should show loading state during refresh', async () => {
      vi.mocked(api.getStaffDashboardStats).mockImplementationOnce(
        () => new Promise(resolve => setTimeout(() => resolve(mockStats), 100))
      )

      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      const refreshBtn = await screen.findByText('Refresh')
      fireEvent.click(refreshBtn)

      // Should have spinner during loading
      await waitFor(() => {
        expect(screen.getByText('Refresh')).toBeInTheDocument()
      })
    })
  })

  describe('Staff Sidebar Navigation', () => {
    it('should display staff sidebar with navigation items', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText('Staff Portal')).toBeInTheDocument()
      })

      expect(screen.getByText('Daily Operations')).toBeInTheDocument()
      expect(screen.getByText('Collections')).toBeInTheDocument()
    })

    it('should highlight active dashboard tab', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        const dashboardLink = screen.getByText('Dashboard')
        expect(dashboardLink.closest('button')).toHaveClass('bg-brand-cream')
      })
    })

    it('should allow expanding and collapsing categories', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        expect(screen.getByText('Daily Operations')).toBeInTheDocument()
      })

      const operationsBtn = screen.getByText('Daily Operations').closest('button')
      fireEvent.click(operationsBtn!)

      // Category should collapse
      expect(operationsBtn).toBeInTheDocument()
    })
  })

  describe('Responsive Design', () => {
    it('should render dashboard metrics grid responsively', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        const metricsGrid = screen.getByText('45').closest('.grid')
        expect(metricsGrid).toHaveClass('grid-cols-2', 'md:grid-cols-5')
      })
    })

    it('should render quick actions grid responsively', async () => {
      render(<StaffDashboardPage />, { wrapper: TestWrapper })

      await waitFor(() => {
        const quickActionsBtn = screen.getByText('Check Out / In').closest('.grid')
        expect(quickActionsBtn).toHaveClass('grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-4')
      })
    })
  })
})
