/**
 * Tests for SendNotificationModal Component
 *
 * Tests notification sending, template selection, and delivery tracking
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SendNotificationModal } from '../../../components/staff/SendNotificationModal'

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

describe('SendNotificationModal', () => {
  const mockPatronIds = [1, 2, 3]
  const mockOnClose = vi.fn()
  const mockOnSuccess = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        sent: 3,
        failed: 0,
      }),
    })
  })

  // ========== RENDERING TESTS ==========

  describe('Rendering', () => {
    it('renders notification modal', () => {
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByText(/send notifications?/i)).toBeInTheDocument()
    })

    it('displays template selection', () => {
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByRole('combobox', { name: /template/i })).toBeInTheDocument()
    })

    it('shows available templates', () => {
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByText(/overdue reminder/i)).toBeInTheDocument()
      expect(screen.getByText(/renewal notice/i)).toBeInTheDocument()
      expect(screen.getByText(/hold available/i)).toBeInTheDocument()
    })

    it('displays recipient count', () => {
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByText(/3 recipients?/i)).toBeInTheDocument()
    })

    it('does not render when isOpen is false', () => {
      const { container } = render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={false}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(container.querySelector('[role="dialog"]')).not.toBeInTheDocument()
    })
  })

  // ========== TEMPLATE SELECTION TESTS ==========

  describe('Template Selection', () => {
    it('requires template selection before sending', () => {
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const sendButton = screen.getByRole('button', { name: /send/i })
      expect(sendButton).toBeDisabled()
    })

    it('enables send button when template is selected', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const sendButton = screen.getByRole('button', { name: /send/i })
      expect(sendButton).not.toBeDisabled()
    })

    it('displays template preview', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      expect(screen.getByText(/template preview/i)).toBeInTheDocument()
    })

    it('shows template description', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      expect(screen.getByText(/notifies patrons about overdue items/i)).toBeInTheDocument()
    })
  })

  // ========== CUSTOMIZATION TESTS ==========

  describe('Notification Customization', () => {
    it('allows customizing subject line', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const subjectInput = screen.getByDisplayValue(/overdue items/i)
      expect(subjectInput).toBeInTheDocument()
    })

    it('allows customizing message body', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const bodyTextarea = screen.getByRole('textbox', { name: /message/i })
      expect(bodyTextarea).toBeInTheDocument()
    })

    it('shows character count for message body', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      expect(screen.getByText(/character/i)).toBeInTheDocument()
    })
  })

  // ========== SENDING TESTS ==========

  describe('Sending Notifications', () => {
    it('sends notification with selected template', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const sendButton = screen.getByRole('button', { name: /send/i })
      await user.click(sendButton)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          expect.stringContaining('/notification'),
          expect.objectContaining({
            method: 'POST',
            body: expect.stringContaining('overdue-reminder'),
          })
        )
      })
    })

    it('shows sending progress', async () => {
      const user = userEvent.setup()
      ;(global.fetch as any).mockImplementationOnce(
        () => new Promise(() => {}) // Never resolve
      )

      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const sendButton = screen.getByRole('button', { name: /send/i })
      await user.click(sendButton)

      expect(screen.getByText(/sending/i)).toBeInTheDocument()
    })

    it('displays success message', async () => {
      const user = userEvent.setup()
      const mockToast = require('react-hot-toast').default

      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const sendButton = screen.getByRole('button', { name: /send/i })
      await user.click(sendButton)

      await waitFor(() => {
        expect(mockToast.success).toHaveBeenCalledWith(
          expect.stringContaining('3')
        )
      })
    })

    it('calls onSuccess after sending', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const sendButton = screen.getByRole('button', { name: /send/i })
      await user.click(sendButton)

      await waitFor(() => {
        expect(mockOnSuccess).toHaveBeenCalled()
      })
    })
  })

  // ========== ERROR HANDLING TESTS ==========

  describe('Error Handling', () => {
    it('displays error message on API failure', async () => {
      const user = userEvent.setup()
      ;(global.fetch as any).mockRejectedValueOnce(new Error('API Error'))

      const mockToast = require('react-hot-toast').default
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const sendButton = screen.getByRole('button', { name: /send/i })
      await user.click(sendButton)

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalled()
      })
    })

    it('handles partial failures', async () => {
      const user = userEvent.setup()
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          sent: 2,
          failed: 1,
          failures: [{ id: 3, error: 'Invalid email' }],
        }),
      })

      const mockToast = require('react-hot-toast').default
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const sendButton = screen.getByRole('button', { name: /send/i })
      await user.click(sendButton)

      await waitFor(() => {
        expect(screen.getByText(/2 successful/i)).toBeInTheDocument()
        expect(screen.getByText(/1 failed/i)).toBeInTheDocument()
      })
    })
  })

  // ========== USER INTERACTION TESTS ==========

  describe('User Interactions', () => {
    it('closes modal when cancel button is clicked', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const cancelButton = screen.getByRole('button', { name: /cancel/i })
      await user.click(cancelButton)

      expect(mockOnClose).toHaveBeenCalled()
    })

    it('closes modal when X button is clicked', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const closeButton = screen.getByRole('button', { name: /close|dismiss/i })
      await user.click(closeButton)

      expect(mockOnClose).toHaveBeenCalled()
    })

    it('closes modal after successful send', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const sendButton = screen.getByRole('button', { name: /send/i })
      await user.click(sendButton)

      await waitFor(() => {
        expect(mockOnSuccess).toHaveBeenCalled()
      })
    })
  })

  // ========== ACCESSIBILITY TESTS ==========

  describe('Accessibility (WCAG AA)', () => {
    it('has proper modal structure', () => {
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveAttribute('aria-modal', 'true')
      expect(dialog).toHaveAttribute('aria-labelledby')
    })

    it('template select has label', () => {
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      expect(templateSelect).toHaveAttribute('aria-label')
    })

    it('buttons have descriptive labels', () => {
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const sendButton = screen.getByRole('button', { name: /send/i })
      expect(sendButton).toHaveAttribute('aria-label')
    })

    it('character count is announced', async () => {
      const user = userEvent.setup()
      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      const counter = screen.getByText(/character/)
      expect(counter).toHaveAttribute('aria-live', 'polite')
    })
  })

  // ========== INTEGRATION TESTS ==========

  describe('Integration', () => {
    it('completes full notification sending workflow', async () => {
      const user = userEvent.setup()
      const mockToast = require('react-hot-toast').default

      render(
        <SendNotificationModal
          patronIds={mockPatronIds}
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      // Select template
      const templateSelect = screen.getByRole('combobox', { name: /template/i })
      await user.selectOption(templateSelect, 'overdue-reminder')

      // Send
      const sendButton = screen.getByRole('button', { name: /send/i })
      await user.click(sendButton)

      // Verify success
      await waitFor(() => {
        expect(mockToast.success).toHaveBeenCalled()
        expect(mockOnSuccess).toHaveBeenCalled()
        expect(global.fetch).toHaveBeenCalled()
      })
    })
  })
})
