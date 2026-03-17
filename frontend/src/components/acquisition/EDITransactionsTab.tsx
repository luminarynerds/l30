import { useState, useEffect, useCallback } from "react"
import {
  Loader2,
  RefreshCw,
  Eye,
  RotateCcw,
  ArrowUpRight,
  ArrowDownLeft,
  Filter,
} from "lucide-react"
import toast from "react-hot-toast"
import {
  getEDITransactions,
  getEDITransaction,
  retryEDITransaction,
  processInboundMessages,
  getEDIStatistics,
  type EDITransaction,
  type EDITransactionDetail,
  type EDIStatistics,
  type EDIMessageType,
  type EDITransactionStatus,
} from "@/api/domains/admin/edi-api"
import { useTranslation } from '@/i18n'

interface EDITransactionsTabProps {
  token: string
}

const MESSAGE_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All Types" },
  { value: "orders", label: "ORDERS" },
  { value: "ordrsp", label: "ORDRSP" },
  { value: "desadv", label: "DESADV" },
  { value: "invoic", label: "INVOIC" },
]

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All Status" },
  { value: "pending", label: "Pending" },
  { value: "sent", label: "Sent" },
  { value: "acknowledged", label: "Acknowledged" },
  { value: "processed", label: "Processed" },
  { value: "failed", label: "Failed" },
  { value: "retry", label: "Retry" },
]

const DIRECTION_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All Directions" },
  { value: "outbound", label: "Outbound" },
  { value: "inbound", label: "Inbound" },
]

const PER_PAGE = 20

