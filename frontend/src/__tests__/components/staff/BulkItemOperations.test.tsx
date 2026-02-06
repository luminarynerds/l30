/**
 * Tests for BulkItemOperations Component
 *
 * Tests bulk item operations, inventory management, and batch processing
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BulkItemOperations } from '../../../components/staff/BulkItemOperations'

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

describe('BulkItemOperations', () => {
  const mockItems = [
    {
      id: 1,
      title: 'The Great Gatsby',
      author: 'F. Scott Fitzgerald',
      isbn: '978-0743273565',
      status: 'available',
      condition: 'good',
    },
    {
      id: 2,
      title: 'To Kill a Mockingbird',
      author: 'Harper Lee',
      isbn: '978-0061120084',
      status: 'checked_out',
      condition: 'fair',
    },
    {
      id: 3,
      title: '1984',
      author: 'George Orwell',
      isbn: '978-0451524935',
      status: 'in_repair',
      condition: 'poor',
    },
  ]

  const mockOnClose = vi.fn()
  const mockOnSuccess = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        processed: 3,
        failed: 0,
      }),
    })
  })

  // ========== RENDERING TESTS ==========

  describe('Rendering', () => {
    it('renders bulk item operations panel', () => {
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByText(/bulk item operations/i)).toBeInTheDocument()
    })

    it('displays item list', () => {
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      mockItems.forEach((item) => {
        expect(screen.getByText(item.title)).toBeInTheDocument()
      })
    })

    it('shows operation options', () => {
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByRole('button', { name: /update condition/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /change status/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /add to list/i })).toBeInTheDocument()
    })
  })

  // ========== SELECTION TESTS ==========

  describe('Selection', () => {
    it('has select all checkbox', () => {
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByRole('checkbox', { name: /select all/i })).toBeInTheDocument()
    })

    it('selects all items', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const checkboxes = screen.getAllByRole('checkbox')
      checkboxes.forEach((checkbox) => {
        expect((checkbox as HTMLInputElement).checked).toBe(true)
      })
    })

    it('selects individual item', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const checkbox = screen.getByRole('checkbox', { name: /the great gatsby/i })
      await user.click(checkbox)

      expect((checkbox as HTMLInputElement).checked).toBe(true)
    })

    it('shows selection count', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      expect(screen.getByText(/3 items selected/i)).toBeInTheDocument()
    })
  })

  // ========== UPDATE CONDITION OPERATION ==========

  describe('Update Condition Operation', () => {
    it('shows condition selection dialog', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const updateConditionBtn = screen.getByRole('button', { name: /update condition/i })
      await user.click(updateConditionBtn)

      expect(screen.getByText(/new condition/i)).toBeInTheDocument()
    })

    it('updates item condition', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const updateConditionBtn = screen.getByRole('button', { name: /update condition/i })
      await user.click(updateConditionBtn)

      const conditionSelect = screen.getByRole('combobox', { name: /new condition/i })
      await user.selectOption(conditionSelect, 'excellent')

      const confirmBtn = screen.getByRole('button', { name: /confirm/i })
      await user.click(confirmBtn)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalled()
      })
    })
  })

  // ========== CHANGE STATUS OPERATION ==========

  describe('Change Status Operation', () => {
    it('shows status selection dialog', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const changeStatusBtn = screen.getByRole('button', { name: /change status/i })
      await user.click(changeStatusBtn)

      expect(screen.getByText(/new status/i)).toBeInTheDocument()
    })

    it('changes item status', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const changeStatusBtn = screen.getByRole('button', { name: /change status/i })
      await user.click(changeStatusBtn)

      const statusSelect = screen.getByRole('combobox', { name: /new status/i })
      await user.selectOption(statusSelect, 'available')

      const confirmBtn = screen.getByRole('button', { name: /confirm/i })
      await user.click(confirmBtn)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalled()
      })
    })
  })

  // ========== ADD TO LIST OPERATION ==========

  describe('Add to List Operation', () => {
    it('shows collection list selection', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const addToListBtn = screen.getByRole('button', { name: /add to list/i })
      await user.click(addToListBtn)

      expect(screen.getByText(/select collection/i)).toBeInTheDocument()
    })

    it('adds items to collection', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const addToListBtn = screen.getByRole('button', { name: /add to list/i })
      await user.click(addToListBtn)

      const collectionSelect = screen.getByRole('combobox', { name: /select collection/i })
      await user.selectOption(collectionSelect, 'classics')

      const confirmBtn = screen.getByRole('button', { name: /confirm/i })
      await user.click(confirmBtn)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalled()
      })
    })
  })

  // ========== ERROR HANDLING ==========

  describe('Error Handling', () => {
    it('displays error message on API failure', async () => {
      const user = userEvent.setup()
      ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('API Error'))

      const { default: mockToast } = await import('react-hot-toast')
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const updateConditionBtn = screen.getByRole('button', { name: /update condition/i })
      await user.click(updateConditionBtn)

      const conditionSelect = screen.getByRole('combobox', { name: /new condition/i })
      await user.selectOption(conditionSelect, 'excellent')

      const confirmBtn = screen.getByRole('button', { name: /confirm/i })
      await user.click(confirmBtn)

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalled()
      })
    })

    it('handles partial failures', async () => {
      const user = userEvent.setup()
      ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          processed: 2,
          failed: 1,
          failures: [{ id: 3, error: 'Item locked' }],
        }),
      })

      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const updateConditionBtn = screen.getByRole('button', { name: /update condition/i })
      await user.click(updateConditionBtn)

      const conditionSelect = screen.getByRole('combobox', { name: /new condition/i })
      await user.selectOption(conditionSelect, 'excellent')

      const confirmBtn = screen.getByRole('button', { name: /confirm/i })
      await user.click(confirmBtn)

      await waitFor(() => {
        expect(screen.getByText(/2 successful/i)).toBeInTheDocument()
        expect(screen.getByText(/1 failed/i)).toBeInTheDocument()
      })
    })
  })

  // ========== ACCESSIBILITY TESTS ==========

  describe('Accessibility (WCAG AA)', () => {
    it('has proper heading hierarchy', () => {
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
    })

    it('checkboxes have labels', () => {
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      expect(selectAll).toHaveAttribute('aria-label')
    })

    it('selection count is announced', async () => {
      const user = userEvent.setup()
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      const announcement = screen.getByText(/3 items selected/)
      expect(announcement).toHaveAttribute('role', 'status')
    })

    it('buttons have descriptive labels', () => {
      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const buttons = screen.getAllByRole('button')
      buttons.forEach((button) => {
        expect(button).toHaveAttribute('aria-label')
      })
    })
  })

  // ========== INTEGRATION TESTS ==========

  describe('Integration', () => {
    it('completes full bulk operation workflow', async () => {
      const user = userEvent.setup()
      const { default: mockToast } = await import('react-hot-toast')

      render(
        <BulkItemOperations
          items={mockItems}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      // Select all items
      const selectAll = screen.getByRole('checkbox', { name: /select all/i })
      await user.click(selectAll)

      // Update condition
      const updateConditionBtn = screen.getByRole('button', { name: /update condition/i })
      await user.click(updateConditionBtn)

      // Select condition
      const conditionSelect = screen.getByRole('combobox', { name: /new condition/i })
      await user.selectOption(conditionSelect, 'excellent')

      // Confirm
      const confirmBtn = screen.getByRole('button', { name: /confirm/i })
      await user.click(confirmBtn)

      // Verify success
      await waitFor(() => {
        expect(mockToast.success).toHaveBeenCalled()
        expect(mockOnSuccess).toHaveBeenCalled()
      })
    })
  })
})
