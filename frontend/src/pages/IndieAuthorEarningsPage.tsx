/**
 * Indie Author Earnings Dashboard
 * Display author earnings summary, earnings by book, and transaction history
 */

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  Download,
  Eye,
  BookOpen,
  Settings,
  Banknote,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getAuthorEarnings,
  getEarningsByEbook,
  getAuthorTransactions,
  type EarningsByEbook,
  type RoyaltyTransaction,
} from '@/api/indie-api'
import { useTranslation } from '@/i18n'

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200',
  earned: 'bg-earth-100 text-brand-accent dark:bg-earth-800 dark:text-brand-accent-light/80',
  paid: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending: <Clock className="w-3 h-3" />,
  earned: <AlertCircle className="w-3 h-3" />,
  paid: <CheckCircle className="w-3 h-3" />,
}

function EarningsCard({
  icon,
  label,
  amount,
  subtext,
  highlight = false,
}: {
  icon: React.ReactNode
  label: string
  amount: number | string
  subtext?: string
  highlight?: boolean
}): React.ReactElement {
  const { t } = useTranslation()
  const formattedAmount = typeof amount === 'number' ? `$${amount.toFixed(2)}` : amount

  return (
    <div
      className={clsx(
        'rounded-xl p-6 border',
        highlight
          ? 'bg-gradient-to-br from-brand-accent/10 to-brand-accent/5 border-brand-accent dark:from-brand-accent/20 dark:to-brand-accent/10 dark:border-brand-accent/50'
          : 'bg-brand-white dark:bg-earth-800 border-brand-border dark:border-earth-700'
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-2">{label}</p>
          <p className={clsx('text-4xl font-bold', highlight ? 'text-brand-accent' : 'text-brand-dark dark:text-brand-cream')}>
            {formattedAmount}
          </p>
          {subtext && <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-2">{subtext}</p>}
        </div>
        <div
          className={clsx(
            'p-3 rounded-lg',
            highlight ? 'bg-brand-accent/20 text-brand-accent' : 'bg-brand-cream dark:bg-brand-surface text-brand-accent'
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  )
}

function EarningsByBookCard({ ebook }: { ebook: EarningsByEbook }): React.ReactElement {
  return (
    <div className="p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:border-brand-accent dark:hover:border-brand-accent transition-colors">
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-semibold text-brand-dark dark:text-brand-cream line-clamp-2">{ebook.title}</h3>
        <span className="text-2xl font-bold text-brand-accent ml-2 flex-shrink-0">${ebook.total_earnings.toFixed(2)}</span>
      </div>

      <div className="grid grid-cols-3 gap-3 text-xs">
        <div>
          <p className="text-brand-dark/60 dark:text-brand-cream/70">Transactions</p>
          <p className="font-semibold text-brand-dark dark:text-brand-cream mt-1">{ebook.total_transactions}</p>
        </div>
        <div>
          <p className="text-brand-dark/60 dark:text-brand-cream/70">Borrows</p>
          <p className="font-semibold text-brand-dark dark:text-brand-cream mt-1">{ebook.total_borrows}</p>
        </div>
        <div>
          <p className="text-brand-dark/60 dark:text-brand-cream/70">Avg per Borrow</p>
          <p className="font-semibold text-brand-dark dark:text-brand-cream mt-1">
            ${(ebook.total_earnings / Math.max(ebook.total_borrows, 1)).toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  )
}

function TransactionRow({ transaction }: { transaction: RoyaltyTransaction }): React.ReactElement {
  const statusInfo = STATUS_COLORS[transaction.status] || STATUS_COLORS.pending
  const statusIcon = STATUS_ICONS[transaction.status] || STATUS_ICONS.pending

  const royaltyRate = typeof transaction.royalty_rate === 'number' ? transaction.royalty_rate : 0

  return (
    <tr className="border-b border-brand-border dark:border-earth-700 hover:bg-brand-cream/30 dark:hover:bg-earth-700/30 transition-colors">
      <td className="px-4 py-3 text-sm text-brand-dark dark:text-brand-cream">{transaction.ebook_title || `Book #${transaction.ebook_id}`}</td>
      <td className="px-4 py-3 text-sm text-right font-semibold text-brand-dark dark:text-brand-cream">${transaction.amount.toFixed(2)}</td>
      <td className="px-4 py-3 text-sm text-right text-brand-dark/70 dark:text-brand-cream/70">${royaltyRate.toFixed(2)}</td>
      <td className="px-4 py-3 text-sm">
        <span className={clsx('px-2 py-1 rounded text-xs font-medium flex items-center gap-1 w-fit', statusInfo)}>
          {statusIcon}
          {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
        </span>
      </td>
      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/70">
        {new Date(transaction.transaction_date).toLocaleDateString()}
      </td>
      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/70">
        {transaction.paid_date ? new Date(transaction.paid_date).toLocaleDateString() : '-'}
      </td>
    </tr>
  )
}

export default function IndieAuthorEarningsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [transactionPage, setTransactionPage] = useState(0)
  const pageSize = 20

  const earningsQuery = useQuery({
    queryKey: ['indie', 'earnings', 'summary'],
    queryFn: getAuthorEarnings,
    enabled: !!user,
  })

  const earningsByEbookQuery = useQuery({
    queryKey: ['indie', 'earnings', 'by-ebook'],
    queryFn: getEarningsByEbook,
    enabled: !!user,
  })

  const transactionsQuery = useQuery({
    queryKey: ['indie', 'transactions', transactionPage],
    queryFn: () => getAuthorTransactions(pageSize, transactionPage * pageSize),
    enabled: !!user,
  })

  const isLoading = earningsQuery.isLoading || earningsByEbookQuery.isLoading
  const error = earningsQuery.error || earningsByEbookQuery.error

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">Not Authenticated</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('indieAuthorEarnings.pleaseLogInToView')}</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">Error Loading Earnings</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            {error instanceof Error ? error.message : 'An unexpected error occurred'}
          </p>
        </div>
      </div>
    )
  }

  const earnings = earningsQuery.data
  const earningsByEbook = earningsByEbookQuery.data || []
  const transactions = transactionsQuery.data?.items || []
  const totalTransactions = transactionsQuery.data?.total || 0
  const totalPages = Math.ceil(totalTransactions / pageSize)

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-earth-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-2">Earnings Dashboard</h1>
            <p className="text-brand-dark/70 dark:text-brand-cream/70">
              Track your royalties and earnings from indie ebook borrows
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/indie/payouts"
              className="px-4 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream hover:border-brand-accent transition-colors flex items-center gap-2"
            >
              <Banknote className="w-4 h-4" />
              Payout History
            </Link>
            <Link
              to="/indie/settings"
              className="px-4 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream hover:border-brand-accent transition-colors flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              Settings
            </Link>
          </div>
        </div>

        {/* Earnings Summary Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 animate-pulse"
              />
            ))}
          </div>
        ) : earnings ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <EarningsCard
              icon={<DollarSign className="w-6 h-6" />}
              label="Available Balance"
              amount={earnings.available_balance}
              highlight
            />
            <EarningsCard
              icon={<CheckCircle className="w-6 h-6" />}
              label="Paid Balance"
              amount={earnings.paid_balance}
              subtext="Lifetime"
            />
            <EarningsCard
              icon={<Clock className="w-6 h-6" />}
              label="Pending Payout"
              amount={earnings.pending_payout_amount}
            />
            <EarningsCard
              icon={<TrendingUp className="w-6 h-6" />}
              label="Total Transactions"
              amount={earnings.total_transactions}
              subtext={`${earnings.total_checkouts} checkouts`}
            />
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Earnings by Book */}
          <div className="lg:col-span-2">
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
              <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Earnings by Book
              </h2>

              {earningsByEbookQuery.isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-24 bg-brand-cream dark:bg-earth-700 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : earningsByEbook.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 max-h-96 overflow-y-auto">
                  {earningsByEbook.map((ebook: EarningsByEbook) => (
                    <EarningsByBookCard key={ebook.ebook_id} ebook={ebook} />
                  ))}
                </div>
              ) : (
                <p className="text-brand-dark/60 dark:text-brand-cream/70 py-8 text-center">{t('indieAuthorEarnings.noEarningsYetPublishA')}</p>
              )}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="space-y-4">
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">Quick Stats</h3>

              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 bg-brand-cream dark:bg-earth-700 rounded animate-pulse" />
                  ))}
                </div>
              ) : earnings ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Average per Borrow</p>
                    <p className="text-2xl font-bold text-brand-accent">
                      ${(earnings.total_transactions > 0 ? (earnings.available_balance + earnings.paid_balance) / earnings.total_transactions : 0).toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Total Checkouts</p>
                    <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{earnings.total_checkouts}</p>
                  </div>
                  <div>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Last Updated</p>
                    <p className="text-sm text-brand-dark dark:text-brand-cream">
                      {new Date(earnings.last_updated).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Export Button */}
            <button className="w-full px-4 py-3 bg-brand-accent text-brand-white rounded-lg font-medium hover:bg-brand-accent/90 transition-colors flex items-center justify-center gap-2">
              <Download className="w-4 h-4" />
              Export Report
            </button>
          </div>
        </div>

        {/* Transaction History */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
          <div className="p-6 border-b border-brand-border dark:border-earth-700">
            <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Transaction History
            </h2>
          </div>

          {transactionsQuery.isLoading ? (
            <div className="p-6 text-center">
              <Loader2 className="w-6 h-6 mx-auto animate-spin text-brand-accent mb-2" />
              <p className="text-brand-dark/60 dark:text-brand-cream/70">Loading transactions...</p>
            </div>
          ) : transactions.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-brand-cream dark:bg-earth-700 border-b border-brand-border dark:border-earth-500">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-brand-dark dark:text-brand-cream">Book</th>
                      <th className="px-4 py-3 text-right font-semibold text-brand-dark dark:text-brand-cream">Amount</th>
                      <th className="px-4 py-3 text-right font-semibold text-brand-dark dark:text-brand-cream">Rate</th>
                      <th className="px-4 py-3 font-semibold text-brand-dark dark:text-brand-cream">Status</th>
                      <th className="px-4 py-3 font-semibold text-brand-dark dark:text-brand-cream">Transaction Date</th>
                      <th className="px-4 py-3 font-semibold text-brand-dark dark:text-brand-cream">Paid Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction: RoyaltyTransaction) => (
                      <TransactionRow key={transaction.id} transaction={transaction} />
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-brand-border dark:border-earth-700 flex items-center justify-between">
                  <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                    Page {transactionPage + 1} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setTransactionPage(Math.max(0, transactionPage - 1))}
                      disabled={transactionPage === 0}
                      className="px-3 py-1 text-sm rounded border border-brand-border dark:border-earth-700 disabled:opacity-50 hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setTransactionPage(Math.min(totalPages - 1, transactionPage + 1))}
                      disabled={transactionPage === totalPages - 1}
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
              <AlertCircle className="w-10 h-10 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
              <p className="text-brand-dark/60 dark:text-brand-cream/70">No transactions yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
