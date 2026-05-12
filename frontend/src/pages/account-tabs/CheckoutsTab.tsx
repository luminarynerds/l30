/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Loader2, Book, RefreshCw, Calendar, Clock, AlertCircle } from 'lucide-react'
import { Checkout } from '../../api/api'
import { formatDate, isOverdue } from '../../utils/helpers'
import { EmptyState } from '../../components/ui/EmptyState'
import { EMPTY_STATE_KEYS } from '../../constants/brandMessages'
import { useTranslation } from '@/i18n/I18nContext'
import toast from 'react-hot-toast'
import { ContextualHelp } from '../../components/ContextualHelp'

interface CheckoutsTabProps {
  checkouts: Checkout[]
  loading: boolean
  renewingId: number | null
  onRefresh: () => void
  onRenew: (checkoutId: number) => Promise<void>
}

function daysOverdue(dueDate: string): number {
  const due = new Date(dueDate)
  const now = new Date()
  return Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
}

function isRenewable(checkout: Checkout): boolean {
  if (checkout.renewals_remaining !== undefined) {
    return checkout.renewals_remaining > 0
  }
  return true
}

export default function CheckoutsTab({
  checkouts,
  loading,
  renewingId,
  onRefresh,
  onRenew,
}: CheckoutsTabProps) {
  const { t } = useTranslation()
  const [renewingAll, setRenewingAll] = useState(false)

  const renewableItems = checkouts.filter(isRenewable)
  const showRenewAll = renewableItems.length >= 2

  const handleRenewAll = async () => {
    setRenewingAll(true)
    let succeeded = 0
    let failed = 0
    const errors: string[] = []

    for (const checkout of renewableItems) {
      try {
        await onRenew(checkout.id)
        succeeded++
      } catch (err) {
        failed++
        const msg = err instanceof Error ? err.message : ''
        if (msg && !errors.includes(msg)) errors.push(msg)
      }
    }

    if (failed === 0) {
      toast.success(`Renewed all ${succeeded} items successfully.`)
    } else if (succeeded === 0) {
      toast.error(`Unable to renew any items. ${errors[0] || 'Items may have holds or have reached the renewal limit.'}`)
    } else {
      toast.error(`Renewed ${succeeded} of ${succeeded + failed} items. ${failed} could not be renewed.`)
    }

    setRenewingAll(false)
  }

  const handleRenew = async (checkoutId: number) => {
    try {
      await onRenew(checkoutId)
      toast.success("Item renewed successfully.")
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      if (/reserved|hold/i.test(msg)) {
        toast.error('This item has a hold from another patron and cannot be renewed.')
      } else {
        toast.error('Unable to renew. The item may have a hold or you\'ve reached the renewal limit.')
      }
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">My Checkouts</h2>
        <div className="flex items-center gap-2">
          {showRenewAll && (
            <button
              onClick={handleRenewAll}
              disabled={loading || renewingAll || renewingId !== null}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-rose text-white rounded-xl hover:bg-lsc-rose/90 transition-colors disabled:opacity-50"
            >
              {renewingAll ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Renew All Eligible
            </button>
          )}
          <button
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="mb-6">
        <ContextualHelp
          type="info"
          title="About checkouts and renewals"
          message="Most items can be renewed up to 2 times unless another patron has placed a hold. Return items to any branch location."
          actionLabel="Get help"
          actionUrl="/help"
        />
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">Loading your checkouts...</p>
        </div>
      ) : checkouts.length === 0 ? (
        <EmptyState
          icon={Book}
          title={t(EMPTY_STATE_KEYS.account.noCheckouts.message)}
          description={t(EMPTY_STATE_KEYS.account.noCheckouts.suggestion)}
          primaryAction={{
            label: 'Browse catalog',
            href: '/catalog',
          }}
          showTip
        />
      ) : (
        <div className="space-y-4">
          {checkouts.map(checkout => (
            <div
              key={checkout.id}
              className={`p-4 rounded-xl border-2 ${
                isOverdue(checkout.due_date) ? 'border-status-danger-300 dark:border-status-danger-700 bg-status-danger-50' : 'border-sage/20 bg-cream dark:bg-earth-800'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-lg">{checkout.item_title}</h3>
                  {checkout.item_author && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">by {checkout.item_author}</p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-sm flex-wrap">
                    <div className="flex items-center gap-1 text-lsc-dark/70 dark:text-lsc-cream/70">
                      <Calendar className="w-4 h-4" />
                      <span>Checked out: {formatDate(checkout.checked_out_at)}</span>
                    </div>
                    <div className={`flex items-center gap-1 ${
                      isOverdue(checkout.due_date) ? 'text-status-danger-600 font-semibold' : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                    }`}>
                      <Clock className="w-4 h-4" />
                      <span>Due: {formatDate(checkout.due_date)}</span>
                      {isOverdue(checkout.due_date) && <AlertCircle className="w-4 h-4 ml-1" />}
                    </div>
                  </div>
                  {isOverdue(checkout.due_date) && (
                    <p className="text-status-danger-600 dark:text-status-danger-400 text-sm mt-2 font-medium">
                      {daysOverdue(checkout.due_date) === 1
                        ? 'This item is 1 day overdue. Please return it as soon as possible.'
                        : `This item is ${daysOverdue(checkout.due_date)} days overdue. Please return it as soon as possible.`}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleRenew(checkout.id)}
                  disabled={renewingId === checkout.id || renewingAll}
                  className="ml-4 px-4 py-2 bg-lsc-rose text-white rounded-xl hover:bg-lsc-rose/90 transition-colors disabled:opacity-50 flex items-center gap-2"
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
