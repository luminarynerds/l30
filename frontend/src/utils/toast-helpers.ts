/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Toast Notification Helpers
 *
 * Brand-friendly toast notification utilities using react-hot-toast.
 * Provides consistent, warm, helpful error messages that match the LSC brand voice.
 *
 * Features:
 * - Predefined error types with friendly messages
 * - Success notifications with encouraging tone
 * - Warning notifications for important info
 * - Custom toast styling matching brand
 * - Auto-dismissal with appropriate durations
 *
 * @example
 * ```tsx
 * import { toastError, toastSuccess } from '@/utils/toast-helpers'
 *
 * // Network error
 * toastError.network()
 *
 * // Save failed with custom message
 * toastError.saveFailed('Could not save your reading list')
 *
 * // Success
 * toastSuccess('Hold placed successfully!')
 * ```
 */

import toast, { ToastOptions } from 'react-hot-toast'
import { BRAND_ERROR_MESSAGE_KEYS, SUCCESS_MESSAGE_KEYS } from '@/constants/brandMessages'
import { t } from '@/i18n'
import { TOAST_DURATION_MS } from '@/constants/timeouts'

// ============================================================================
// Default Toast Options
// ============================================================================

// react-hot-toast takes concrete style values, so these mirror the tailwind
// token values (earth-900/lsc-cream neutral, status-* families below). If the
// token palette changes, update here too.
const defaultOptions: ToastOptions = {
  duration: TOAST_DURATION_MS,
  position: 'top-right',
  style: {
    background: '#1E1A24', // earth-900
    color: '#F0ECF0', // lsc-cream
    borderRadius: '0.75rem',
    padding: '12px 16px',
    fontSize: '0.875rem',
    fontFamily: 'Atkinson Hyperlegible, system-ui, sans-serif',
  },
}

const errorOptions: ToastOptions = {
  ...defaultOptions,
  duration: 7000, // Longer for errors so users have time to read
  style: {
    ...defaultOptions.style,
    background: '#7f1d1d', // status-danger-900
    color: '#fef2f2', // status-danger-50
    border: '1px solid #991b1b', // status-danger-800
  },
  iconTheme: {
    primary: '#ef4444', // status-danger-500
    secondary: '#fef2f2', // status-danger-50
  },
}

const successOptions: ToastOptions = {
  ...defaultOptions,
  duration: 4500,
  style: {
    ...defaultOptions.style,
    background: '#14532d', // status-success-800
    color: '#f0fdf4', // status-success-50
    border: '1px solid #166534', // status-success-700
  },
  iconTheme: {
    primary: '#22c55e', // status-success-500
    secondary: '#f0fdf4', // status-success-50
  },
}

const warningOptions: ToastOptions = {
  ...defaultOptions,
  duration: 8000,
  style: {
    ...defaultOptions.style,
    background: '#78350f', // status-warning-900
    color: '#fffbeb', // status-warning-50
    border: '2px solid #f59e0b', // status-warning-500 for stronger prominence
    boxShadow: '0 0 0 1px rgba(245, 158, 11, 0.4)',
  },
  iconTheme: {
    primary: '#f59e0b', // status-warning-500
    secondary: '#fffbeb', // status-warning-50
  },
}

// ============================================================================
// Error Toast Helpers
// ============================================================================

export const toastError = {
  /**
   * Generic error with custom message
   */
  generic: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.fallback.generic),
      errorOptions
    )
  },

  /**
   * Network/connectivity errors
   */
  network: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.network.offline),
      errorOptions
    )
  },

  /**
   * Connection timeout
   */
  timeout: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.network.timeout),
      errorOptions
    )
  },

  /**
   * Server unavailable (500 errors)
   */
  serverUnavailable: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.network.serverUnavailable),
      errorOptions
    )
  },

  /**
   * Authentication failed
   */
  authFailed: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.auth.loginFailed),
      errorOptions
    )
  },

  /**
   * Session expired
   */
  sessionExpired: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.auth.sessionExpired),
      errorOptions
    )
  },

  /**
   * Account locked (too many attempts)
   */
  accountLocked: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.auth.accountLocked),
      {
        ...errorOptions,
        duration: 8000, // Longer for important security message
      }
    )
  },

  /**
   * Rate limited
   */
  rateLimited: (message?: string) => {
    return toast.error(
      message || "You're moving fast — give it a few seconds and try again.",
      errorOptions
    )
  },

  /**
   * Save operation failed
   */
  saveFailed: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.actions.saveFailed),
      errorOptions
    )
  },

  /**
   * Delete operation failed
   */
  deleteFailed: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.actions.deleteFailed),
      errorOptions
    )
  },

  /**
   * Update operation failed
   */
  updateFailed: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.actions.updateFailed),
      errorOptions
    )
  },

  /**
   * Submit operation failed
   */
  submitFailed: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.actions.submitFailed),
      errorOptions
    )
  },

  /**
   * Load/fetch operation failed
   */
  loadFailed: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.actions.loadFailed),
      errorOptions
    )
  },

  /**
   * Not found (404)
   */
  notFound: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.access.notFound),
      errorOptions
    )
  },

  /**
   * Forbidden (403)
   */
  forbidden: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.access.forbidden),
      errorOptions
    )
  },

  /**
   * Unauthorized (401)
   */
  unauthorized: (message?: string) => {
    return toast.error(
      message || t(BRAND_ERROR_MESSAGE_KEYS.access.unauthorized),
      errorOptions
    )
  },

  /**
   * From API error object
   */
  fromApiError: (error: unknown) => {
    let message: string = t(BRAND_ERROR_MESSAGE_KEYS.fallback.generic)

    if (error && typeof error === 'object' && 'status' in error) {
      const status = (error as { status: number }).status

      switch (status) {
        case 400:
          message = 'Please check your input and try again.'
          break
        case 401:
          message = t(BRAND_ERROR_MESSAGE_KEYS.access.unauthorized)
          break
        case 403:
          message = t(BRAND_ERROR_MESSAGE_KEYS.access.forbidden)
          break
        case 404:
          message = t(BRAND_ERROR_MESSAGE_KEYS.access.notFound)
          break
        case 429:
          message = "You're moving fast — give it a few seconds and try again."
          break
        case 500:
        case 502:
        case 503:
        case 504:
          message = t(BRAND_ERROR_MESSAGE_KEYS.network.serverUnavailable)
          break
        default:
          if ('detail' in error && typeof error.detail === 'string') {
            message = error.detail
          } else if ('message' in error && typeof error.message === 'string') {
            message = error.message
          }
      }
    } else if (error instanceof Error) {
      message = error.message
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return toast.error(message as any, errorOptions)
  },
}