function formatDate(dateString: string | null): string {
  if (!dateString) return "-"
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function getStatusBadgeClasses(status: EDITransactionStatus): string {
  switch (status) {
    case "processed":
    case "sent":
      return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
    case "pending":
    case "retry":
      return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
    case "failed":
      return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
    case "acknowledged":
      return "bg-earth-100 text-brand-accent dark:bg-earth-800/30 dark:text-brand-accent-light"
    default:
      return "bg-earth-100 text-earth-700 dark:bg-earth-700 dark:text-earth-200"
  }
}

export default function EDITransactionsTab({ token }: EDITransactionsTabProps) {
  const { t } = useTranslation()
  // Stats
  const [stats, setStats] = useState<EDIStatistics | null>(null)
  const [statsLoading, setStatsLoading] = useState(false)

  // Filters
  const [messageType, setMessageType] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [direction, setDirection] = useState("")

  // Table
  const [transactions, setTransactions] = useState<EDITransaction[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [tableLoading, setTableLoading] = useState(false)

  // Detail modal
  const [detailTransaction, setDetailTransaction] = useState<EDITransactionDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailView, setDetailView] = useState<"parsed" | "raw">("parsed")

  // Action loading states
  const [processingInbound, setProcessingInbound] = useState(false)
  const [retryingId, setRetryingId] = useState<number | null>(null)

  const totalPages = Math.ceil(total / PER_PAGE)

  const loadStats = useCallback(async () => {
    if (!token) return
    setStatsLoading(true)
    try {
      const data = await getEDIStatistics()
      setStats(data)
    } catch {
      // Stats are non-critical; fail silently
    } finally {
      setStatsLoading(false)
    }
  }, [token])

  const loadTransactions = useCallback(async () => {
    if (!token) return
    setTableLoading(true)
    try {
      const params: Record<string, unknown> = {
        page,
        per_page: PER_PAGE,
      }
      if (messageType) params.message_type = messageType as EDIMessageType
      if (statusFilter) params.status = statusFilter as EDITransactionStatus
      if (direction) params.direction = direction as "outbound" | "inbound"

      const data = await getEDITransactions(params as Parameters<typeof getEDITransactions>[0])
      setTransactions(data.items)
      setTotal(data.total)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load transactions")
    } finally {
      setTableLoading(false)
    }
  }, [token, page, messageType, statusFilter, direction])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    loadTransactions()
  }, [loadTransactions])

  // Reset page when filters change
  useEffect(() => {
    setPage(1)
  }, [messageType, statusFilter, direction])

  const handleProcessInbound = async () => {
    setProcessingInbound(true)
    try {
      const result = await processInboundMessages()
      toast.success(
        `Processed ${result.files_processed} file(s) from ${result.vendors_processed} vendor(s). ${result.transactions_created} transaction(s) created.`
      )
      if (result.errors.length > 0) {
        toast.error(`${result.errors.length} error(s) during processing`)
      }
      loadTransactions()
      loadStats()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to process inbound messages")
    } finally {
      setProcessingInbound(false)
    }
  }

  const handleRetry = async (transactionId: number) => {
    setRetryingId(transactionId)
    try {
      const result = await retryEDITransaction(transactionId)
      if (result.success) {
        toast.success(result.message || "Transaction queued for retry")
      } else {
        toast.error(result.error || "Retry failed")
      }
      loadTransactions()
      loadStats()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to retry transaction")
    } finally {
      setRetryingId(null)
    }
  }

  const handleViewDetail = async (transactionId: number) => {
    setDetailLoading(true)
    setDetailView("parsed")
    try {
      const data = await getEDITransaction(transactionId)
      setDetailTransaction(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load transaction details")
    } finally {
      setDetailLoading(false)
    }
  }

  const closeDetail = () => {
    setDetailTransaction(null)
  }

  const successRate =
    stats && stats.total_transactions > 0
      ? ((stats.successful_transactions / stats.total_transactions) * 100).toFixed(1)
      : "0.0"

  return (
    <div className="space-y-6">
      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl p-4">
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Total Transactions</p>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream mt-1">
            {statsLoading ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              stats?.total_transactions ?? 0
            )}
          </p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4">
          <p className="text-sm text-green-600 dark:text-green-400">Success Rate</p>
          <p className="text-2xl font-bold text-green-700 dark:text-green-300 mt-1">
            {statsLoading ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              `${successRate}%`
            )}
          </p>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4">
          <p className="text-sm text-amber-600 dark:text-amber-400">Pending</p>
          <p className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">
            {statsLoading ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              stats?.pending_transactions ?? 0
            )}
          </p>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4">
          <p className="text-sm text-red-600 dark:text-red-400">Failed</p>
          <p className="text-2xl font-bold text-red-700 dark:text-red-300 mt-1">
            {statsLoading ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              stats?.failed_transactions ?? 0
            )}
          </p>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-3">
        <Filter aria-hidden="true" className="w-4 h-4 text-brand-dark/50 dark:text-brand-cream/50" />

        <select
          value={messageType}
          onChange={(e) => setMessageType(e.target.value)}
          aria-label={t('components.acquisition.eDITransactionsTab.filterByMessageType')}
          className="px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm"
        >
          {MESSAGE_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
          aria-label="Filter by direction"
          className="px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm"
        >
          {DIRECTION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="flex-1" />

        <button
          onClick={handleProcessInbound}
          disabled={processingInbound}
          className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processingInbound ? (
            <Loader2 aria-hidden="true" className="w-4 h-4 motion-safe:animate-spin" />
          ) : (
            <RefreshCw aria-hidden="true" className="w-4 h-4" />
          )}
          Process Inbound
        </button>
      </div>

      {/* Transactions Table */}
      {tableLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : transactions.length === 0 ? (
        <div className="text-center py-12">
          <RefreshCw
            aria-hidden="true"
            className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4"
          />
          <p className="text-brand-dark/70 dark:text-brand-cream/80 font-medium">
            No EDI transactions found
          </p>
          <p className="text-sm text-brand-dark/50 dark:text-brand-cream/50 mt-1">
            Transactions will appear here once EDI orders are sent or inbound messages are processed.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-brand-border dark:border-earth-700 rounded-xl">
            <table className="w-full">
              <thead className="bg-brand-cream dark:bg-brand-surface/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Vendor
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    PO#
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Direction
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/30"
                  >
                    <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80 whitespace-nowrap">
                      {formatDate(tx.created_at)}
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark dark:text-brand-cream">
                      {tx.vendor_name || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-brand-dark/70 dark:text-brand-cream/80">
                      {tx.po_number || "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 text-xs font-medium rounded bg-brand-cream dark:bg-brand-surface text-brand-dark/80 dark:text-brand-cream/80 uppercase">
                        {tx.message_type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                        {tx.direction === "outbound" ? (
                          <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-earth-500" />
                        ) : (
                          <ArrowDownLeft aria-hidden="true" className="w-3.5 h-3.5 text-green-500" />
                        )}
                        <span className="capitalize">{tx.direction}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-xs font-medium rounded capitalize ${getStatusBadgeClasses(tx.status)}`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleViewDetail(tx.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-brand-dark/70 dark:text-brand-cream/80 border border-brand-border dark:border-earth-700 rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface"
                          aria-label={`View transaction ${tx.id}`}
                        >
                          <Eye aria-hidden="true" className="w-3.5 h-3.5" />
                          View
                        </button>
                        {tx.status === "failed" && (
                          <button
                            onClick={() => handleRetry(tx.id)}
                            disabled={retryingId === tx.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-brand-accent border border-brand-accent/30 rounded-xl hover:bg-brand-accent/10 disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label={`Retry transaction ${tx.id}`}
                          >
                            {retryingId === tx.id ? (
                              <Loader2 aria-hidden="true" className="w-3.5 h-3.5 motion-safe:animate-spin" />
                            ) : (
                              <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
                            )}
                            Retry
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
                Showing {(page - 1) * PER_PAGE + 1}-{Math.min(page * PER_PAGE, total)} of {total}{" "}
                transactions
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm rounded-xl border border-brand-border dark:border-earth-700 disabled:opacity-30 hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark dark:text-brand-cream"
                  aria-label="Previous page"
                >
                  Previous
                </button>
                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream px-2">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-sm rounded-xl border border-brand-border dark:border-earth-700 disabled:opacity-30 hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark dark:text-brand-cream"
                  aria-label="Next page"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {(detailTransaction || detailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Transaction details"
        >
          <div className="absolute inset-0 bg-black/40" onClick={closeDetail} />
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl">
            {detailLoading && !detailTransaction ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
              </div>
            ) : detailTransaction ? (
              <>
                {/* Modal Header */}
                <div className="sticky top-0 bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700 px-6 py-4 flex items-center justify-between z-10">
                  <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream">
                    Transaction #{detailTransaction.id}
                  </h2>
                  <button
                    onClick={closeDetail}
                    className="p-2 text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream rounded-xl"
                    aria-label="Close details"
                  >
                    &times;
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-6 space-y-6">
                  {/* Transaction Fields */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Status</p>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 text-xs font-medium rounded capitalize ${getStatusBadgeClasses(detailTransaction.status)}`}
                      >
                        {detailTransaction.status}
                      </span>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Direction</p>
                      <p className="font-medium text-brand-dark dark:text-brand-cream capitalize mt-1 flex items-center gap-1">
                        {detailTransaction.direction === "outbound" ? (
                          <ArrowUpRight aria-hidden="true" className="w-4 h-4 text-earth-500" />
                        ) : (
                          <ArrowDownLeft aria-hidden="true" className="w-4 h-4 text-green-500" />
                        )}
                        {detailTransaction.direction}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Message Type</p>
                      <p className="font-medium text-brand-dark dark:text-brand-cream uppercase mt-1">
                        {detailTransaction.message_type}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Vendor</p>
                      <p className="font-medium text-brand-dark dark:text-brand-cream mt-1">
                        {detailTransaction.vendor_name || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">PO Number</p>
                      <p className="font-mono text-brand-dark dark:text-brand-cream mt-1">
                        {detailTransaction.po_number || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Interchange Control #</p>
                      <p className="font-mono text-brand-dark dark:text-brand-cream mt-1">
                        {detailTransaction.interchange_control_number || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Message Reference #</p>
                      <p className="font-mono text-brand-dark dark:text-brand-cream mt-1">
                        {detailTransaction.message_reference_number || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Filename</p>
                      <p className="font-mono text-brand-dark dark:text-brand-cream mt-1 truncate">
                        {detailTransaction.filename || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Created</p>
                      <p className="text-brand-dark dark:text-brand-cream mt-1">
                        {formatDate(detailTransaction.created_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Sent</p>
                      <p className="text-brand-dark dark:text-brand-cream mt-1">
                        {formatDate(detailTransaction.sent_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Received</p>
                      <p className="text-brand-dark dark:text-brand-cream mt-1">
                        {formatDate(detailTransaction.received_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Processed</p>
                      <p className="text-brand-dark dark:text-brand-cream mt-1">
                        {formatDate(detailTransaction.processed_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-brand-dark/50 dark:text-brand-cream/50">Retry Count</p>
                      <p className="font-medium text-brand-dark dark:text-brand-cream mt-1">
                        {detailTransaction.retry_count}
                      </p>
                    </div>
                    {detailTransaction.next_retry_at && (
                      <div>
                        <p className="text-brand-dark/50 dark:text-brand-cream/50">Next Retry</p>
                        <p className="text-brand-dark dark:text-brand-cream mt-1">
                          {formatDate(detailTransaction.next_retry_at)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Last Error */}
                  {detailTransaction.last_error && (
                    <div>
                      <p className="text-sm font-medium text-red-600 dark:text-red-400 mb-1">
                        Last Error
                      </p>
                      <p className="text-sm bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 p-3 rounded-xl">
                        {detailTransaction.last_error}
                      </p>
                    </div>
                  )}

                  {/* Data Toggle */}
                  {(detailTransaction.parsed_data || detailTransaction.raw_message) && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <button
                          onClick={() => setDetailView("parsed")}
                          className={`px-3 py-1.5 text-sm font-medium rounded-xl ${
                            detailView === "parsed"
                              ? "bg-brand-accent text-white"
                              : "bg-brand-cream dark:bg-brand-surface text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream/80 dark:hover:bg-brand-surface/80"
                          }`}
                        >
                          Parsed Data
                        </button>
                        <button
                          onClick={() => setDetailView("raw")}
                          className={`px-3 py-1.5 text-sm font-medium rounded-xl ${
                            detailView === "raw"
                              ? "bg-brand-accent text-white"
                              : "bg-brand-cream dark:bg-brand-surface text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream/80 dark:hover:bg-brand-surface/80"
                          }`}
                        >
                          Raw Message
                        </button>
                      </div>

                      {detailView === "parsed" ? (
                        <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4 overflow-x-auto">
                          <pre className="text-xs text-brand-dark/80 dark:text-brand-cream/80 whitespace-pre-wrap font-mono">
                            {detailTransaction.parsed_data
                              ? JSON.stringify(detailTransaction.parsed_data, null, 2)
                              : "No parsed data available"}
                          </pre>
                        </div>
                      ) : (
                        <div className="bg-earth-100 dark:bg-earth-900 rounded-xl p-4 overflow-x-auto">
                          <pre className="text-xs text-brand-dark/80 dark:text-brand-cream/80 whitespace-pre-wrap font-mono">
                            {detailTransaction.raw_message || "No raw message available"}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Modal Actions */}
                  <div className="flex items-center justify-end gap-3 border-t border-brand-border dark:border-earth-700 pt-4">
                    {detailTransaction.status === "failed" && (
                      <button
                        onClick={() => {
                          handleRetry(detailTransaction.id)
                          closeDetail()
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl text-sm font-medium"
                      >
                        <RotateCcw aria-hidden="true" className="w-4 h-4" />
                        Retry Transaction
                      </button>
                    )}
                    <button
                      onClick={closeDetail}
                      className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl text-sm font-medium"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
