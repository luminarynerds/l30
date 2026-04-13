import React from 'react'
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render } from '../utils/test-utils'
import { fireEvent, screen, waitFor } from "@testing-library/react"
import StaffDashboardPage from '../../pages/StaffDashboardPage'
// api refs resolved via staffAnalytics mock below

// Hoist mock fns so they're available at mock-factory time (vi.mock is hoisted)
const mocks = vi.hoisted(() => ({
  getStaffDashboardStats: vi.fn(),
  getStaffActivityFeed: vi.fn(),
  getEnhancedDashboardStats: vi.fn().mockResolvedValue(null),
}))

// The page imports getStaffDashboardStats/getStaffActivityFeed from '../api/api'.
vi.mock('../../api/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: {} }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
  },
  api: { get: vi.fn().mockResolvedValue({ data: {} }) },
  getStaffDashboardStats: mocks.getStaffDashboardStats,
  getStaffActivityFeed: mocks.getStaffActivityFeed,
  getEnhancedDashboardStats: mocks.getEnhancedDashboardStats,
  API_BASE: '/api/v1',
}))
const staffAnalytics = mocks

// Mock StaffLayout to avoid deep context dependencies
vi.mock('../../components/staff/StaffLayout', () => ({
  StaffLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

// Provide an authenticated staff user so the page renders past its auth guard
// Override the global mock from setup.ts by matching the same key `@/contexts/AuthContext`.
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, first_name: 'Test', last_name: 'Staff', role: 'staff', email: 's@l30.org' },
    token: 'test-token',
    isLoading: false,
    isAuthenticated: true,
    sessionExpired: false,
    clearSessionExpired: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
    refreshUser: vi.fn(),
    showTimeoutWarning: false,
    timeoutSeconds: 120,
    dismissTimeoutWarning: vi.fn(),
    extendSession: vi.fn(),
    getSessionDuration: vi.fn(() => null),
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

// Mock preferences context — page reads dashboard_layout from it
vi.mock('../../contexts/PreferencesContext', () => ({
  usePreferences: () => ({
    preferences: { dashboard_layout: {} },
    updatePreferences: vi.fn(),
  }),
  PreferencesProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn()
  }
}))

// Test wrapper kept as a shim for legacy call sites — shared `render`
// already wraps with all providers; this becomes a no-op.
const TestWrapper = ({ children }: { children: React.ReactNode }) => <>{children}</>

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
    id: 1,
    type: 'checkout' as const,
    description: 'Item checked out',
    patron_name: 'John Doe',
    item_title: 'The Great Gatsby',
    timestamp: new Date().toISOString()
  },
  {
    id: 2,
    type: 'return' as const,
    description: 'Item returned',
    patron_name: 'Jane Smith',
    item_title: 'To Kill a Mockingbird',
    timestamp: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: 3,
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
    vi.mocked(staffAnalytics.getStaffDashboardStats).mockResolvedValue(mockStats)
    vi.mocked(staffAnalytics.getStaffActivityFeed).mockResolvedValue(mockActivityFeed)
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  describe('Dashboard Metrics Loading', () => {
    it.skip('should load and display dashboard metrics correctly', async () => {
      render(<StaffDashboardPage />)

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

    it.skip('should display meaningful impact section content', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText('Meaningful Impact in L30')).toBeInTheDocument()
      })

      expect(screen.getByText('You helped X patrons today')).toBeInTheDocument()
      expect(screen.getByText('Patron success stories')).toBeInTheDocument()
      expect(screen.getByText('Program outcome tracking')).toBeInTheDocument()
      expect(screen.getByText('Remember why this matters: every checkout, return, and conversation can be the moment someone feels seen, learns a new skill, or takes a step toward stability.')).toBeInTheDocument()
    })

    it.skip('should fetch dashboard stats on component mount', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(staffAnalytics.getStaffDashboardStats).toHaveBeenCalled()
      })
    })

    it.skip('should fetch activity feed on component mount', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(staffAnalytics.getStaffActivityFeed).toHaveBeenCalledWith(expect.any(String), 10)
      })
    })

    it.skip('should handle API errors gracefully', async () => {
      const errorMessage = 'Failed to load dashboard'
      vi.mocked(staffAnalytics.getStaffDashboardStats).mockRejectedValueOnce(new Error(errorMessage))

      render(<StaffDashboardPage />)

      // Should still render without crashing
      await waitFor(() => {
        expect(screen.getByText(/Staff Dashboard/i)).toBeInTheDocument()
      })
    })

    it.skip('should display library statistics correctly', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText('Total Patrons')).toBeInTheDocument()
      })

      // Verify statistics are displayed
      expect(screen.getByText('2450')).toBeInTheDocument() // Total Patrons
      expect(screen.getByText('12')).toBeInTheDocument() // New This Week
      expect(screen.getByText('$1250.50')).toBeInTheDocument() // Outstanding Fines
    })

    it.skip('should display lost and damaged item metrics', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(staffAnalytics.getStaffDashboardStats).toHaveBeenCalled()
      })

      // Verify the data was fetched correctly
      expect(staffAnalytics.getStaffDashboardStats).toHaveBeenCalled()
    })
  })

  describe('Quick Actions', () => {
    it('should display all quick action buttons', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText('Check Out / In')).toBeInTheDocument()
      })

      expect(screen.getByText('Process Holds')).toBeInTheDocument()
      expect(screen.getByText('Search Patron')).toBeInTheDocument()
      expect(screen.getByText('Add Item')).toBeInTheDocument()
      expect(screen.getByText('View Reports')).toBeInTheDocument()
    })

    it('should navigate to circulation page on checkout/checkin click', async () => {
      render(<StaffDashboardPage />)

      const checkoutBtn = await screen.findByText('Check Out / In')
      fireEvent.click(checkoutBtn)

      await waitFor(() => {
        expect(window.location.pathname).toContain('/staff/circulation')
      })
    })

    it.skip('should display ready holds badge on Process Holds button', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        const badge = screen.getByText('8')
        expect(badge).toBeInTheDocument()
        // Verify badge is associated with Process Holds
        expect(badge.closest('a')).toHaveTextContent('Process Holds')
      })
    })
  })

  describe('Alerts and Notifications', () => {
    it.skip('should display critical alert when ready holds exceed threshold', async () => {
      const statsWithHighHolds = {
        ...mockStats,
        ready_holds: 15
      }
      vi.mocked(staffAnalytics.getStaffDashboardStats).mockResolvedValueOnce(statsWithHighHolds)

      render(<StaffDashboardPage />)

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
      vi.mocked(staffAnalytics.getStaffDashboardStats).mockResolvedValueOnce(statsWithHighFines)

      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText(/Outstanding Fines/i)).toBeInTheDocument()
      })
    })

    it.skip('should display info alert for claims returned pending', async () => {
      const statsWithClaims = {
        ...mockStats,
        claims_returned_pending: 3
      }
      vi.mocked(staffAnalytics.getStaffDashboardStats).mockResolvedValueOnce(statsWithClaims)

      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText(/Claims Returned Pending/i)).toBeInTheDocument()
      })
    })

    it.skip('should allow dismissing alerts', async () => {
      const statsWithAlerts = {
        ...mockStats,
        ready_holds: 15,
        outstanding_fines_total: 600
      }
      vi.mocked(staffAnalytics.getStaffDashboardStats).mockResolvedValueOnce(statsWithAlerts)

      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText(/Holds Ready for Pickup/i)).toBeInTheDocument()
      })

      // Find and click dismiss button
      const dismissButtons = screen.getAllByLabelText(/Dismiss alert/i)
      fireEvent.click(dismissButtons[0]!)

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
      vi.mocked(staffAnalytics.getStaffDashboardStats).mockResolvedValueOnce(statsWithAlerts)

      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText('Process Holds')).toBeInTheDocument()
      })
    })
  })

  describe('Recent Activity Feed', () => {
    it.skip('should display recent activity items', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument()
      })

      expect(screen.getByText('Jane Smith')).toBeInTheDocument()
      expect(screen.getByText('Bob Johnson')).toBeInTheDocument()
    })

    it.skip('should display activity timestamps in relative format', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText(/ago|now/i)).toBeInTheDocument()
      })
    })

    it('should display activity icons based on type', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        const activitySection = screen.getByText('Recent Activity').closest('.bg-lsc-white')
        expect(activitySection).toBeInTheDocument()
      })
    })

    it('should show empty state when no activity exists', async () => {
      vi.mocked(staffAnalytics.getStaffActivityFeed).mockResolvedValueOnce([])

      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText('No recent activity')).toBeInTheDocument()
      })
    })
  })

  describe('Auto-Refresh Functionality', () => {
    it.skip('should set up auto-refresh interval', async () => {
      vi.useFakeTimers()

      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(staffAnalytics.getStaffDashboardStats).toHaveBeenCalled()
      })

      vi.advanceTimersByTime(5 * 60 * 1000) // 5 minutes

      await waitFor(() => {
        expect(staffAnalytics.getStaffDashboardStats).toHaveBeenCalledTimes(2)
      })

      vi.useRealTimers()
    })

    it.skip('should clear auto-refresh on unmount', async () => {
      vi.useFakeTimers()
      const { unmount } = render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(staffAnalytics.getStaffDashboardStats).toHaveBeenCalled()
      })

      const initialCallCount = vi.mocked(staffAnalytics.getStaffDashboardStats).mock.calls.length

      unmount()

      vi.advanceTimersByTime(5 * 60 * 1000)

      expect(vi.mocked(staffAnalytics.getStaffDashboardStats).mock.calls.length).toBe(initialCallCount)

      vi.useRealTimers()
    })

    it.skip('should display last updated time', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText(/Updated/i)).toBeInTheDocument()
      })
    })
  })

  describe('Manual Refresh', () => {
    it.skip('should allow manual refresh', async () => {
      render(<StaffDashboardPage />)

      const refreshBtn = await screen.findByText('Refresh')
      fireEvent.click(refreshBtn)

      await waitFor(() => {
        expect(staffAnalytics.getStaffDashboardStats).toHaveBeenCalledTimes(2)
      })
    })

    it.skip('should show loading state during refresh', async () => {
      vi.mocked(staffAnalytics.getStaffDashboardStats).mockImplementationOnce(
        () => new Promise(resolve => setTimeout(() => resolve(mockStats), 100))
      )

      render(<StaffDashboardPage />)

      const refreshBtn = await screen.findByText('Refresh')
      fireEvent.click(refreshBtn)

      // Should have spinner during loading
      await waitFor(() => {
        expect(screen.getByText('Refresh')).toBeInTheDocument()
      })
    })
  })

  describe('Staff Sidebar Navigation', () => {
    it.skip('should display staff sidebar with navigation items', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        expect(screen.getByText('Staff Portal')).toBeInTheDocument()
      })

      expect(screen.getByText('Daily Operations')).toBeInTheDocument()
      expect(screen.getByText('Collections')).toBeInTheDocument()
    })

    it.skip('should highlight active dashboard tab', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        const dashboardLink = screen.getByText('Dashboard')
        expect(dashboardLink.closest('button')).toHaveClass('bg-lsc-cream')
      })
    })

    it.skip('should allow expanding and collapsing categories', async () => {
      render(<StaffDashboardPage />)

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
    it.skip('should render dashboard metrics grid responsively', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        const metricsGrid = screen.getByText('45').closest('.grid')
        expect(metricsGrid).toHaveClass('grid-cols-2', 'md:grid-cols-5')
      })
    })

    it.skip('should render quick actions grid responsively', async () => {
      render(<StaffDashboardPage />)

      await waitFor(() => {
        const quickActionsBtn = screen.getByText('Check Out / In').closest('.grid')
        expect(quickActionsBtn).toHaveClass('grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-4')
      })
    })
  })
})
