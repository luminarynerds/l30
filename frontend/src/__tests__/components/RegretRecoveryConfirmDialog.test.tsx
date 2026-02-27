import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '../utils/test-utils'
import { RegretRecoveryConfirmDialog } from '../../components/dialogs/RegretRecoveryConfirmDialog'
import type { RegretRecoveryTimeline } from '../../hooks/useRegretRecovery'

// Mock focus-trap-react for test environment
vi.mock('focus-trap-react', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

beforeEach(() => {
  vi.clearAllMocks()
  document.body.style.overflow = ''
})

const mockTimelineHigh: RegretRecoveryTimeline = {
  action_key: 'delete_catalog_item',
  action_label: 'Delete catalog item',
  severity: 'high',
  requires_confirmation: true,
  requires_typed_confirmation: false,
  soft_delete: false,
  windows: [
    {
      timeframe: '5 minutes',
      seconds: 300,
      difficulty: 'self_service',
      method: 'Use the Undo system to restore from version history.',
      available: true,
    },
    {
      timeframe: '1 hour',
      seconds: 3600,
      difficulty: 'admin_help',
      method: 'An admin can restore from version history if snapshots exist.',
      available: true,
    },
    {
      timeframe: 'Beyond 1 week',
      seconds: 0,
      difficulty: 'impossible',
      method: 'Record must be re-created manually from MARC records or other sources.',
      available: false,
    },
  ],
  what_is_lost: 'The catalog record and its metadata are removed.',
  what_is_kept: 'Checkout history referencing this item is preserved.',
  reassurance: 'Consider withdrawing the item instead.',
}

const mockTimelineCritical: RegretRecoveryTimeline = {
  action_key: 'delete_account_gdpr',
  action_label: 'Permanently delete account (GDPR)',
  severity: 'critical',
  requires_confirmation: true,
  requires_typed_confirmation: true,
  soft_delete: false,
  windows: [
    {
      timeframe: '72 hours (scheduled)',
      seconds: 259200,
      difficulty: 'self_service',
      method: 'Cancel before the grace period ends.',
      available: true,
    },
    {
      timeframe: 'After execution',
      seconds: 0,
      difficulty: 'impossible',
      method: 'Personal data is permanently gone.',
      available: false,
    },
  ],
  what_is_lost: 'All personal data is permanently erased.',
  what_is_kept: 'Anonymized records retained for legal compliance.',
  reassurance: 'A 72-hour cooling-off period applies.',
}

const mockTimelineLow: RegretRecoveryTimeline = {
  action_key: 'remove_favorite',
  action_label: 'Remove from favorites',
  severity: 'low',
  requires_confirmation: false,
  requires_typed_confirmation: false,
  soft_delete: false,
  windows: [
    {
      timeframe: 'Any time',
      seconds: 0,
      difficulty: 'self_service',
      method: 'Simply favorite the item again.',
      available: true,
    },
  ],
  what_is_lost: 'The item is removed from your favorites list.',
  what_is_kept: '',
  reassurance: 'You can re-add any item at any time.',
}

describe('RegretRecoveryConfirmDialog', () => {
  const defaultProps = {
    isOpen: true,
    timeline: mockTimelineHigh,
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  }

  describe('Rendering', () => {
    it('renders nothing when closed', () => {
      const { container } = render(
        <RegretRecoveryConfirmDialog {...defaultProps} isOpen={false} />
      )
      expect(container.firstChild).toBeNull()
    })

    it('renders dialog when open', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it('displays the action label as title', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(screen.getByText('Delete catalog item')).toBeInTheDocument()
    })

    it('allows overriding the title', () => {
      render(
        <RegretRecoveryConfirmDialog
          {...defaultProps}
          title="Custom Title"
        />
      )
      expect(screen.getByText('Custom Title')).toBeInTheDocument()
    })

    it('displays custom message', () => {
      render(
        <RegretRecoveryConfirmDialog
          {...defaultProps}
          message="This book has 5 active holds."
        />
      )
      expect(screen.getByText('This book has 5 active holds.')).toBeInTheDocument()
    })
  })

  describe('Recovery Timeline Display', () => {
    it('shows all recovery windows', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(screen.getByText('5 minutes')).toBeInTheDocument()
      expect(screen.getByText('1 hour')).toBeInTheDocument()
      expect(screen.getByText('Beyond 1 week')).toBeInTheDocument()
    })

    it('shows recovery methods', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(
        screen.getByText(/Use the Undo system to restore/)
      ).toBeInTheDocument()
    })

    it('marks unavailable windows', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(screen.getByText('Not available')).toBeInTheDocument()
    })

    it('shows what is lost and kept', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(
        screen.getByText(/catalog record and its metadata are removed/)
      ).toBeInTheDocument()
      expect(
        screen.getByText(/Checkout history referencing this item is preserved/)
      ).toBeInTheDocument()
    })

    it('shows reassurance message', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(
        screen.getByText(/Consider withdrawing the item instead/)
      ).toBeInTheDocument()
    })
  })

  describe('Severity Badge', () => {
    it('shows High impact badge for high severity', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(screen.getByText('High impact')).toBeInTheDocument()
    })

    it('shows Critical badge for critical severity', () => {
      render(
        <RegretRecoveryConfirmDialog
          {...defaultProps}
          timeline={mockTimelineCritical}
        />
      )
      expect(screen.getByText('Critical')).toBeInTheDocument()
    })

    it('shows Low impact badge for low severity', () => {
      render(
        <RegretRecoveryConfirmDialog
          {...defaultProps}
          timeline={mockTimelineLow}
        />
      )
      expect(screen.getByText('Low impact')).toBeInTheDocument()
    })
  })

  describe('Typed Confirmation', () => {
    it('does not show typed confirmation for non-critical actions', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(
        screen.queryByPlaceholderText(/Type DELETE/)
      ).not.toBeInTheDocument()
    })

    it('shows typed confirmation for critical actions', () => {
      render(
        <RegretRecoveryConfirmDialog
          {...defaultProps}
          timeline={mockTimelineCritical}
        />
      )
      expect(
        screen.getByPlaceholderText(/Type DELETE/)
      ).toBeInTheDocument()
    })

    it('disables confirm button until DELETE is typed', () => {
      render(
        <RegretRecoveryConfirmDialog
          {...defaultProps}
          timeline={mockTimelineCritical}
        />
      )
      const confirmButton = screen.getByText('I understand, proceed')
      expect(confirmButton).toBeDisabled()
    })

    it('enables confirm button after DELETE is typed', () => {
      render(
        <RegretRecoveryConfirmDialog
          {...defaultProps}
          timeline={mockTimelineCritical}
        />
      )
      const input = screen.getByPlaceholderText(/Type DELETE/)
      fireEvent.change(input, { target: { value: 'DELETE' } })
      const confirmButton = screen.getByText('I understand, proceed')
      expect(confirmButton).not.toBeDisabled()
    })
  })

  describe('User Interactions', () => {
    it('calls onCancel when cancel button is clicked', () => {
      const onCancel = vi.fn()
      render(
        <RegretRecoveryConfirmDialog {...defaultProps} onCancel={onCancel} />
      )
      fireEvent.click(screen.getByText('Go back'))
      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('calls onConfirm when confirm button is clicked', () => {
      const onConfirm = vi.fn()
      render(
        <RegretRecoveryConfirmDialog {...defaultProps} onConfirm={onConfirm} />
      )
      fireEvent.click(screen.getByText('Yes, proceed'))
      expect(onConfirm).toHaveBeenCalledTimes(1)
    })

    it('calls onCancel when close button is clicked', () => {
      const onCancel = vi.fn()
      render(
        <RegretRecoveryConfirmDialog {...defaultProps} onCancel={onCancel} />
      )
      fireEvent.click(screen.getByLabelText('Close dialog'))
      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('calls onCancel when backdrop is clicked', () => {
      const onCancel = vi.fn()
      render(
        <RegretRecoveryConfirmDialog {...defaultProps} onCancel={onCancel} />
      )
      // Backdrop is the first div with aria-hidden="true"
      const backdrop = document.querySelector('[aria-hidden="true"]')
      if (backdrop) {
        fireEvent.click(backdrop)
      }
      expect(onCancel).toHaveBeenCalledTimes(1)
    })
  })

  describe('Accessibility', () => {
    it('has proper dialog ARIA attributes', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveAttribute('aria-modal', 'true')
      expect(dialog).toHaveAttribute('aria-labelledby', 'regret-recovery-title')
      expect(dialog).toHaveAttribute('aria-describedby', 'regret-recovery-desc')
    })

    it('locks body scroll when open', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(document.body.style.overflow).toBe('hidden')
    })

    it('has accessible close button', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(screen.getByLabelText('Close dialog')).toBeInTheDocument()
    })
  })

  describe('Soft Delete Indicator', () => {
    it('does not show soft delete message for hard deletes', () => {
      render(<RegretRecoveryConfirmDialog {...defaultProps} />)
      expect(
        screen.queryByText(/soft delete/)
      ).not.toBeInTheDocument()
    })

    it('shows soft delete message when applicable', () => {
      const softDeleteTimeline: RegretRecoveryTimeline = {
        ...mockTimelineLow,
        soft_delete: true,
      }
      render(
        <RegretRecoveryConfirmDialog
          {...defaultProps}
          timeline={softDeleteTimeline}
        />
      )
      expect(
        screen.getByText(/soft delete.*data is preserved/i)
      ).toBeInTheDocument()
    })
  })
})
