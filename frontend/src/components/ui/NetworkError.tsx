/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * NetworkError Component
 *
 * Displays friendly network connectivity error states with recovery actions.
 * Handles offline detection, slow connections, and server unavailability.
 *
 * Features:
 * - Auto-detects online/offline status
 * - Shows reconnecting states
 * - Provides retry functionality
 * - Offline mode indicator
 * - Brand-friendly messaging
 *
 * @example
 * ```tsx
 * <NetworkError
 *   type="offline"
 *   onRetry={() => refetch()}
 * />
 * ```
 */

import { WifiOff, RefreshCw, Cloud, AlertCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BRIEF_FEEDBACK_DURATION_MS } from '@/constants/timeouts'
import { useTranslation} from '@/i18n'
import { t } from '@/i18n'

export interface NetworkErrorProps {
  /** Type of network error */
  type?: 'offline' | 'timeout' | 'server-error' | 'slow'

  /** Retry callback */
  onRetry?: () => void

  /** Show as banner vs full page */
  variant?: 'banner' | 'page' | 'inline'

  /** Auto-retry on connection restore */
  autoRetry?: boolean

  /** Custom message override */
  message?: string

  /** Additional CSS classes */
  className?: string
}

export function NetworkError({
  type = 'offline',
  onRetry,
  variant = 'inline',
  autoRetry = true,
  message,
  className = '',
}: NetworkErrorProps) {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [isRetrying, setIsRetrying] = useState(false)

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      if (autoRetry && onRetry) {
        setIsRetrying(true)
        onRetry()
        setTimeout(() => setIsRetrying(false), BRIEF_FEEDBACK_DURATION_MS)
      }
    }

    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [autoRetry, onRetry])

  const handleRetry = () => {
    if (onRetry) {
      setIsRetrying(true)
      onRetry()
      setTimeout(() => setIsRetrying(false), BRIEF_FEEDBACK_DURATION_MS)
    }
  }

  const errorContent = {
    offline: {
      icon: WifiOff,
      title: "You're offline",
      message: message || "It looks like your internet connection is down. Check that you're connected to WiFi or have mobile data enabled, then try again.",
      tip: "Don't worry - any work you've done is saved locally and will sync when you're back online.",
    },
    timeout: {
      icon: AlertCircle,
      title: 'Connection timeout',
      message: message || "This is taking longer than expected. Your connection might be slow right now.",
      tip: "Try refreshing the page or check your internet connection.",
    },
    'server-error': {
      icon: Cloud,
      title: 'Server unavailable',
      message: message || "Our servers are taking a quick break. We're working on getting things back to normal!",
      tip: "Please try again in a few minutes.",
    },
    slow: {
      icon: AlertCircle,
      title: 'Slow connection detected',
      message: message || "Your connection seems a bit slow right now. Things might take a little longer to load.",
      tip: "You can continue working, but some features may be delayed.",
    },
  }

  const content = errorContent[type]
  const Icon = content.icon

  // Banner variant (fixed at top)
  if (variant === 'banner') {
    return (
      <div
        className={`fixed top-0 left-0 right-0 z-50 bg-status-danger-600 text-white py-3 px-4 shadow-lg ${className}`}
        role="alert"
        aria-live="assertive"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
            <div>
              <span className="font-semibold">{content.title}</span>
              {' - '}
              <span className="text-status-danger-100">{content.message}</span>
            </div>
          </div>
          {onRetry && !isRetrying && (
            <button
              onClick={handleRetry}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-white dark:bg-earth-800/10 hover:bg-lsc-white/20 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              aria-label={t('aria.ui.retryConnection')}
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          )}
          {isRetrying && (
            <div className="flex items-center gap-2 text-status-danger-100">
              <RefreshCw className="w-4 h-4 motion-safe:animate-spin" />
              Reconnecting...
            </div>
          )}
        </div>
      </div>
    )
  }

  // Page variant (full page error state)
  if (variant === 'page') {
    return (
      <div className={`min-h-[50vh] flex items-center justify-center px-4 ${className}`}>
        <div className="max-w-md w-full text-center">
          {/* Icon */}
          <div className="mb-6 flex justify-center">
            <div className="w-16 h-16 bg-status-danger-100 dark:bg-status-danger-900/30 rounded-full flex items-center justify-center">
              <Icon className="w-8 h-8 text-status-danger-600 dark:text-status-danger-400" aria-hidden="true" />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
            {content.title}
          </h2>

          {/* Message */}
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
            {content.message}
          </p>

          {/* Tip */}
          <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-4 mb-6">
            <p className="text-sm text-earth-800 dark:text-lsc-rose-light/80">
              {content.tip}
            </p>
          </div>

          {/* Online status indicator */}
          <div className="mb-6 text-sm">
            <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${
              isOnline
                ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300'
                : 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300'
            }`}>
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-status-success-600' : 'bg-status-danger-600'}`} />
              {isOnline ? 'Connected' : 'Offline'}
            </span>
          </div>

          {/* Retry button */}
          {onRetry && (
            <button
              onClick={handleRetry}
              disabled={isRetrying}
              className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose"
              aria-label={t('aria.ui.retryConnection')}
            >
              <RefreshCw className={`w-5 h-5 ${isRetrying ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
              {isRetrying ? 'Retrying...' : 'Try again'}
            </button>
          )}
        </div>
      </div>
    )
  }

  // Inline variant (default)
  return (
    <div
      className={`bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-4 ${className}`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <Icon className="w-5 h-5 flex-shrink-0 mt-0.5 text-status-danger-600 dark:text-status-danger-400" aria-hidden="true" />

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-status-danger-900 dark:text-status-danger-100 mb-1">
            {content.title}
          </h3>
          <p className="text-sm text-status-danger-800 dark:text-status-danger-200 mb-2">
            {content.message}
          </p>
          <p className="text-xs text-status-danger-700 dark:text-status-danger-300 mb-3">
            {content.tip}
          </p>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {onRetry && (
              <button
                onClick={handleRetry}
                disabled={isRetrying}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-status-danger-600 hover:bg-status-danger-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-danger-600"
                aria-label={t('aria.ui.retryConnection')}
              >
                <RefreshCw className={`w-4 h-4 ${isRetrying ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
                {isRetrying ? 'Retrying...' : 'Try again'}
              </button>
            )}

            {/* Connection status */}
            <span className="text-xs text-status-danger-600/70 dark:text-status-danger-400/70 inline-flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-status-success-600' : 'bg-status-danger-600'}`} />
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * OfflineIndicator - Small banner for offline mode
 */
export function OfflineIndicator({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const [isOnline, setIsOnline] = useState(navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (isOnline) return null

  return (
    <div
      className={`bg-status-danger-600 text-white py-2 px-4 text-sm flex items-center justify-center gap-2 ${className}`}
      role="alert"
      aria-live="polite"
    >
      <WifiOff className="w-4 h-4" aria-hidden="true" />
      <span>{t('components.ui.networkError.youReOfflineSomeFeatures')}</span>
    </div>
  )
}

export default NetworkError
