import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  DollarSign, TrendingUp, Users, CreditCard,
  Download, FileText, Loader2, ChevronLeft, ChevronRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { useTranslation, t} from '@/i18n'

interface FinancialStats {
  total_revenue: number
  total_paid_out: number
  pending_payouts: number
  platform_earnings: number
  authors_with_balance: number
  stripe_connected_authors: number
}

interface PayoutQueueItem {
  author_id: number
  pen_name: string
  available_balance: number
  stripe_connected: boolean
  last_payout: string | null
}

interface TransactionItem {
  id: number
  author_id: number
  pen_name: string
  amount: number
  transaction_type: string
  status: string
  created_at: string
}

interface TransactionListResponse {
  transactions: TransactionItem[]
  total: number
  page: number
  page_size: number
}

export default function AdminIndieFinancialsPage() {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { t: _t } = useTranslation()
  const [txPage, setTxPage] = useState(1)
  const pageSize = 20

  const { data: stats, isLoading: statsLoading } = useQuery<FinancialStats>({
    queryKey: ['indie-admin-financials-stats'],
    queryFn: () => api.get<FinancialStats>(`${API_BASE}/indie/admin/financials/stats`),
    staleTime: 2 * 60 * 1000,
  })

  const { data: payoutQueue, isLoading: payoutsLoading } = useQuery<{ queue: PayoutQueueItem[]; total: number }>({
    queryKey: ['indie-admin-payout-queue'],
    queryFn: () => api.get(`${API_BASE}/indie/admin/financials/payout-queue`),
    staleTime: 2 * 60 * 1000,
  })

  const { data: txData, isLoading: txLoading } = useQuery<TransactionListResponse>({
    queryKey: ['indie-admin-transactions', txPage],
    queryFn: () => api.get<TransactionListResponse>(`${API_BASE}/indie/admin/financials/transactions?page=${txPage}&page_size=${pageSize}`),
    staleTime: 60 * 1000,
  })

  const handleExportCSV = () => {
    window.open(`${API_BASE}/indie/admin/financials/export/csv`, '_blank', 'noopener,noreferrer')
    toast.success(t('toast.adminIndieFinancials.csvExportStarted'))
  }

  const handleExportSummary = () => {
    window.open(`${API_BASE}/indie/admin/financials/export/summary-csv`, '_blank', 'noopener,noreferrer')
    toast.success(t('toast.adminIndieFinancials.authorSummaryExportStarted'))
  }

  const handleExportPDF = () => {
    window.open(`${API_BASE}/indie/admin/financials/export/pdf`, '_blank', 'noopener,noreferrer')
  }

  const fmt = (n: number) => `$${n.toFixed(2)}`

  const statCards = [
    { label: 'Total Revenue', value: fmt(stats?.total_revenue ?? 0), icon: DollarSign },
    { label: 'Paid Out', value: fmt(stats?.total_paid_out ?? 0), icon: TrendingUp },
    { label: 'Pending Payouts', value: fmt(stats?.pending_payouts ?? 0), icon: CreditCard },
    { label: 'Platform Earnings', value: fmt(stats?.platform_earnings ?? 0), icon: DollarSign },
    { label: 'Authors with Balance', value: stats?.authors_with_balance ?? 0, icon: Users },
    { label: 'Stripe Connected', value: stats?.stripe_connected_authors ?? 0, icon: CreditCard },
  ]

  const totalTxPages = txData ? Math.ceil(txData.total / pageSize) : 1

  const statusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': case 'paid': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'failed': case 'cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      default: return 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300'
    }
  }

  return (
    <AdminShell title="Indie Financials">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
            <DollarSign className="h-6 w-6" /> Indie Financials
          </h1>
          <div className="flex items-center gap-2">
            <button onClick={handleExportCSV} className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-white dark:bg-earth-800 border border-earth-300 dark:border-earth-600 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700 text-earth-700 dark:text-earth-300 transition-colors">
              <Download className="h-4 w-4" /> Transactions CSV
            </button>
            <button onClick={handleExportSummary} className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-white dark:bg-earth-800 border border-earth-300 dark:border-earth-600 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700 text-earth-700 dark:text-earth-300 transition-colors">
              <Download className="h-4 w-4" /> Author Summary
            </button>
            <button onClick={handleExportPDF} className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-white dark:bg-earth-800 border border-earth-300 dark:border-earth-600 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700 text-earth-700 dark:text-earth-300 transition-colors">
              <FileText className="h-4 w-4" /> Report
            </button>
          </div>
        </div>

        {/* Stats */}
        {statsLoading ? (
          <div className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-600" /></div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {statCards.map((s) => (
              <div key={s.label} className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
                <div className="flex items-center gap-2 text-sm text-earth-600 dark:text-earth-400">
                  <s.icon className="h-4 w-4" /> {s.label}
                </div>
                <div className="text-2xl font-bold text-lsc-header dark:text-earth-50 mt-1">{s.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Payout Queue */}
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
          <div className="p-4 border-b border-earth-200 dark:border-earth-700">
            <h2 className="text-lg font-semibold text-lsc-header dark:text-earth-50">Payout Queue</h2>
            <p className="text-sm text-earth-600 dark:text-earth-400 mt-0.5">Authors with available balance ready for payout</p>
          </div>
          {payoutsLoading ? (
            <div className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-600" /></div>
          ) : !payoutQueue?.queue.length ? (
            <div className="text-center py-8 text-earth-600 dark:text-earth-400">No authors with pending balances</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-earth-200 dark:border-earth-700 text-left">
                    <th className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Author</th>
                    <th className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300 text-right">Balance</th>
                    <th className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Stripe</th>
                    <th className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Last Payout</th>
                  </tr>
                </thead>
                <tbody>
                  {payoutQueue.queue.map((item) => (
                    <tr key={item.author_id} className="border-b border-earth-100 dark:border-earth-700/50 hover:bg-earth-50 dark:hover:bg-earth-700/30">
                      <td className="px-4 py-3 text-lsc-header dark:text-earth-100 font-medium">{item.pen_name}</td>
                      <td className="px-4 py-3 text-right font-semibold text-lsc-header dark:text-earth-100">{fmt(item.available_balance)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${item.stripe_connected ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-400'}`}>
                          {item.stripe_connected ? 'Connected' : 'Not Connected'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-earth-600 dark:text-earth-400">
                        {item.last_payout ? new Date(item.last_payout).toLocaleDateString() : 'Never'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Transactions */}
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
          <div className="p-4 border-b border-earth-200 dark:border-earth-700 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-lsc-header dark:text-earth-50">Recent Transactions</h2>
              <p className="text-sm text-earth-600 dark:text-earth-400 mt-0.5">{txData?.total ?? 0} total transactions</p>
            </div>
            {totalTxPages > 1 && (
              <div className="flex items-center gap-2 text-sm">
                <button
                  onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                  disabled={txPage <= 1}
                  className="p-1 rounded hover:bg-earth-100 dark:hover:bg-earth-700 disabled:opacity-30 text-earth-600 dark:text-earth-300"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-earth-600 dark:text-earth-300">{txPage} / {totalTxPages}</span>
                <button
                  onClick={() => setTxPage((p) => Math.min(totalTxPages, p + 1))}
                  disabled={txPage >= totalTxPages}
                  className="p-1 rounded hover:bg-earth-100 dark:hover:bg-earth-700 disabled:opacity-30 text-earth-600 dark:text-earth-300"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
          {txLoading ? (
            <div className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-600" /></div>
          ) : !txData?.transactions.length ? (
            <div className="text-center py-8 text-earth-600 dark:text-earth-400">No transactions yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-earth-200 dark:border-earth-700 text-left">
                    <th className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Date</th>
                    <th className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Author</th>
                    <th className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Type</th>
                    <th className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300 text-right">Amount</th>
                    <th className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {txData.transactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-earth-100 dark:border-earth-700/50 hover:bg-earth-50 dark:hover:bg-earth-700/30">
                      <td className="px-4 py-3 text-earth-600 dark:text-earth-300">{new Date(tx.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-lsc-header dark:text-earth-100 font-medium">{tx.pen_name}</td>
                      <td className="px-4 py-3 text-earth-600 dark:text-earth-300 capitalize">{tx.transaction_type}</td>
                      <td className="px-4 py-3 text-right font-semibold text-lsc-header dark:text-earth-100">{fmt(tx.amount)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColor(tx.status)}`}>
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  )
}
