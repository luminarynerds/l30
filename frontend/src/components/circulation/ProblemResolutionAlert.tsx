/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Intelligent Problem Resolution Alert for Checkout Issues
 *
 * Displays detailed problem information and one-click resolution actions
 * when a checkout fails. Replaces generic error messages with actionable solutions.
 *
 * Features:
 * - Problem description with context (hold patron, fine amount, etc.)
 * - Suggested solutions
 * - One-click action buttons for staff
 * - Severity-based styling (info, warning, error, critical)
 * - Loading states for resolution actions
 */

import React, { useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  AlertOctagon,
  Info,
  Check,
  Lock,
  Gift,
  CreditCard,
  ArrowLeftRight,
  BadgeCheck,
  ShieldCheck,
  BookmarkIcon,
  PhoneIcon,
  UserIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { fetchApi } from '@/lib/api-client'
import { t } from '@/i18n'

interface ResolutionAction {
  action_type: string
  label: string
  description: string
  required_input?: string
  icon?: string
}

interface ProblemContext {
  hold_patron?: string
  total_unpaid?: number
  fine_count?: number
  current_count?: number
  max_checkouts?: number
  days_expired?: number
  overdue_count?: number
  days_overdue_max?: number
  items_checked_out?: Array<{ checkout_id: number; item_title: string; days_until_due: number }>
  [key: string]: string | number | boolean | null | undefined | Array<{ checkout_id: number; item_title: string; days_until_due: number }>
}

export interface CheckoutProblem {
  problem_type: string
  title: string
  description: string
  context: ProblemContext
  solutions: string[]
  actions: ResolutionAction[]
  severity: 'info' | 'warning' | 'error' | 'critical'
}

interface ProblemResolutionAlertProps {
  problem: CheckoutProblem
  patronId?: number
  itemId?: number
  onResolutionComplete?: (result: { success: boolean; message: string }) => void
  onOverride?: (actionType: string) => void
  loading?: boolean
}

const severityStyles = {
  info: {
    bg: 'bg-earth-50 dark:bg-earth-800/20',
    border: 'border-lsc-border dark:border-earth-700',
    header: 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light',
    icon: Info,
  },
  warning: {
    bg: 'bg-status-warning-50 dark:bg-status-warning-900/20',
    border: 'border-status-warning-200 dark:border-status-warning-800',
    header: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300',
    icon: AlertTriangle,
  },
  error: {
    bg: 'bg-status-danger-50 dark:bg-status-danger-900/20',
    border: 'border-status-danger-200 dark:border-status-danger-800',
    header: 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-300',
    icon: AlertCircle,
  },
  critical: {
    bg: 'bg-status-warning-50 dark:bg-status-warning-900/20',
    border: 'border-status-warning-300 dark:border-status-warning-800',
    header: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-900 dark:text-status-warning-300',
    icon: AlertOctagon,
  },
}

const iconMap: { [key: string]: React.ReactNode } = {
  check: <Check size={16} />,
  'lock-open': <Lock size={16} className="transform rotate-180" />,
  'exclamation-triangle': <AlertTriangle size={16} />,
  refresh: <ArrowLeftRight size={16} />,
  'credit-card': <CreditCard size={16} />,
  gift: <Gift size={16} />,
  'id-card': <BadgeCheck size={16} />,
  'shield-check': <ShieldCheck size={16} />,
  bookmark: <BookmarkIcon size={16} />,
  phone: <PhoneIcon size={16} />,
  'user-tie': <UserIcon size={16} />,
  'plus': <span className="text-lg font-bold">+</span>,
  'arrows-h': <ArrowLeftRight size={16} />,
  'check-circle': <Check size={16} />,
}

const ProblemResolutionAlert: React.FC<ProblemResolutionAlertProps> = ({
  problem,
  patronId,
  itemId,
  onResolutionComplete,
  onOverride,
  loading = false,
}) => {
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [inputValue, setInputValue] = useState<string>('')
  const [inputAmount, setInputAmount] = useState<number | null>(null)

  const styles = severityStyles[problem.severity]
  const IconComponent = styles.icon

  const handleActionClick = async (action: ResolutionAction) => {
    if (action.required_input && !inputValue && !inputAmount) {
      toast.error(t('toast.circulation.pleaseEnterRequiredinput', { requiredinput: action.required_input }))
      return
    }

    setActionLoading(action.action_type)

    try {
      if (action.action_type === 'override') {
        // Inform parent component to proceed with override
        onOverride?.(action.action_type)
        return
      }

      // Handle specific action types with API calls
      const result = await handleResolutionAction(action)

      if (result.success) {
        toast.success(result.message)
        onResolutionComplete?.(result)
        setInputValue('')
        setInputAmount(null)
      } else {
        toast.error(result.message || t('toast.circulation.actionFailed'))
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('toast.circulation.actionFailed'))
    } finally {
      setActionLoading(null)
    }
  }

  const handleResolutionAction = async (action: ResolutionAction): Promise<{ success: boolean; message: string }> => {
    if (!patronId && !itemId) {
      throw new Error('Missing patron or item ID')
    }

    // Map action types to API endpoints
    const apiMap: Record<string, string | null> = {
      waive: `/staff/resolution/waive-fines/${patronId}`,
      pay: `/staff/resolution/record-payment/${patronId}`,
      renew_card: `/staff/resolution/renew-card/${patronId}`,
      swap_item: `/staff/resolution/swap-items/${patronId}`,
      update_status: `/staff/resolution/update-item-status/${itemId}`,
      place_hold: `/holds`,
      unsuspend: `/staff/resolution/clear-suspension/${patronId}`,
      contact_supervisor: null, // No API call needed
      contact_management: null, // No API call needed
    }

    const endpoint = apiMap[action.action_type]

    if (!endpoint) {
      return {
        success: true,
        message: action.description,
      }
    }

    // Prepare request body based on action type
    let body: Record<string, unknown> = {}

      if (action.action_type === 'waive') {
        body = { waive_reason: inputValue }
      } else if (action.action_type === 'pay') {
        body = {
          amount_paid: inputAmount,
          payment_method: 'cash',
        }
      } else if (action.action_type === 'renew_card') {
        body = { new_expiry_days: 365 }
      } else if (action.action_type === 'swap_item') {
        body = {
          item_to_return_id: problem.context.items_checked_out?.[0]?.checkout_id,
          item_to_checkout_id: itemId,
        }
      }

      return await fetchApi(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      })
  }

  return (
    <div
      className={`rounded-lg border-2 ${styles.border} ${styles.bg} overflow-hidden`}
    >
      {/* Header */}
      <div className={`${styles.header} px-4 py-3 flex items-start gap-3`}>
        <IconComponent size={20} className="flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-serif font-bold text-lg">{problem.title}</h3>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Problem Description */}
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm leading-relaxed">
          {problem.description}
        </p>

        {/* Context Details */}
        {Object.keys(problem.context).length > 0 && (
          <div className="bg-lsc-white/50 dark:bg-earth-800/50 rounded p-3 space-y-2">
            <p className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide">
              Details
            </p>
            <div className="space-y-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {problem.context.hold_patron && (
                <p>
                  <span className="font-semibold">On hold for:</span>{' '}
                  {problem.context.hold_patron}
                </p>
              )}
              {problem.context.total_unpaid !== undefined && (
                <p>
                  <span className="font-semibold">Outstanding fines:</span> $
                  {problem.context.total_unpaid.toFixed(2)}
                </p>
              )}
              {problem.context.fine_count !== undefined && (
                <p>
                  <span className="font-semibold">Fine records:</span>{' '}
                  {problem.context.fine_count}
                </p>
              )}
              {problem.context.current_count !== undefined && (
                <p>
                  <span className="font-semibold">Currently checked out:</span>{' '}
                  {problem.context.current_count} / {problem.context.max_checkouts}
                </p>
              )}
              {problem.context.days_expired !== undefined && (
                <p>
                  <span className="font-semibold">Days expired:</span>{' '}
                  {problem.context.days_expired}
                </p>
              )}
              {problem.context.overdue_count !== undefined && (
                <p>
                  <span className="font-semibold">Overdue items:</span>{' '}
                  {problem.context.overdue_count}
                </p>
              )}
              {problem.context.days_overdue_max !== undefined && (
                <p>
                  <span className="font-semibold">Days overdue:</span>{' '}
                  {problem.context.days_overdue_max}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Suggested Solutions */}
        {problem.solutions.length > 0 && (
          <div className="bg-lsc-white/50 dark:bg-earth-800/50 rounded p-3">
            <p className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide mb-2">
              Suggested Solutions
            </p>
            <ul className="space-y-1">
              {problem.solutions.map((solution, idx) => (
                <li key={idx} className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 flex gap-2">
                  <span className="text-earth-600 font-bold">•</span>
                  <span>{solution}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Input Fields for Actions with Required Input */}
        {problem.actions.some((a) => a.required_input) && (
          <div className="space-y-3 bg-lsc-white/50 dark:bg-earth-800/50 rounded p-3">
            {problem.actions
              .filter((a) => a.required_input)
              .map((action, idx) => (
                <div key={idx}>
                  {action.required_input === 'payment_amount' && (
                    <div>
                      <label className="block text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        Payment Amount
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder={t('placeholder.circulation.000')}
                        value={inputAmount ?? ''}
                        onChange={(e) =>
                          setInputAmount(
                            e.target.value ? parseFloat(e.target.value) : null
                          )
                        }
                        className="w-full px-2 py-1 text-sm border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-lsc-cream"
                      />
                    </div>
                  )}
                  {action.required_input === 'waive_reason' && (
                    <div>
                      <label className="block text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        Reason for Waiving
                      </label>
                      <input
                        type="text"
                        placeholder={t('placeholder.circulation.egLibraryErrorHardship')}
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        className="w-full px-2 py-1 text-sm border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-lsc-cream"
                      />
                    </div>
                  )}
                  {action.required_input === 'override_reason' && (
                    <div>
                      <label className="block text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        Override Reason
                      </label>
                      <input
                        type="text"
                        placeholder={t('placeholder.circulation.egStaffDiscretionException')}
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        className="w-full px-2 py-1 text-sm border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-lsc-cream"
                      />
                    </div>
                  )}
                  {action.required_input === 'verification_notes' && (
                    <div>
                      <label className="block text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        Verification Notes
                      </label>
                      <input
                        type="text"
                        placeholder={t('placeholder.circulation.egIdVerifiedRenewal')}
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        className="w-full px-2 py-1 text-sm border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-lsc-cream"
                      />
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}

        {/* Action Buttons */}
        {problem.actions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {problem.actions.map((action, idx) => (
              <button
                key={idx}
                onClick={() => handleActionClick(action)}
                disabled={actionLoading === action.action_type || loading}
                title={action.description}
                className={`
                  inline-flex items-center gap-2 px-3 py-2 rounded font-medium text-sm
                  transition-colors duration-200
                  ${
                    action.action_type === 'override'
                      ? 'bg-earth-500 hover:bg-lsc-rose text-white disabled:bg-earth-300'
                      : action.action_type === 'waive'
                        ? 'bg-status-success-500 hover:bg-status-success-600 text-white disabled:bg-status-success-300'
                        : action.action_type === 'pay'
                          ? 'bg-category-500 hover:bg-category-600 text-white disabled:bg-category-300'
                          : 'bg-earth-500 hover:bg-earth-600 text-white disabled:bg-earth-300'
                  }
                `}
              >
                {actionLoading === action.action_type && (
                  <span className="inline-block motion-safe:animate-spin">⏳</span>
                )}
                {!actionLoading && iconMap[action.icon || 'check'] && (
                  <span className="flex-shrink-0">
                    {iconMap[action.icon || 'check']}
                  </span>
                )}
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default ProblemResolutionAlert
