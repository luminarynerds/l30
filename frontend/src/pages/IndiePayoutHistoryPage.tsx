/**
 * Indie Author Payout History
 * View past and pending payouts with status tracking
 */

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  DollarSign,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Loader2,
  ChevronLeft,
  ArrowUpRight,
  Banknote,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getPayoutHistory,
  getPayoutDetail,
  type PayoutRecord,
  type PayoutStatus,
} from '@/api/indie-api'
import { useTranslation } from '@/i18n'

const STATUS_CONFIG: Record<PayoutStatus, { label: string; color: string; icon: React.ReactNode }> = {
  pending: {
    label: 'Pending',
    color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200',
    icon: <Clock className="w-3 h-3" />,
  },
  success: {
    label: 'Completed',
    color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    icon: <CheckCircle className="w-3 h-3" />,
  },
  failed: {
    label: 'Failed',
    color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
    icon: <XCircle className="w-3 h-3" />,
  },
}

function PayoutDetailModal({ payoutId, onClose }: { payoutId: number; onClose: () => void }): React.ReactElement {
  const { t } = useTranslation()
  const detailQuery = useQuery({
    queryKey: ['indie', 'payout-detail', payoutId],
    queryFn: () => getPayoutDetail(payoutId),
  })

  const payout = detailQuery.data

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6 max-w-md w-full mx-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-bold text-brand-dark dark:text-brand-cream mb-4">Payout Details</h3>

        {detailQuery.isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-brand-accent" />
          </div>
        ) : payout ? (
          <div className="space-y-4">
            <div className="text-center py-4">
              <p className="text-4xl font-bold text-brand-accent">${payout.amount.toFixed(2)}</p>
              <div className="mt-2">
                {(() => {
                  const config = STATUS_CONFIG[payout.status] || STATUS_CONFIG.pending
                  return (
                    <span className={clsx('px-3 py-1 rounded-full text-sm font-medium inline-flex items-center gap-1', config.color)}>
                      {config.icon}
                      {config.label}
                    </span>
                  )
                })()}
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-brand-border dark:border-earth-700">
                <span className="text-brand-dark/60 dark:text-brand-cream/60">Payout ID</span>
                <span className="font-medium text-brand-dark dark:text-brand-cream">#{payout.id}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-brand-border dark:border-earth-700">
                <span className="text-brand-dark/60 dark:text-brand-cream/60">Transactions Included</span>
                <span className="font-medium text-brand-dark dark:text-brand-cream">{payout.transaction_count}</span>
              </div>
              {payout.requested_at && (
                <div className="flex justify-between py-2 border-b border-brand-border dark:border-earth-700">
                  <span className="text-brand-dark/60 dark:text-brand-cream/60">Requested</span>
                  <span className="font-medium text-brand-dark dark:text-brand-cream">
                    {new Date(payout.requested_at).toLocaleDateString()}
                  </span>
                </div>
              )}
              {payout.processed_at && (
                <div className="flex justify-between py-2 border-b border-brand-border dark:border-earth-700">
                  <span className="text-brand-dark/60 dark:text-brand-cream/60">Processed</span>
                  <span className="font-medium text-brand-dark dark:text-brand-cream">
                    {new Date(payout.processed_at).toLocaleDateString()}
                  </span>
                </div>
              )}
              {payout.stripe_transfer_id && (
                <div className="flex justify-between py-2 border-b border-brand-border dark:border-earth-700">
                  <span className="text-brand-dark/60 dark:text-brand-cream/60">Transfer ID</span>
                  <span className="font-mono text-xs text-brand-dark dark:text-brand-cream">{payout.stripe_transfer_id}</span>
                </div>
              )}
              {payout.error_message && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                  <p className="text-sm text-red-700 dark:text-red-300">{payout.error_message}</p>
                </div>
              )}
              {payout.notes && (
                <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg">
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{payout.notes}</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-center py-4 text-brand-dark/60 dark:text-brand-cream/60">Payout not found</p>
        )}

        <button
          onClick={onClose}
          className="mt-6 w-full px-4 py-2 bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-lg hover:bg-brand-border dark:hover:bg-earth-600 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  )
}

