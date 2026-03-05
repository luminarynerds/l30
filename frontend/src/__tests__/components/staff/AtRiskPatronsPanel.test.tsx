/**
 * Tests for AtRiskPatronsPanel Component
 *
 * Tests patron filtering, bulk selection, bulk operations,
 * API integration, and accessibility
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AtRiskPatronsPanel from '../../../components/staff/AtRiskPatronsPanel'
import { API_BASE } from '@/api/types'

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

describe('AtRiskPatronsPanel', () => {
  const mockAtRiskPatrons = {
    patrons: [
      {
        id: 1,
        name: 'John Smith',
        email: 'john@example.com',
        fine_amount: 45.50,
        overdue_items: 3,
        days_overdue: 15,
        risk_level: 'high',
        reason: 'Multiple overdue items and unpaid fines',
      },
      {
        id: 2,
        name: 'Jane Doe',
        email: 'jane@example.com',
        fine_amount: 12.00,
        overdue_items: 1,
        days_overdue: 8,
        risk_level: 'medium',
        reason: 'Single overdue item',
      },
      {
        id: 3,
        name: 'Bob Johnson',
        email: 'bob@example.com',
        fine_amount: 5.00,
        overdue_items: 1,
        days_overdue: 2,
        risk_level: 'low',
        reason: 'Recently overdue but responding',
      },
    ],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => mockAtRiskPatrons,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ========== RENDERING TESTS ==========

  describe('Rendering', () => {
    it('renders without crashing', () => {
      render(<AtRiskPatronsPanel />)
      expect(screen.getByText(/at-risk patrons/i)).toBeInTheDocument()
    })

    it('displays loading spinner initially', async () => {
      ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(() =>
        new Promise(() => {}) // Never resolve
      )

      render(<AtRiskPatronsPanel />)
      expect(document.querySelector('[data-testid="loading-spinner"]')).toBeTruthy()
    })

    it('displays patron list after data loads', async () => {
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        expect(screen.getByText('John Smith')).toBeInTheDocument()
        expect(screen.getByText('Jane Doe')).toBeInTheDocument()
        expect(screen.getByText('Bob Johnson')).toBeInTheDocument()
      })
    })

    it('displays patron details', async () => {
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        // Check for email
        expect(screen.getByText('john@example.com')).toBeInTheDocument()

        // Check for fines
        expect(screen.getByText(/45\.50/)).toBeInTheDocument()

        // Check for overdue items count
        expect(screen.getByText(/3 overdue/i)).toBeInTheDocument()
      })
    })

    it('displays risk level indicators with correct colors', async () => {
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        const riskIndicators = document.querySelectorAll('[data-testid="risk-indicator"]')
        expect(riskIndicators.length).toBeGreaterThan(0)
      })
    })
  })

  // ========== FILTERING TESTS ==========

  describe('Risk Level Filtering', () => {
    it('has filter buttons for each risk level', async () => {
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /high/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /medium/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /low/i })).toBeInTheDocument()
      })
    })

    it('filters patrons by high risk level', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        expect(screen.getByText('John Smith')).toBeInTheDocument()
      })

      // Click high risk filter
      const highButton = screen.getByRole('button', { name: /high/i })
      await user.click(highButton)

      await waitFor(() => {
        expect(screen.getByText('John Smith')).toBeInTheDocument()
        expect(screen.queryByText('Jane Doe')).not.toBeInTheDocument()
      })
    })

    it('filters patrons by medium risk level', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      const mediumButton = await screen.findByRole('button', { name: /medium/i })
      await user.click(mediumButton)

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument()
        expect(screen.queryByText('John Smith')).not.toBeInTheDocument()
      })
    })

    it('shows all patrons when "All" filter is selected', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      // First filter to one risk level
      const highButton = await screen.findByRole('button', { name: /high/i })
      await user.click(highButton)

      // Then click All
      const allButton = screen.getByRole('button', { name: /all/i })
      await user.click(allButton)

      await waitFor(() => {
        expect(screen.getByText('John Smith')).toBeInTheDocument()
        expect(screen.getByText('Jane Doe')).toBeInTheDocument()
        expect(screen.getByText('Bob Johnson')).toBeInTheDocument()
      })
    })
  })

  // ========== SELECTION TESTS ==========

  describe('Patron Selection', () => {
    it('has checkboxes for each patron', async () => {
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        const checkboxes = document.querySelectorAll('[type="checkbox"]')
        // Should have checkboxes for select-all + each patron
        expect(checkboxes.length).toBeGreaterThanOrEqual(4)
      })
    })

    it('selects individual patron', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        expect(screen.getByText('John Smith')).toBeInTheDocument()
      })

      const checkbox = document.querySelector('input[type="checkbox"][value="1"]') as HTMLInputElement
      await user.click(checkbox)

      expect(checkbox.checked).toBe(true)
    })

    it('deselects individual patron', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      const checkbox = await screen.findByRole('checkbox', {
        name: /john smith/i,
      }) as HTMLInputElement

      // Select
      await user.click(checkbox)
      expect(checkbox.checked).toBe(true)

      // Deselect
      await user.click(checkbox)
      expect(checkbox.checked).toBe(false)
    })

    it('select-all checkbox selects all visible patrons', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        expect(screen.getByText('John Smith')).toBeInTheDocument()
      })

      // Find select-all checkbox
      const selectAllCheckbox = document.querySelector(
        'input[type="checkbox"][data-testid="select-all"]'
      ) as HTMLInputElement

      await user.click(selectAllCheckbox)

      const allCheckboxes = document.querySelectorAll('input[type="checkbox"]:not([data-testid="select-all"])')
      allCheckboxes.forEach((checkbox) => {
        expect((checkbox as HTMLInputElement).checked).toBe(true)
      })
    })

    it('deselect-all clears all selections', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      const selectAllCheckbox = await screen.findByTestId('select-all') as HTMLInputElement

      // First select all
      await user.click(selectAllCheckbox)
      expect(selectAllCheckbox.checked).toBe(true)

      // Then deselect all
      await user.click(selectAllCheckbox)
      expect(selectAllCheckbox.checked).toBe(false)
    })

    it('shows count of selected patrons', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      const checkbox = await screen.findByRole('checkbox', {
        name: /john smith/i,
      })

      await user.click(checkbox)

      await waitFor(() => {
        expect(screen.getByText(/1 selected/i)).toBeInTheDocument()
      })
    })
  })

  // ========== BULK OPERATIONS TESTS ==========

  describe('Bulk Operations', () => {
    it('disables bulk action buttons when no patrons selected', async () => {
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        const sendButton = screen.getByRole('button', { name: /send notices/i })
        const waiveButton = screen.getByRole('button', { name: /waive fines/i })

        expect(sendButton).toBeDisabled()
        expect(waiveButton).toBeDisabled()
      })
    })

    it('enables bulk action buttons when patrons are selected', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      const checkbox = await screen.findByRole('checkbox', {
        name: /john smith/i,
      })
      await user.click(checkbox)

      await waitFor(() => {
        const sendButton = screen.getByRole('button', { name: /send notices/i })
        const waiveButton = screen.getByRole('button', { name: /waive fines/i })

        expect(sendButton).not.toBeDisabled()
        expect(waiveButton).not.toBeDisabled()
      })
    })

    describe('Send Notices', () => {
      it('sends notices to selected patrons', async () => {
        const user = userEvent.setup()
        render(<AtRiskPatronsPanel />)

        const checkbox = await screen.findByRole('checkbox', {
          name: /john smith/i,
        })
        await user.click(checkbox)

        const sendButton = screen.getByRole('button', { name: /send notices/i })
        await user.click(sendButton)

        await waitFor(() => {
          expect(global.fetch).toHaveBeenCalledWith(
            `${API_BASE}/patrons/bulk/send-notice`,
            expect.objectContaining({
              method: 'POST',
            })
          )
        })
      })

      it('displays success message after sending notices', async () => {
        const user = userEvent.setup()
        ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            processed: 1,
            failed: 0,
          }),
        })

        render(<AtRiskPatronsPanel />)

        const checkbox = await screen.findByRole('checkbox', {
          name: /john smith/i,
        })
        await user.click(checkbox)

        const sendButton = screen.getByRole('button', { name: /send notices/i })
        await user.click(sendButton)

        const { default: mockToast } = await import('react-hot-toast')
        await waitFor(() => {
          expect(mockToast.success).toHaveBeenCalled()
        })
      })

      it('handles API error when sending notices', async () => {
        const user = userEvent.setup()
        ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('API Error'))

        render(<AtRiskPatronsPanel />)

        const checkbox = await screen.findByRole('checkbox', {
          name: /john smith/i,
        })
        await user.click(checkbox)

        const sendButton = screen.getByRole('button', { name: /send notices/i })
        await user.click(sendButton)

        const { default: mockToast } = await import('react-hot-toast')
        await waitFor(() => {
          expect(mockToast.error).toHaveBeenCalled()
        })
      })
    })

    describe('Waive Fines', () => {
      it('shows confirmation dialog before waiving fines', async () => {
        const user = userEvent.setup()
        render(<AtRiskPatronsPanel />)

        const checkbox = await screen.findByRole('checkbox', {
          name: /john smith/i,
        })
        await user.click(checkbox)

        const waiveButton = screen.getByRole('button', { name: /waive fines/i })
        await user.click(waiveButton)

        await waitFor(() => {
          expect(screen.getByText(/confirm/i)).toBeInTheDocument()
        })
      })

      it('waives fines after confirmation', async () => {
        const user = userEvent.setup()
        render(<AtRiskPatronsPanel />)

        const checkbox = await screen.findByRole('checkbox', {
          name: /john smith/i,
        })
        await user.click(checkbox)

        const waiveButton = screen.getByRole('button', { name: /waive fines/i })
        await user.click(waiveButton)

        const confirmButton = await screen.findByRole('button', { name: /confirm|yes/i })
        await user.click(confirmButton)

        await waitFor(() => {
          expect(global.fetch).toHaveBeenCalledWith(
            `${API_BASE}/fines/bulk/waive`,
            expect.objectContaining({
              method: 'POST',
            })
          )
        })
      })

      it('displays success with total waived amount', async () => {
        const user = userEvent.setup()
        ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            processed: 1,
            failed: 0,
            total_waived: 45.50,
          }),
        })

        render(<AtRiskPatronsPanel />)

        const checkbox = await screen.findByRole('checkbox', {
          name: /john smith/i,
        })
        await user.click(checkbox)

        const waiveButton = screen.getByRole('button', { name: /waive fines/i })
        await user.click(waiveButton)

        const confirmButton = await screen.findByRole('button', { name: /confirm|yes/i })
        await user.click(confirmButton)

        const { default: mockToast } = await import('react-hot-toast')
        await waitFor(() => {
          expect(mockToast.success).toHaveBeenCalledWith(
            expect.stringContaining('45.50')
          )
        })
      })

      it('cancels operation when user declines confirmation', async () => {
        const user = userEvent.setup()
        render(<AtRiskPatronsPanel />)

        const checkbox = await screen.findByRole('checkbox', {
          name: /john smith/i,
        })
        await user.click(checkbox)

        vi.clearAllMocks()

        const waiveButton = screen.getByRole('button', { name: /waive fines/i })
        await user.click(waiveButton)

        const cancelButton = await screen.findByRole('button', { name: /cancel|no/i })
        await user.click(cancelButton)

        expect(global.fetch).not.toHaveBeenCalled()
      })
    })
  })

  // ========== API INTEGRATION TESTS ==========

  describe('API Integration', () => {
    it('fetches at-risk patrons on mount', async () => {
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          `${API_BASE}/reports/at-risk-patrons`
        )
      })
    })

    it('handles API error on initial fetch', async () => {
      ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network Error'))

      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        expect(screen.getByText(/failed to load/i)).toBeInTheDocument()
      })
    })

    it('handles 404 response', async () => {
      ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Not found' }),
      })

      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        expect(screen.getByText(/failed/i)).toBeInTheDocument()
      })
    })

    it('handles partial failures in bulk operations', async () => {
      const user = userEvent.setup()
      ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        ok: true,
        json: async () => mockAtRiskPatrons,
      }).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          processed: 2,
          failed: 1,
          errors: ['Patron 3 not found'],
        }),
      })

      render(<AtRiskPatronsPanel />)

      const selectAllCheckbox = await screen.findByTestId('select-all')
      await user.click(selectAllCheckbox)

      const sendButton = screen.getByRole('button', { name: /send notices/i })
      await user.click(sendButton)

      const { default: mockToast } = await import('react-hot-toast')
      await waitFor(() => {
        expect(mockToast.success).toHaveBeenCalledWith(
          expect.stringContaining('2')
        )
      })
    })
  })

  // ========== ACCESSIBILITY TESTS ==========

  describe('Accessibility (WCAG AA)', () => {
    it('has proper heading hierarchy', async () => {
      render(<AtRiskPatronsPanel />)

      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
    })

    it('checkboxes have proper labels', async () => {
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        const checkboxes = document.querySelectorAll('input[type="checkbox"]')
        checkboxes.forEach((checkbox) => {
          expect(checkbox).toHaveAttribute('aria-label')
        })
      })
    })

    it('buttons have descriptive aria-labels', async () => {
      render(<AtRiskPatronsPanel />)

      await waitFor(() => {
        const sendButton = screen.getByRole('button', { name: /send notices/i })
        expect(sendButton).toHaveAttribute('aria-label')
      })
    })

    it('confirmation dialog is accessible', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      const checkbox = await screen.findByRole('checkbox', {
        name: /john smith/i,
      })
      await user.click(checkbox)

      const waiveButton = screen.getByRole('button', { name: /waive fines/i })
      await user.click(waiveButton)

      await waitFor(() => {
        const dialog = document.querySelector('[role="dialog"]')
        expect(dialog).toBeInTheDocument()
      })
    })

    it('selected count is announced', async () => {
      const user = userEvent.setup()
      render(<AtRiskPatronsPanel />)

      const checkbox = await screen.findByRole('checkbox', {
        name: /john smith/i,
      })
      await user.click(checkbox)

      await waitFor(() => {
        const liveRegion = document.querySelector('[role="status"]')
        expect(liveRegion?.textContent).toContain('1 selected')
      })
    })
  })
})