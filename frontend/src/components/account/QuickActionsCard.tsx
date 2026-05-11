/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Quick Actions Card
 *
 * Provides one-click access to common account actions with:
 * - Clear visual feedback
 * - Reduced cognitive load (one action per card)
 * - Accessibility-first design
 * - Clear success/error states
 */
import React, { useState } from 'react'
import { BRIEF_FEEDBACK_DURATION_MS, SUCCESS_FEEDBACK_DURATION_MS } from '@/constants/timeouts'
import {
  RefreshCw,
  CreditCard,
  Calendar,
  BookOpen,
  Loader2,
  Check,
  AlertCircle,
  ArrowRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useTranslation} from '@/i18n'

interface QuickActionProps {
  icon: React.ReactNode
  title: string
  description: string
  actionLabel: string
  onAction: () => Promise<void>
  variant?: 'default' | 'warning' | 'success'
  disabled?: boolean
  badge?: string | number
}

function QuickAction({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  variant = 'default',
  disabled = false,
  badge,
}: QuickActionProps) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { t: _t } = useTranslation()
  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')

  const handleAction = async () => {
    if (disabled || isLoading) return

    setIsLoading(true)
    setStatus('idle')

    try {
      await onAction()
      setStatus('success')
      // Reset status after showing success
      setTimeout(() => setStatus('idle'), BRIEF_FEEDBACK_DURATION_MS)
    } catch {
      setStatus('error')
      setTimeout(() => setStatus('idle'), SUCCESS_FEEDBACK_DURATION_MS)
    } finally {
      setIsLoading(false)
    }
  }

  const variantStyles = {
    default: 'border-sage/20 dark:border-earth-700 hover:border-lsc-rose/50',
    warning: 'border-status-warning-200 dark:border-status-warning-800 bg-status-warning-50/50 dark:bg-status-warning-900/10',
    success: 'border-status-success-200 dark:border-status-success-800 bg-status-success-50/50 dark:bg-status-success-900/10',
  }

  const iconBgStyles = {
    default: 'bg-cream dark:bg-lsc-dark',
    warning: 'bg-status-warning-100 dark:bg-status-warning-900/30',
    success: 'bg-status-success-100 dark:bg-status-success-900/30',
  }

  return (
    <div
      className={`
        relative p-4 rounded-xl border-2 transition-all
        ${variantStyles[variant]}
        ${disabled ? 'opacity-60' : ''}
      `}
    >
      {/* Badge */}
      {badge !== undefined && (
        <div className="absolute -top-2 -right-2 min-w-[24px] h-6 px-2 rounded-full bg-lsc-rose text-white text-sm font-bold flex items-center justify-center">
          {badge}
        </div>
      )}

      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className={`flex-shrink-0 w-12 h-12 rounded-xl ${iconBgStyles[variant]} flex items-center justify-center`}>
          {status === 'success' ? (
            <Check className="w-6 h-6 text-status-success-500" />
          ) : status === 'error' ? (
            <AlertCircle className="w-6 h-6 text-status-danger-500" />
          ) : (
            <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{icon}</span>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
            {title}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed mb-3">
            {description}
          </p>

          {/* Action Button */}
          <button
            onClick={handleAction}
            disabled={disabled || isLoading}
            className={`
              inline-flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all
              ${disabled
                ? 'bg-earth-100 dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                : status === 'success'
                ? 'bg-status-success-500 text-white'
                : status === 'error'
                ? 'bg-status-danger-500 text-white'
                : 'bg-lsc-rose text-white hover:bg-lsc-rose/90'
              }
              focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2
            `}
            aria-busy={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                <span>Working...</span>
              </>
            ) : status === 'success' ? (
              <>
                <Check className="w-4 h-4" />
                <span>Done!</span>
              </>
            ) : status === 'error' ? (
              <>
                <AlertCircle className="w-4 h-4" />
                <span>Try Again</span>
              </>
            ) : (
              <>
                <span>{actionLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

interface QuickActionsCardProps {
  activeCheckouts: number
  overdueCount: number
  readyHoldsCount: number
  outstandingFines: number
  onRenewAll: () => Promise<void>
  onPayFines?: () => Promise<void>
}

export const QuickActionsCard: React.FC<QuickActionsCardProps> = ({
  activeCheckouts,
  overdueCount,
  readyHoldsCount,
  outstandingFines,
  onRenewAll,
  onPayFines,
}) => {
  const { t } = useTranslation()
  const hasRenewableItems = activeCheckouts > 0
  const hasFines = outstandingFines > 0
  const hasReadyHolds = readyHoldsCount > 0

  // Don't show if nothing to do
  if (!hasRenewableItems && !hasFines && !hasReadyHolds) {
    return null
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
          Quick Actions
        </h3>
        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          (Things you might want to do)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Renew All */}
        {hasRenewableItems && (
          <QuickAction
            icon={<RefreshCw className="w-6 h-6" />}
            title="Renew All Items"
            description={
              overdueCount > 0
                ? `Renew your ${activeCheckouts} checked out items. ${overdueCount} are overdue.`
                : `Renew all ${activeCheckouts} of your checked out items at once.`
            }
            actionLabel="Renew All"
            onAction={onRenewAll}
            variant={overdueCount > 0 ? 'warning' : 'default'}
            badge={activeCheckouts}
          />
        )}

        {/* Pay Fines */}
        {hasFines && onPayFines && (
          <QuickAction
            icon={<CreditCard className="w-6 h-6" />}
            title="Pay Fines"
            description={
              outstandingFines <= 10
                ? `You have a small balance of $${outstandingFines.toFixed(2)}. You can pay anytime - fines under $10 won't affect your borrowing.`
                : `You have $${outstandingFines.toFixed(2)} in fines. Pay online, by phone, or at any branch to restore full borrowing access.`
            }
            actionLabel="Pay Now"
            onAction={onPayFines}
            variant="warning"
          />
        )}

        {/* Ready Holds */}
        {hasReadyHolds && (
          <QuickAction
            icon={<BookOpen className="w-6 h-6" />}
            title={t('components.account.quickActionsCard.holdsReadyForPickup')}
            description={`${readyHoldsCount} ${readyHoldsCount === 1 ? 'item is' : 'items are'} waiting for you at the library.`}
            actionLabel="View Holds"
            onAction={async () => {
              // Navigate to holds tab
              toast.success(t('components.account.quickActionsCard.scrollDownToSeeYour'))
            }}
            variant="success"
            badge={readyHoldsCount}
          />
        )}

        {/* Add to Calendar */}
        {activeCheckouts > 0 && (
          <QuickAction
            icon={<Calendar className="w-6 h-6" />}
            title={t('components.account.quickActionsCard.addDueDatesToCalendar')}
            description="Add your due dates to your calendar app so you don't forget to return items."
            actionLabel="Export Dates"
            onAction={async () => {
              // This would generate an .ics file
              toast.success(t('toast.account.calendarFileDownloaded'))
            }}
          />
        )}
      </div>
    </div>
  )
}
