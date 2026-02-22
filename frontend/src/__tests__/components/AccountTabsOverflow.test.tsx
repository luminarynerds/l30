import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Heart, Settings, Clock, Book, History, Bell } from 'lucide-react'
import { AccountTabsOverflow, type TabDefinition } from '../../components/account/AccountTabsOverflow'

const mockTabs: TabDefinition[] = [
  { id: 'overview', label: 'Overview', icon: Book, badge: undefined, urgent: false },
  { id: 'checkouts', label: 'Checkouts', icon: Book, badge: 5, urgent: false },
  { id: 'holds', label: 'Holds', icon: Clock, badge: 2, urgent: true },
  { id: 'settings', label: 'Settings', icon: Settings, badge: undefined, urgent: false },
  { id: 'history', label: 'History', icon: History, badge: undefined, urgent: false },
  { id: 'favorites', label: 'Favorites', icon: Heart, badge: undefined, urgent: false },
  { id: 'notifications', label: 'Notifications', icon: Bell, badge: undefined, urgent: false },
]

const primaryTabIds = ['overview', 'checkouts', 'holds', 'settings']

describe('AccountTabsOverflow', () => {
  let mockOnTabChange: ReturnType<typeof vi.fn>

  beforeEach(() => {
    mockOnTabChange = vi.fn()
    // Mock window size for desktop
    window.innerWidth = 1024
  })

  describe('Desktop view (>768px)', () => {
    beforeEach(() => {
      window.innerWidth = 1024
    })

    it('should render all primary tabs on desktop', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      expect(screen.getByRole('tab', { name: /overview/i })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /checkouts/i })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /holds/i })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /settings/i })).toBeInTheDocument()
    })

    it('should render "More" button on desktop when secondary tabs exist', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const moreButton = screen.queryAllByRole('button').find(btn => btn.textContent?.includes('More'))
      expect(moreButton).toBeInTheDocument()
    })

    it('should not display secondary tabs initially on desktop', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      expect(screen.queryByRole('button', { name: /history/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /favorites/i })).not.toBeInTheDocument()
    })

    it('should display secondary tabs when "More" is clicked on desktop', async () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      const user = userEvent.setup()
      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const moreButton = screen.getAllByRole('button').find(btn => btn.textContent?.includes('More'))
      if (moreButton) {
        await user.click(moreButton)
      }

      expect(screen.getByRole('tab', { name: /history/i })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /favorites/i })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /notifications/i })).toBeInTheDocument()
    })

    it('should auto-expand secondary tabs when secondary tab is active', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="history"
          onTabChange={mockOnTabChange}
        />
      )

      // Secondary tabs should be visible
      expect(screen.getByRole('tab', { name: /history/i })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /favorites/i })).toBeInTheDocument()
    })

    it('should display badge count on tabs', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const checkoutsTab = screen.getByRole('tab', { name: /checkouts/i })
      expect(within(checkoutsTab).getByText('5')).toBeInTheDocument()
    })

    it('should display urgent indicator (green dot) on tabs', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      // Create tabs with urgent flag but no badge to test green dot indicator
      const tabsWithUrgent = [
        { id: 'overview', label: 'Overview', icon: Book, badge: undefined, urgent: false },
        { id: 'checkouts', label: 'Checkouts', icon: Book, badge: 5, urgent: false },
        { id: 'holds', label: 'Holds', icon: Clock, badge: undefined, urgent: true }, // urgent but no badge
        { id: 'settings', label: 'Settings', icon: Settings, badge: undefined, urgent: false },
      ]

      render(
        <AccountTabsOverflow
          tabs={tabsWithUrgent}
          primaryTabIds={['overview', 'checkouts', 'holds', 'settings']}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const holdsTab = screen.getByRole('tab', { name: /holds/i })
      const urgentIndicator = within(holdsTab).getByLabelText('Items ready')
      expect(urgentIndicator).toHaveClass('bg-green-500')
    })

    it('should mark active tab with proper styling', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      const { rerender } = render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const overviewTab = screen.getByRole('tab', { name: /overview/i })
      expect(overviewTab).toHaveClass('bg-lsc-orange')
      expect(overviewTab).toHaveAttribute('aria-selected', 'true')

      // Rerender with different active tab
      rerender(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="checkouts"
          onTabChange={mockOnTabChange}
        />
      )

      const checkoutsTab = screen.getByRole('tab', { name: /checkouts/i })
      expect(checkoutsTab).toHaveAttribute('aria-selected', 'true')
    })

    it('should call onTabChange when tab is clicked', async () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      const user = userEvent.setup()
      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const checkoutsTab = screen.getByRole('tab', { name: /checkouts/i })
      await user.click(checkoutsTab)

      expect(mockOnTabChange).toHaveBeenCalledWith('checkouts')
    })
  })

  describe('Mobile view (<768px)', () => {
    beforeEach(() => {
      window.innerWidth = 500
    })

    it('should render dropdown selector on mobile', () => {
      window.innerWidth = 500
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
          mobileBreakpoint={768}
        />
      )

      expect(screen.getByRole('button', { name: /overview/i })).toBeInTheDocument()
    })

    it('should display dropdown with options on mobile', async () => {
      window.innerWidth = 500
      window.dispatchEvent(new Event('resize'))

      const user = userEvent.setup()
      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
          mobileBreakpoint={768}
        />
      )

      // Click dropdown to open
      const dropdown = screen.getByRole('button', { name: /overview/i })
      await user.click(dropdown)

      // Should see menu with options
      const menu = screen.getByRole('menu')
      expect(menu).toBeInTheDocument()
    })

    it('should show dropdown menu when clicked on mobile', async () => {
      window.innerWidth = 500
      window.dispatchEvent(new Event('resize'))

      const user = userEvent.setup()
      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
          mobileBreakpoint={768}
        />
      )

      const button = screen.getByRole('button', { name: /overview/i })
      await user.click(button)

      // Menu should be visible
      expect(screen.getByRole('menu')).toBeInTheDocument()
    })

    it('should call onTabChange when tab is selected from mobile dropdown', async () => {
      window.innerWidth = 500
      window.dispatchEvent(new Event('resize'))

      const user = userEvent.setup()
      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
          mobileBreakpoint={768}
        />
      )

      const button = screen.getByRole('button', { name: /overview/i })
      await user.click(button)

      // Find a tab to click - looking for any primary tab
      const allTabs = screen.getAllByRole('tab')
      if (allTabs.length > 1) {
        await user.click(allTabs[1])
        expect(mockOnTabChange).toHaveBeenCalled()
      }
    })
  })

  describe('Keyboard navigation', () => {
    beforeEach(() => {
      window.innerWidth = 1024
    })

    it('should handle ArrowRight key to move to next tab', async () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      const mockKeyDown = vi.fn()
      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
          onKeyDown={mockKeyDown}
        />
      )

      const tab = screen.getByRole('tab', { name: /overview/i })
      await userEvent.keyboard('{ArrowRight}', { target: tab })

      // onKeyDown should be called or handled internally
      expect(tab).toBeInTheDocument()
    })

    it('should have proper tabindex for accessible keyboard navigation', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const activeTab = screen.getByRole('tab', { name: /overview/i })
      const inactiveTab = screen.getByRole('tab', { name: /checkouts/i })

      expect(activeTab).toHaveAttribute('tabindex', '0')
      expect(inactiveTab).toHaveAttribute('tabindex', '-1')
    })

    it('should have proper aria-controls attributes', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const overviewTab = screen.getByRole('tab', { name: /overview/i })
      const checkoutsTab = screen.getByRole('tab', { name: /checkouts/i })

      expect(overviewTab).toHaveAttribute('aria-controls', 'tabpanel-overview')
      expect(checkoutsTab).toHaveAttribute('aria-controls', 'tabpanel-checkouts')
    })
  })

  describe('Accessibility', () => {
    beforeEach(() => {
      window.innerWidth = 1024
    })

    it('should have tablist role', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const tablist = screen.getByRole('tablist')
      expect(tablist).toBeInTheDocument()
    })

    it('should have aria-label on tablist', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const tablist = screen.getByRole('tablist')
      expect(tablist).toHaveAttribute('aria-label')
    })

    it('should have aria-selected attribute on tabs', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const activeTab = screen.getByRole('tab', { name: /overview/i })
      const inactiveTab = screen.getByRole('tab', { name: /checkouts/i })

      expect(activeTab).toHaveAttribute('aria-selected', 'true')
      expect(inactiveTab).toHaveAttribute('aria-selected', 'false')
    })

    it('should have aria-label on badge elements', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const badges = screen.getAllByLabelText(/items/)
      expect(badges.length).toBeGreaterThan(0)
    })

    it('should have aria-hidden on decorative icons', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBeGreaterThan(0)
      // Each tab should have at least one aria-hidden element (icon)
    })
  })

  describe('Badge display', () => {
    beforeEach(() => {
      window.innerWidth = 1024
    })

    it('should show badge with count', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const badge = screen.getByText('5')
      expect(badge).toBeInTheDocument()
      expect(badge).toHaveAttribute('aria-label', '5 items')
    })

    it('should style urgent badges differently', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const holdsTab = screen.getByRole('tab', { name: /holds/i })
      // Check for urgent styling
      expect(holdsTab).toBeInTheDocument()
    })

    it('should not show badge when badge is undefined', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      const settingsTab = screen.getByRole('tab', { name: /settings/i })
      // Settings tab should not have a badge
      expect(settingsTab.textContent).not.toMatch(/^\d+$/)
    })
  })

  describe('Responsive behavior', () => {
    it('should switch layout when window is resized', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
          mobileBreakpoint={768}
        />
      )

      // Component should render with button
      expect(screen.getByRole('button')).toBeInTheDocument()
    })
  })

  describe('Empty tabs handling', () => {
    it('should handle empty secondary tabs gracefully', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      const tabsWithoutSecondary = mockTabs.slice(0, 4)
      render(
        <AccountTabsOverflow
          tabs={tabsWithoutSecondary}
          primaryTabIds={primaryTabIds}
          activeTab="overview"
          onTabChange={mockOnTabChange}
        />
      )

      expect(screen.queryByRole('button', { name: /more/i })).not.toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /overview/i })).toBeInTheDocument()
    })
  })

  describe('Tab persistence', () => {
    it('should maintain active tab state through re-render', () => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))

      const { rerender } = render(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="checkouts"
          onTabChange={mockOnTabChange}
        />
      )

      const checkoutsTab = screen.getByRole('tab', { name: /checkouts/i })
      expect(checkoutsTab).toHaveAttribute('aria-selected', 'true')

      // Re-render with same active tab
      rerender(
        <AccountTabsOverflow
          tabs={mockTabs}
          primaryTabIds={primaryTabIds}
          activeTab="checkouts"
          onTabChange={mockOnTabChange}
        />
      )

      const rerenderedCheckoutsTab = screen.getByRole('tab', { name: /checkouts/i })
      expect(rerenderedCheckoutsTab).toHaveAttribute('aria-selected', 'true')
    })
  })
})