export default function IndiePayoutHistoryPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const [selectedPayoutId, setSelectedPayoutId] = useState<number | null>(null)
  const pageSize = 20

  const historyQuery = useQuery({
    queryKey: ['indie', 'payout-history', page],
    queryFn: () => getPayoutHistory(pageSize, page * pageSize),
    enabled: !!user,
  })

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">Not Authenticated</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('indiePayoutHistory.pleaseLogInToView')}</p>
        </div>
      </div>
    )
  }

  const payouts = historyQuery.data?.payouts || []
  const total = historyQuery.data?.total || 0
  const totalPages = Math.ceil(total / pageSize)

  // Compute summary stats from available data
  const totalPaid = payouts.filter((p: PayoutRecord) => p.status === 'success').reduce((sum: number, p: PayoutRecord) => sum + p.amount, 0)
  const pendingCount = payouts.filter((p: PayoutRecord) => p.status === 'pending').length

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-earth-900">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Back Link */}
        <Link
          to="/indie/earnings"
          className="inline-flex items-center gap-1 text-sm text-brand-dark/60 dark:text-brand-cream/60 hover:text-brand-accent transition-colors mb-6"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Earnings
        </Link>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-2 flex items-center gap-3">
            <Banknote className="w-8 h-8 text-brand-accent" />
            Payout History
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            Track all your payouts and their status
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Total Paid</p>
                <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">${totalPaid.toFixed(2)}</p>
              </div>
            </div>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
                <Clock className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Pending</p>
                <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{pendingCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-earth-100 dark:bg-earth-800/30 rounded-lg">
                <ArrowUpRight className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              </div>
              <div>
                <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Total Payouts</p>
                <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{total}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Payout List */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
          <div className="p-6 border-b border-brand-border dark:border-earth-700">
            <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream">All Payouts</h2>
          </div>

          {historyQuery.isLoading ? (
            <div className="p-6 text-center">
              <Loader2 className="w-6 h-6 mx-auto animate-spin text-brand-accent mb-2" />
              <p className="text-brand-dark/60 dark:text-brand-cream/70">Loading payouts...</p>
            </div>
          ) : payouts.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-brand-cream dark:bg-earth-700 border-b border-brand-border dark:border-earth-500">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-brand-dark dark:text-brand-cream">Date</th>
                      <th className="px-4 py-3 text-right font-semibold text-brand-dark dark:text-brand-cream">Amount</th>
                      <th className="px-4 py-3 font-semibold text-brand-dark dark:text-brand-cream">Status</th>
                      <th className="px-4 py-3 text-right font-semibold text-brand-dark dark:text-brand-cream">Transactions</th>
                      <th className="px-4 py-3 font-semibold text-brand-dark dark:text-brand-cream">Processed</th>
                      <th className="px-4 py-3 text-brand-dark dark:text-brand-cream"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {payouts.map((payout: PayoutRecord) => {
                      const config = STATUS_CONFIG[payout.status] || STATUS_CONFIG.pending
                      return (
                        <tr
                          key={payout.id}
                          className="border-b border-brand-border dark:border-earth-700 hover:bg-brand-cream/30 dark:hover:bg-earth-700/30 transition-colors cursor-pointer"
                          onClick={() => setSelectedPayoutId(payout.id)}
                        >
                          <td className="px-4 py-3 text-brand-dark dark:text-brand-cream">
                            {payout.requested_at ? new Date(payout.requested_at).toLocaleDateString() : '-'}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-brand-dark dark:text-brand-cream">
                            ${payout.amount.toFixed(2)}
                          </td>
                          <td className="px-4 py-3">
                            <span className={clsx('px-2 py-1 rounded text-xs font-medium inline-flex items-center gap-1', config.color)}>
                              {config.icon}
                              {config.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-brand-dark/70 dark:text-brand-cream/70">
                            {payout.transaction_count}
                          </td>
                          <td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/70">
                            {payout.processed_at ? new Date(payout.processed_at).toLocaleDateString() : '-'}
                          </td>
                          <td className="px-4 py-3">
                            <button className="text-brand-accent hover:text-brand-accent/80 text-xs">
                              Details
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-brand-border dark:border-earth-700 flex items-center justify-between">
                  <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                    Page {page + 1} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage(Math.max(0, page - 1))}
                      disabled={page === 0}
                      className="px-3 py-1 text-sm rounded border border-brand-border dark:border-earth-700 disabled:opacity-50 hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                      disabled={page === totalPages - 1}
                      className="px-3 py-1 text-sm rounded border border-brand-border dark:border-earth-700 disabled:opacity-50 hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-12 text-center">
              <Banknote className="w-10 h-10 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
              <p className="text-brand-dark/60 dark:text-brand-cream/70 mb-2">No payouts yet</p>
              <p className="text-sm text-brand-dark/40 dark:text-brand-cream/50">
                Payouts will appear here once your earnings are processed.
              </p>
            </div>
          )}
        </div>

        {/* Detail Modal */}
        {selectedPayoutId !== null && (
          <PayoutDetailModal payoutId={selectedPayoutId} onClose={() => setSelectedPayoutId(null)} />
        )}
      </div>
    </div>
  )
}
