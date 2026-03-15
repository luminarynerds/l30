import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { DollarSign, CreditCard, ArrowUpRight, Loader2, Send, Download, FileText, Printer } from 'lucide-react'
import toast from 'react-hot-toast'
import { StaffLayout } from '../components/staff/StaffLayout';
import ConfirmDialog from '@/components/ConfirmDialog'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'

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

interface Transaction {
  id: number
  author_id: number
  pen_name: string
  amount: number
  transaction_type: string
  status: string
  created_at: string
}

async function downloadExport(endpoint: string, filename: string) {
  const response = await fetch(`${API_BASE}/indie/admin/financials/export/${endpoint}`, { credentials: 'include' })
  if (!response.ok) throw new Error('Export failed')
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function AdminIndieFinancialsPage() {
  const queryClient = useQueryClient()
  const [txPage, setTxPage] = useState(1)
  const [showPayoutConfirm, setShowPayoutConfirm] = useState(false)

  const { data: stats, isLoading: statsLoading } = useQuery<FinancialStats>({
    queryKey: ['indie-financial-stats'],
    queryFn: () => api.get(`${API_BASE}/indie/admin/financials/stats`),
    staleTime: 60_000,
  })

  const { data: queue } = useQuery<{ queue: PayoutQueueItem[]; total: number }>({
    queryKey: ['indie-payout-queue'],
    queryFn: () => api.get(`${API_BASE}/indie/admin/financials/payout-queue`),
    staleTime: 30_000,
  })

  const { data: txData, isLoading: txLoading } = useQuery<{ transactions: Transaction[]; total: number }>({
    queryKey: ['indie-transactions', txPage],
    queryFn: () => api.get(`${API_BASE}/indie/admin/financials/transactions?page=${txPage}&page_size=15`),
    staleTime: 30_000,
  })

  const batchPayoutMutation = useMutation({
    mutationFn: () => api.post(`${API_BASE}/indie/stripe/batch-payout`),
    onSuccess: () => {
      toast.success('Batch payout initiated')
      queryClient.invalidateQueries({ queryKey: ['indie-payout-queue'] })
      queryClient.invalidateQueries({ queryKey: ['indie-financial-stats'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Payout failed')
    },
  })

  const fmt = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const statCards = [
    { label: 'Total Revenue', value: fmt(stats?.total_revenue ?? 0), icon: DollarSign },
    { label: 'Paid Out', value: fmt(stats?.total_paid_out ?? 0), icon: ArrowUpRight },
    { label: 'Pending', value: fmt(stats?.pending_payouts ?? 0), icon: CreditCard },
    { label: 'Platform Earnings', value: fmt(stats?.platform_earnings ?? 0), icon: DollarSign },
  ]

  const txPages = txData ? Math.ceil(txData.total / 15) : 0

  const handleCsvExport = async () => {
    try {
      const d = new Date().toISOString().slice(0, 10)
      await downloadExport('csv', `indie-transactions-${d}.csv`)
      toast.success('Transactions exported')
    } catch { toast.error('Export failed') }
  }

  const handleSummaryExport = async () => {
    try {
      const d = new Date().toISOString().slice(0, 10)
      await downloadExport('summary-csv', `indie-author-summary-${d}.csv`)
      toast.success('Summary exported')
    } catch { toast.error('Export failed') }
  }

  const handlePrintReport = () => {
    window.open(`${API_BASE}/indie/admin/financials/export/pdf`, '_blank')
  }

  return (
    <StaffLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
            <DollarSign className="h-6 w-6" /> Indie Financials
          </h1>
          <button
            onClick={() => setShowPayoutConfirm(true)}
            disabled={batchPayoutMutation.isPending || !queue?.queue.length}
            className="flex items-center gap-2 px-4 py-2 bg-sage-600 text-white rounded-md hover:bg-sage-700 disabled:opacity-50 text-sm"
          >
            <Send className="h-4 w-4" />
            {batchPayoutMutation.isPending ? 'Processing...' : 'Run Batch Payout'}
          </button>
        </div>

        {statsLoading ? (
          <div className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-400" /></div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {statCards.map((s) => (
              <div key={s.label} className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
                <div className="flex items-center gap-2 text-sm text-earth-500 dark:text-earth-400">
                  <s.icon className="h-4 w-4" /> {s.label}
                </div>
                <div className="text-xl font-bold text-lsc-header dark:text-earth-50 mt-1">{s.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Export Buttons */}
        <div className="flex flex-wrap gap-3">
          <button onClick={handleCsvExport}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-earth-800 border border-earth-300 dark:border-earth-600 rounded-md hover:bg-earth-50 dark:hover:bg-earth-750 text-sm text-earth-700 dark:text-earth-300">
            <Download className="h-4 w-4" /> Export Transactions CSV
          </button>
          <button onClick={handleSummaryExport}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-earth-800 border border-earth-300 dark:border-earth-600 rounded-md hover:bg-earth-50 dark:hover:bg-earth-750 text-sm text-earth-700 dark:text-earth-300">
            <FileText className="h-4 w-4" /> Author Summary CSV
          </button>
          <button onClick={handlePrintReport}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-earth-800 border border-earth-300 dark:border-earth-600 rounded-md hover:bg-earth-50 dark:hover:bg-earth-750 text-sm text-earth-700 dark:text-earth-300">
            <Printer className="h-4 w-4" /> Print Report
          </button>
        </div>

        {/* Payout Queue */}
        {queue && queue.queue.length > 0 && (
          <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
            <div className="px-4 py-3 border-b border-earth-200 dark:border-earth-700">
              <h2 className="font-semibold text-earth-900 dark:text-earth-100">Payout Queue ({queue.total})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-earth-50 dark:bg-earth-750 text-earth-600 dark:text-earth-400">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium">Author</th>
                    <th className="text-right px-4 py-2 font-medium">Balance</th>
                    <th className="text-center px-4 py-2 font-medium">Stripe</th>
                    <th className="text-right px-4 py-2 font-medium">Last Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                  {queue.queue.map((q) => (
                    <tr key={q.author_id} className="hover:bg-earth-50 dark:hover:bg-earth-750">
                      <td className="px-4 py-2 text-earth-900 dark:text-earth-100">{q.pen_name}</td>
                      <td className="px-4 py-2 text-right font-medium text-sage-600">{fmt(q.available_balance)}</td>
                      <td className="px-4 py-2 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${q.stripe_connected ? 'bg-sage-100 text-sage-700 dark:bg-sage-900/30 dark:text-sage-300' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'}`}>
                          {q.stripe_connected ? 'Connected' : 'Not Connected'}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right text-earth-500">
                        {q.last_payout ? new Date(q.last_payout).toLocaleDateString() : 'Never'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Transactions */}
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
          <div className="px-4 py-3 border-b border-earth-200 dark:border-earth-700">
            <h2 className="font-semibold text-earth-900 dark:text-earth-100">Recent Transactions</h2>
          </div>
          {txLoading ? (
            <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-earth-400" /></div>
          ) : !txData?.transactions.length ? (
            <div className="text-center py-8 text-earth-500 text-sm">No transactions yet</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-earth-50 dark:bg-earth-750 text-earth-600 dark:text-earth-400">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium">Author</th>
                      <th className="text-right px-4 py-2 font-medium">Amount</th>
                      <th className="text-left px-4 py-2 font-medium">Type</th>
                      <th className="text-left px-4 py-2 font-medium">Status</th>
                      <th className="text-right px-4 py-2 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                    {txData.transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-earth-50 dark:hover:bg-earth-750">
                        <td className="px-4 py-2 text-earth-900 dark:text-earth-100">{tx.pen_name}</td>
                        <td className="px-4 py-2 text-right font-medium">{fmt(tx.amount)}</td>
                        <td className="px-4 py-2 text-earth-500">{tx.transaction_type}</td>
                        <td className="px-4 py-2">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            tx.status === 'completed' ? 'bg-sage-100 text-sage-700' :
                            tx.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                            'bg-earth-100 text-earth-600 dark:text-earth-200'
                          }`}>{tx.status}</span>
                        </td>
                        <td className="px-4 py-2 text-right text-earth-500">{new Date(tx.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {txPages > 1 && (
                <div className="flex justify-between items-center px-4 py-3 border-t border-earth-200 dark:border-earth-700">
                  <button onClick={() => setTxPage((p) => Math.max(1, p - 1))} disabled={txPage === 1}
                    className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">Previous</button>
                  <span className="text-sm text-earth-500">Page {txPage} of {txPages}</span>
                  <button onClick={() => setTxPage((p) => Math.min(txPages, p + 1))} disabled={txPage === txPages}
                    className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">Next</button>
                </div>
              )}
            </>
          )}
      </div>
      </div>

      <ConfirmDialog
        isOpen={showPayoutConfirm}
        title="Run Batch Payout?"
        message="This will process payouts to all eligible authors. This action cannot be undone."
        confirmText="Confirm Payout"
        cancelText="Cancel"
        confirmVariant="warning"
        loading={batchPayoutMutation.isPending}
        onConfirm={() => {
          batchPayoutMutation.mutate()
          setShowPayoutConfirm(false)
        }}
        onCancel={() => setShowPayoutConfirm(false)}
      />
    </StaffLayout>
  )
}