// ============================================================================
// Success Toast Helpers
// ============================================================================

export const toastSuccess = {
  /**
   * Generic success with custom message
   */
  generic: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.saved), successOptions)
  },

  /**
   * Saved successfully
   */
  saved: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.saved), successOptions)
  },

  /**
   * Submitted successfully
   */
  submitted: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.submitted), successOptions)
  },

  /**
   * Sent successfully
   */
  sent: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.sent), successOptions)
  },

  /**
   * Deleted successfully
   */
  deleted: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.deleted), successOptions)
  },

  /**
   * Updated successfully
   */
  updated: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.updated), successOptions)
  },

  /**
   * Logged in successfully
   */
  loggedIn: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.loggedIn), successOptions)
  },

  /**
   * Registered successfully
   */
  registered: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.registered), successOptions)
  },

  /**
   * Password reset email sent
   */
  passwordReset: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.passwordReset), successOptions)
  },

  /**
   * Hold placed successfully
   */
  holdPlaced: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.holdPlaced), successOptions)
  },

  /**
   * Item returned successfully
   */
  itemReturned: (message?: string) => {
    return toast.success(message || t(SUCCESS_MESSAGE_KEYS.itemReturned), successOptions)
  },
}

// ============================================================================
// Warning Toast Helpers
// ============================================================================

export const toastWarning = {
  /**
   * Generic warning
   */
  generic: (message: string) => {
    const normalizedMessage = message.trim().toLowerCase().startsWith('heads up:')
      ? message
      : `Heads up: ${message}`

    return toast(normalizedMessage, {
      ...warningOptions,
      icon: '⚠️',
    })
  },

  /**
   * Unsaved changes
   */
  unsavedChanges: (message?: string) => {
    return toast(
      message || 'Heads up: You have unsaved changes. Save before leaving to keep your work.',
      {
        ...warningOptions,
        icon: '⚠️',
      }
    )
  },

  /**
   * Slow connection
   */
  slowConnection: (message?: string) => {
    return toast(
      message || 'Heads up: Your connection is slow. Some features may take longer to load.',
      {
        ...warningOptions,
        icon: '⚠️',
      }
    )
  },
}

// ============================================================================
// Info Toast Helpers
// ============================================================================

export const toastInfo = {
  /**
   * Generic info message
   */
  generic: (message: string) => {
    return toast(message, {
      ...defaultOptions,
      style: {
        ...defaultOptions.style,
        background: '#1e3a5f', // status-info-900
        color: '#eff6ff', // status-info-50
        border: '1px solid #1e40af', // status-info-800
      },
      icon: 'ℹ️',
    })
  },

  /**
   * Feature unavailable
   */
  featureUnavailable: (message?: string) => {
    return toast(
      message || 'This feature is not available right now.',
      {
        ...defaultOptions,
        style: {
          ...defaultOptions.style,
          background: '#1e3a5f', // status-info-900
          color: '#eff6ff', // status-info-50
        },
        icon: 'ℹ️',
      }
    )
  },
}

// ============================================================================
// Loading Toast Helpers
// ============================================================================

export const toastLoading = {
  /**
   * Show loading toast that can be updated/dismissed
   */
  start: (message = 'Loading...') => {
    return toast.loading(message, defaultOptions)
  },

  /**
   * Update loading toast to success
   */
  success: (toastId: string, message: string) => {
    return toast.success(message, {
      id: toastId,
      ...successOptions,
    })
  },

  /**
   * Update loading toast to error
   */
  error: (toastId: string, message: string) => {
    return toast.error(message, {
      id: toastId,
      ...errorOptions,
    })
  },

  /**
   * Dismiss loading toast
   */
  dismiss: (toastId: string) => {
    toast.dismiss(toastId)
  },
}

// ============================================================================
// Promise-based Toast
// ============================================================================

export function toastPromise<T>(
  promise: Promise<T>,
  messages: {
    loading: string
    success: string | ((data: T) => string)
    error: string | ((error: unknown) => string)
  }
) {
  return toast.promise(
    promise,
    {
      loading: messages.loading,
      success: messages.success,
      error: messages.error,
    },
    {
      loading: defaultOptions,
      success: successOptions,
      error: errorOptions,
    }
  )
}

// ============================================================================
// Exports
// ============================================================================

export default {
  error: toastError,
  success: toastSuccess,
  warning: toastWarning,
  info: toastInfo,
  loading: toastLoading,
  promise: toastPromise,
}
