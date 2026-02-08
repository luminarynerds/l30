/**
 * Tests for ReviewResponseModal Component
 *
 * Tests review response submission, validation, and accessibility
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReviewResponseModal } from '../../../components/content/ReviewResponseModal'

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

describe('ReviewResponseModal', () => {
  const mockReview = {
    id: 1,
    bookTitle: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    patronName: 'John Smith',
    rating: 4.5,
    content: 'Excellent book, loved the characters!',
    createdAt: '2026-02-01T10:00:00Z',
    status: 'pending_response',
  }

  const mockOnClose = vi.fn()
  const mockOnSubmit = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, response_id: 1 }),
    })
  })

  // ========== RENDERING TESTS ==========

  describe('Rendering', () => {
    it('renders modal with review details', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      expect(screen.getByText('Respond to Review')).toBeInTheDocument()
      expect(screen.getByText('The Great Gatsby')).toBeInTheDocument()
      expect(screen.getByText('John Smith')).toBeInTheDocument()
    })

    it('displays patron review content', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      expect(screen.getByText('Excellent book, loved the characters!')).toBeInTheDocument()
    })

    it('displays review rating', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      expect(screen.getByText(/4\.5|★★★★/)).toBeInTheDocument()
    })

    it('shows response textarea', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      expect(textarea).toBeInTheDocument()
    })

    it('displays character counter', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      expect(screen.getByText(/0 \/ 500|characters/i)).toBeInTheDocument()
    })

    it('does not render when isOpen is false', () => {
      const { container } = render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={false}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      expect(container.querySelector('[role="dialog"]')).not.toBeInTheDocument()
    })
  })

  // ========== FORM VALIDATION TESTS ==========

  describe('Form Validation', () => {
    it('disables submit button when response is empty', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      expect(submitButton).toBeDisabled()
    })

    it('enables submit button when response has text', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      await user.type(textarea, 'Thank you for the wonderful review!')

      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      expect(submitButton).not.toBeDisabled()
    })

    it('enforces minimum character length', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      await user.type(textarea, 'Hi')

      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      expect(submitButton).toBeDisabled()
    })

    it('enforces maximum character limit (500)', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      const longText = 'a'.repeat(501)

      await user.click(textarea)
      await user.paste(longText)

      // Should be truncated to 500
      expect((textarea as HTMLTextAreaElement).value.length).toBeLessThanOrEqual(500)
    })

    it('shows character count warning near limit', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      const textNearLimit = 'a'.repeat(480)

      await user.type(textarea, textNearLimit)

      expect(screen.getByText(/480 \/ 500|character/i)).toBeInTheDocument()
    })

    it('displays required field error when submitting empty response', async () => {
      userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      // Try to click disabled submit (shouldn't work)
      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      expect(submitButton).toBeDisabled()
      expect(screen.getByText(/required|cannot be empty/i)).toBeInTheDocument()
    })
  })

  // ========== SUBMISSION TESTS ==========

  describe('Form Submission', () => {
    it('submits response with text', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      await user.type(textarea, 'Thank you for the wonderful review!')

      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      await user.click(submitButton)

      expect(mockOnSubmit).toHaveBeenCalledWith({
        reviewId: mockReview.id,
        response: 'Thank you for the wonderful review!',
      })
    })

    it('shows loading state during submission', async () => {
      const user = userEvent.setup()
      ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(
        () => new Promise(() => {}) // Never resolve
      )

      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      await user.type(textarea, 'Thank you for the wonderful review!')

      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      await user.click(submitButton)

      expect(screen.getByRole('button', { name: /submit|send|submitting/i })).toBeDisabled()
    })

    it('handles API error on submission', async () => {
      const user = userEvent.setup()
      ;(global.fetch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('API Error'))

      const { default: mockToast } = await import('react-hot-toast')
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      await user.type(textarea, 'Thank you for the wonderful review!')

      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalled()
      })
    })

    it('displays success message after submission', async () => {
      const user = userEvent.setup()
      const { default: mockToast } = await import('react-hot-toast')

      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      await user.type(textarea, 'Thank you for the wonderful review!')

      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockToast.success).toHaveBeenCalled()
      })
    })

    it('clears form after successful submission', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i) as HTMLTextAreaElement
      await user.type(textarea, 'Thank you for the wonderful review!')

      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      await user.click(submitButton)

      await waitFor(() => {
        expect(textarea.value).toBe('')
      })
    })
  })

  // ========== USER INTERACTIONS TESTS ==========

  describe('User Interactions', () => {
    it('closes modal when cancel button is clicked', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const cancelButton = screen.getByRole('button', { name: /cancel|close/i })
      await user.click(cancelButton)

      expect(mockOnClose).toHaveBeenCalled()
    })

    it('closes modal when X button is clicked', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const closeButton = screen.getByRole('button', { name: /close|dismiss/i })
      await user.click(closeButton)

      expect(mockOnClose).toHaveBeenCalled()
    })

    it('closes modal when pressing Escape key', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      await user.keyboard('{Escape}')

      expect(mockOnClose).toHaveBeenCalled()
    })

    it('focuses textarea on modal open', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      expect(textarea).toHaveFocus()
    })
  })

  // ========== ACCESSIBILITY TESTS ==========

  describe('Accessibility (WCAG AA)', () => {
    it('has proper modal role and attributes', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveAttribute('aria-modal', 'true')
      expect(dialog).toHaveAttribute('aria-labelledby')
    })

    it('has accessible form labels', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      expect(textarea).toHaveAttribute('aria-label')
    })

    it('announces character count for screen readers', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const counter = screen.getByText(/0 \/ 500/)
      expect(counter).toHaveAttribute('aria-live', 'polite')
    })

    it('indicates required field', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const textarea = screen.getByPlaceholderText(/write your response/i)
      expect(textarea).toHaveAttribute('required')
      expect(screen.getByText(/\*/)).toBeInTheDocument()
    })

    it('buttons have descriptive labels', () => {
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const submitBtn = screen.getByRole('button', { name: /submit|send/i })
      expect(submitBtn).toHaveAttribute('aria-label')

      const cancelBtn = screen.getByRole('button', { name: /cancel/i })
      expect(cancelBtn).toHaveAttribute('aria-label')
    })

    it('has focus trap within modal', async () => {
      const user = userEvent.setup()
      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      // Tab through all focusable elements
      screen.getByPlaceholderText(/write your response/i)
      await user.tab()

      // Should stay within modal
      const focusedElement = document.activeElement
      const modal = screen.getByRole('dialog')
      expect(modal).toContainElement(focusedElement as HTMLElement)
    })
  })

  // ========== DARK MODE TESTS ==========

  describe('Dark Mode Support', () => {
    it('applies dark mode styles', () => {
      const html = document.documentElement
      html.classList.add('dark')

      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      const modal = screen.getByRole('dialog')
      expect(modal).toHaveClass('dark:bg-earth-800')

      html.classList.remove('dark')
    })
  })

  // ========== INTEGRATION TESTS ==========

  describe('Integration', () => {
    it('completes full review response workflow', async () => {
      const user = userEvent.setup()
      const { default: mockToast } = await import('react-hot-toast')

      render(
        <ReviewResponseModal
          review={mockReview}
          isOpen={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      )

      // Fill in response
      const textarea = screen.getByPlaceholderText(/write your response/i)
      await user.type(textarea, 'Thank you for the wonderful review! We appreciate your feedback.')

      // Submit
      const submitButton = screen.getByRole('button', { name: /submit|send/i })
      await user.click(submitButton)

      // Verify success
      await waitFor(() => {
        expect(mockToast.success).toHaveBeenCalled()
        expect(mockOnSubmit).toHaveBeenCalled()
      })
    })
  })
})
