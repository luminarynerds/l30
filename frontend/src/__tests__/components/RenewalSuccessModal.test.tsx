import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RenewalSuccessModal } from '../../components/account/RenewalSuccessModal'
import { Checkout } from '../../api/domains/circulation/circulation-api'

describe('RenewalSuccessModal', () => {
  const mockCheckout: Checkout = {
    id: 1,
    user_id: 1,
    item_id: 1,
    status: 'active',
    checked_out_at: '2026-02-01T10:00:00Z',
    due_date: '2026-03-15T23:59:59Z',
    returned_at: null,
    item_title: 'The Great Gatsby',
    item_author: 'F. Scott Fitzgerald',
  }

  const mockRenewalData = {
    checkout: mockCheckout,
    newDueDate: '2026-03-15',
    renewalsRemaining: 2,
    itemTitle: 'The Great Gatsby',
  }

  const mockOnClose = vi.fn()
  const mockOnRenewAnother = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render success modal when open', () => {
    render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    expect(screen.getByText('Renewed Successfully')).toBeInTheDocument()
  })

  it('should not render when closed', () => {
    const { container } = render(
      <RenewalSuccessModal
        isOpen={false}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    // Check that no modal is rendered
    expect(container.querySelector('[role="dialog"]')).not.toBeInTheDocument()
  })

  it('should display item title', () => {
    render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    expect(screen.getByText('The Great Gatsby')).toBeInTheDocument()
  })

  it('should display new due date in readable format', () => {
    render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    // Should display formatted date
    expect(screen.getByText(/renewed until|due date/i)).toBeInTheDocument()
  })

  it('should display renewals remaining', () => {
    render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    expect(screen.getByText(/2 renewal/i)).toBeInTheDocument()
  })

  it('should call onClose when close button is clicked', async () => {
    const user = userEvent.setup()
    render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    const closeButton = screen.getByLabelText('Close modal')
    await user.click(closeButton)

    expect(mockOnClose).toHaveBeenCalled()
  })

  it('should call onRenewAnother when renew another button is clicked', async () => {
    const user = userEvent.setup()
    render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    const renewAnotherButton = screen.getByText(/renew another item/i)
    await user.click(renewAnotherButton)

    expect(mockOnRenewAnother).toHaveBeenCalled()
  })

  it('should display success checkmark icon', () => {
    const { container } = render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    // Check for success visual (SVG or icon element)
    const icon = container.querySelector('svg[data-testid="success-icon"]')
    expect(icon).toBeInTheDocument()
  })

  it('should be mobile responsive', () => {
    const { container } = render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    const modal = container.querySelector('[role="dialog"]')
    // Modal should have responsive classes
    expect(modal).toHaveClass('max-w-md')
  })

  it('should handle renewal with zero renewals remaining', () => {
    const zeroRenewalData = {
      ...mockRenewalData,
      renewalsRemaining: 0,
    }

    render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={zeroRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    expect(screen.getByText(/0 renewal/i)).toBeInTheDocument()
  })

  it('should be keyboard accessible', async () => {
    const user = userEvent.setup()
    render(
      <RenewalSuccessModal
        isOpen={true}
        onClose={mockOnClose}
        renewalData={mockRenewalData}
        onRenewAnother={mockOnRenewAnother}
      />
    )

    // Pressing Escape should close modal
    await user.keyboard('{Escape}')

    expect(mockOnClose).toHaveBeenCalled()
  })
})
