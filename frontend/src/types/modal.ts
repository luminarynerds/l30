/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Modal Component Type Definitions
 * Standardized interfaces for modal components across the application
 */

/**
 * Base props that all modals should have
 */
export interface BaseModalProps {
  /** Whether the modal is open/visible */
  isOpen: boolean

  /** Callback when modal should close */
  onClose: () => void

  /** Optional callback when operation succeeds */
  onSuccess?: () => void

  /** Modal size preset */
  size?: 'sm' | 'md' | 'lg' | 'xl'

  /** Modal title displayed in header */
  title: string

  /** Custom CSS classes for modal container */
  className?: string

  /** Disable close button on backdrop/escape key */
  isClosable?: boolean

  /** Show modal in loading state */
  isLoading?: boolean
}

/**
 * Props for modals that edit existing data
 * Extends BaseModalProps with required data
 */
export interface EditModalProps<T> extends BaseModalProps {
  /** The data object being edited */
  data: T

  /** Whether the data is currently being saved */
  isSaving?: boolean
}

/**
 * Props for modals that create new items
 * Extends BaseModalProps with optional initial data
 */
export interface CreateModalProps extends BaseModalProps {
  /** Optional initial form values */
  initialData?: Record<string, unknown>

  /** Whether the form is being submitted */
  isSubmitting?: boolean
}

/**
 * Props for confirmation/alert modals
 * Simple modals with action buttons
 */
export interface ConfirmationModalProps extends BaseModalProps {
  /** Confirmation message */
  message: string

  /** Primary action callback */
  onConfirm: () => void | Promise<void>

  /** Secondary action callback (optional) */
  onCancel?: () => void

  /** Type of confirmation (affects styling/icons) */
  type?: 'info' | 'warning' | 'danger' | 'success'

  /** Text for confirm button */
  confirmLabel?: string

  /** Text for cancel button */
  cancelLabel?: string

  /** Whether confirm action is loading */
  isLoading?: boolean
}

/**
 * Props for detail view modals (read-only)
 * Display detailed information without editing
 */
export interface DetailModalProps<T> extends BaseModalProps {
  /** The data being displayed */
  data: T

  /** Whether data is currently loading */
  isLoading?: boolean

  /** Optional action button to perform on the data */
  onAction?: () => void

  /** Label for action button */
  actionLabel?: string
}

/**
 * Props for search/select modals
 * Modals with search functionality and list selection
 */
export interface SearchSelectModalProps<T> extends BaseModalProps {
  /** Function to search items */
  onSearch: (query: string) => Promise<T[]>

  /** Callback when item is selected */
  onSelect: (item: T) => void

  /** Whether search is in progress */
  isSearching?: boolean

  /** Error message if search failed */
  error?: string

  /** Placeholder for search input */
  searchPlaceholder?: string
}

/**
 * Props for modals with stepper/wizard functionality
 * Multi-step modal with navigation between steps
 */
export interface WizardModalProps extends BaseModalProps {
  /** Total number of steps */
  totalSteps: number

  /** Current step (1-indexed) */
  currentStep: number

  /** Callback to go to next step */
  onNextStep: () => void | Promise<void>

  /** Callback to go to previous step */
  onPreviousStep: () => void

  /** Whether next button should be disabled */
  isNextDisabled?: boolean

  /** Whether previous button should be disabled */
  isPreviousDisabled?: boolean

  /** Whether final step button is loading */
  isFinishing?: boolean
}

/**
 * Modal configuration object for programmatic modal creation
 */
export interface ModalConfig {
  /** Unique identifier for the modal instance */
  id: string

  /** Modal component type/name */
  type: string

  /** Props to pass to the modal component */
  props: Record<string, unknown>

  /** Z-index for modal stacking */
  zIndex?: number

  /** Callback when modal is closed */
  onClose?: () => void
}

/**
 * Hook return type for modal state management
 */
export interface UseModalReturn {
  /** Whether modal is open */
  isOpen: boolean

  /** Open the modal */
  open: () => void

  /** Close the modal */
  close: () => void

  /** Toggle modal visibility */
  toggle: () => void

  /** Current modal data (if applicable) */
  data: unknown
}
