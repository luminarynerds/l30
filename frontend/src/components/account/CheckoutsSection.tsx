/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Checkouts Tab
 * Displays user's current checkouts and renew functionality
 */
import React from 'react'
import {
  RefreshCw,
  Loader2,
  Book,
  Calendar,
  Clock,
} from 'lucide-react'
import { Checkout } from '../../api/api'
import { useLanguage } from '../../i18n/I18nContext'
import { formatDate as formatLocalizedDate } from '../../i18n/localization'

interface CheckoutsSectionProps {
  checkouts: Checkout[]
  loading: boolean
  renewingId: number | null
  onRefresh: () => void
  onRenew: (checkoutId: number) => void
}

/**
 * Checks if a checkout is overdue
 */
function isOverdue(dueDate: string): boolean {
  return new Date(dueDate) < new Date()
}

export const CheckoutsSection: React.FC<CheckoutsSectionProps> = ({
  checkouts,
  loading,
  renewingId,
  onRefresh,
  onRenew,
}) => {
  const { language } = useLanguage()

  const formatDate = (dateStr: string): string => {
    return formatLocalizedDate(dateStr, language, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          My Checkouts
        </h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : checkouts.length === 0 ? (
        <div className="text-center py-12">
          <Book className="w-12 h-12 text-sage/30 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No active checkouts</p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 max-w-sm mx-auto">
            When you check out items, due dates appear here. Most items can be renewed up to 2 times if no one else is waiting.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {checkouts.map((checkout) => (
            <div
              key={checkout.id}
              className={`p-4 rounded-xl border-2 ${
                isOverdue(checkout.due_date)
                  ? 'border-status-danger-300 dark:border-status-danger-700 bg-status-danger-50 dark:bg-status-danger-900/20'
                  : 'border-sage/20 dark:border-earth-700 bg-cream dark:bg-earth-800'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-lg">
                    {checkout.item_title}
                  </h3>
                  {checkout.item_author && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">
                      by {checkout.item_author}
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-sm">
                    <div className="flex items-center gap-1 text-lsc-dark/70 dark:text-lsc-cream/70">
                      <Calendar className="w-4 h-4" />
                      <span>Checked out: {formatDate(checkout.checked_out_at)}</span>
                    </div>
                    <div
                      className={`flex items-center gap-1 ${
                        isOverdue(checkout.due_date)
                          ? 'text-status-danger-600 font-semibold'
                          : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                      <span>
                        {isOverdue(checkout.due_date)
                          ? `Overdue - was due ${formatDate(checkout.due_date)}`
                          : `Due: ${formatDate(checkout.due_date)}`}
                      </span>
                      {isOverdue(checkout.due_date) && (
                        <span className="text-xs font-normal ml-1">(you can still renew)</span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onRenew(checkout.id)}
                  disabled={renewingId === checkout.id}
                  className="ml-4 px-4 py-2 bg-lsc-rose text-white rounded-xl hover:bg-lsc-rose transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {renewingId === checkout.id ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  Renew
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
