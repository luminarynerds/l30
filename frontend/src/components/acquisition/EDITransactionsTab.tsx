/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from "react"
import FocusTrap from 'focus-trap-react'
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
import { useTranslation} from '@/i18n'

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
      return "bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-400"
    case "pending":
    case "retry":
      return "bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400"
    case "failed":
      return "bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900/30 dark:text-status-danger-400"
    case "acknowledged":
      return "bg-earth-100 text-lsc-rose dark:bg-earth-800/30 dark:text-lsc-rose-light"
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
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToLoadTransactions'))
    } finally {
      setTableLoading(false)
    }
  }, [token, page, messageType, statusFilter, direction, t])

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
      toast.success(t('toast.acquisition.processedFilesprocessedFilesFromVendorsprocessed', { filesprocessed: result.files_processed, vendorsprocessed: result.vendors_processed, transactionscreated: result.transactions_created }))
      if (result.errors.length > 0) {
        toast.error(t('toast.acquisition.lengthErrorsDuringProcessing', { length: result.errors.length }))
      }
      loadTransactions()
      loadStats()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToProcessInboundMessages'))
    } finally {
      setProcessingInbound(false)
    }
  }

  const handleRetry = async (transactionId: number) => {
    setRetryingId(transactionId)
    try {
      const result = await retryEDITransaction(transactionId)
      if (result.success) {
        toast.success(result.message || t('toast.acquisition.transactionQueuedForRetry'))
      } else {
        toast.error(result.error || t('toast.acquisition.retryFailed'))
      }
      loadTransactions()
      loadStats()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToRetryTransaction'))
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
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToLoadTransactionDetails'))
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
        <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-4">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Transactions</p>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mt-1">
            {statsLoading ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              stats?.total_transactions ?? 0
            )}
          </p>
        </div>
        <div className="bg-status-success-50 dark:bg-status-success-900/20 rounded-xl p-4">
          <p className="text-sm text-status-success-600 dark:text-status-success-400">Success Rate</p>
          <p className="text-2xl font-bold text-status-success-700 dark:text-status-success-300 mt-1">
            {statsLoading ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              `${successRate}%`
            )}
          </p>
        </div>
        <div className="bg-status-warning-50 dark:bg-status-warning-900/20 rounded-xl p-4">
          <p className="text-sm text-status-warning-600 dark:text-status-warning-400">Pending</p>
          <p className="text-2xl font-bold text-status-warning-700 dark:text-status-warning-300 mt-1">
            {statsLoading ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              stats?.pending_transactions ?? 0
            )}
          </p>
        </div>
        <div className="bg-status-danger-50 dark:bg-status-danger-900/20 rounded-xl p-4">
          <p className="text-sm text-status-danger-600 dark:text-status-danger-400">Failed</p>
          <p className="text-2xl font-bold text-status-danger-700 dark:text-status-danger-300 mt-1">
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
        <Filter aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" />

        <select
          value={messageType}
          onChange={(e) => setMessageType(e.target.value)}
          aria-label={t('components.acquisition.eDITransactionsTab.filterByMessageType')}
          className="px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm"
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
          aria-label={t('aria.acquisition.filterByStatus')}
          className="px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm"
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
          aria-label={t('aria.acquisition.filterByDirection')}
          className="px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm"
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
          className="flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
        </div>
      ) : transactions.length === 0 ? (
        <div className="text-center py-12">
          <RefreshCw
            aria-hidden="true"
            className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4"
          />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
            No EDI transactions found
          </p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 mt-1">
            Transactions will appear here once EDI orders are sent or inbound messages are processed.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-lsc-border dark:border-earth-700 rounded-xl">
            <table className="w-full">
              <thead className="bg-lsc-cream dark:bg-lsc-brown/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Vendor
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    PO#
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Direction
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/30"
                  >
                    <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">
                      {formatDate(tx.created_at)}
                    </td>
                    <td className="px-4 py-3 text-sm text-lsc-dark dark:text-lsc-cream">
                      {tx.vendor_name || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                      {tx.po_number || "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 text-xs font-medium rounded bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/80 dark:text-lsc-cream/80 uppercase">
                        {tx.message_type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {tx.direction === "outbound" ? (
                          <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-earth-600" />
                        ) : (
                          <ArrowDownLeft aria-hidden="true" className="w-3.5 h-3.5 text-status-success-500" />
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 border border-lsc-border dark:border-earth-700 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown"
                          aria-label={`View transaction ${tx.id}`}
                        >
                          <Eye aria-hidden="true" className="w-3.5 h-3.5" />
                          View
                        </button>
                        {tx.status === "failed" && (
                          <button
                            onClick={() => handleRetry(tx.id)}
                            disabled={retryingId === tx.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-lsc-rose border border-lsc-rose/30 rounded-xl hover:bg-lsc-rose/10 disabled:opacity-50 disabled:cursor-not-allowed"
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
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                Showing {(page - 1) * PER_PAGE + 1}-{Math.min(page * PER_PAGE, total)} of {total}{" "}
                transactions
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm rounded-xl border border-lsc-border dark:border-earth-700 disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  aria-label={t('aria.account.previousPage')}
                >
                  Previous
                </button>
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream px-2">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-sm rounded-xl border border-lsc-border dark:border-earth-700 disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  aria-label={t('aria.account.nextPage')}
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
        <FocusTrap active={!!(detailTransaction || detailLoading)} focusTrapOptions={{ escapeDeactivates: true }}>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('aria.acquisition.transactionDetails')}
        >
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
          <div className="absolute inset-0 bg-black/40" onClick={closeDetail} />
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg">
            {detailLoading && !detailTransaction ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
              </div>
            ) : detailTransaction ? (
              <>
                {/* Modal Header */}
                <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 px-6 py-4 flex items-center justify-between z-10">
                  <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                    Transaction #{detailTransaction.id}
                  </h2>
                  <button
                    onClick={closeDetail}
                    className="p-2 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream rounded-xl"
                    aria-label={t('aria.acquisition.closeDetails')}
                  >
                    &times;
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-6 space-y-6">
                  {/* Transaction Fields */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Status</p>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 text-xs font-medium rounded capitalize ${getStatusBadgeClasses(detailTransaction.status)}`}
                      >
                        {detailTransaction.status}
                      </span>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Direction</p>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream capitalize mt-1 flex items-center gap-1">
                        {detailTransaction.direction === "outbound" ? (
                          <ArrowUpRight aria-hidden="true" className="w-4 h-4 text-earth-600" />
                        ) : (
                          <ArrowDownLeft aria-hidden="true" className="w-4 h-4 text-status-success-500" />
                        )}
                        {detailTransaction.direction}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Message Type</p>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream uppercase mt-1">
                        {detailTransaction.message_type}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Vendor</p>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-1">
                        {detailTransaction.vendor_name || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">PO Number</p>
                      <p className="font-mono text-lsc-dark dark:text-lsc-cream mt-1">
                        {detailTransaction.po_number || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Interchange Control #</p>
                      <p className="font-mono text-lsc-dark dark:text-lsc-cream mt-1">
                        {detailTransaction.interchange_control_number || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Message Reference #</p>
                      <p className="font-mono text-lsc-dark dark:text-lsc-cream mt-1">
                        {detailTransaction.message_reference_number || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Filename</p>
                      <p className="font-mono text-lsc-dark dark:text-lsc-cream mt-1 truncate" title={detailTransaction.filename || "-"}>
                        {detailTransaction.filename || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Created</p>
                      <p className="text-lsc-dark dark:text-lsc-cream mt-1">
                        {formatDate(detailTransaction.created_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Sent</p>
                      <p className="text-lsc-dark dark:text-lsc-cream mt-1">
                        {formatDate(detailTransaction.sent_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Received</p>
                      <p className="text-lsc-dark dark:text-lsc-cream mt-1">
                        {formatDate(detailTransaction.received_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Processed</p>
                      <p className="text-lsc-dark dark:text-lsc-cream mt-1">
                        {formatDate(detailTransaction.processed_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Retry Count</p>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-1">
                        {detailTransaction.retry_count}
                      </p>
                    </div>
                    {detailTransaction.next_retry_at && (
                      <div>
                        <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Next Retry</p>
                        <p className="text-lsc-dark dark:text-lsc-cream mt-1">
                          {formatDate(detailTransaction.next_retry_at)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Last Error */}
                  {detailTransaction.last_error && (
                    <div>
                      <p className="text-sm font-medium text-status-danger-600 dark:text-status-danger-400 mb-1">
                        Last Error
                      </p>
                      <p className="text-sm bg-status-danger-50 dark:bg-status-danger-900/20 text-status-danger-700 dark:text-status-danger-300 p-3 rounded-xl">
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
                              ? "bg-lsc-rose text-white"
                              : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80"
                          }`}
                        >
                          Parsed Data
                        </button>
                        <button
                          onClick={() => setDetailView("raw")}
                          className={`px-3 py-1.5 text-sm font-medium rounded-xl ${
                            detailView === "raw"
                              ? "bg-lsc-rose text-white"
                              : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80"
                          }`}
                        >
                          Raw Message
                        </button>
                      </div>

                      {detailView === "parsed" ? (
                        <div className="bg-lsc-cream dark:bg-lsc-brown rounded-xl p-4 overflow-x-auto">
                          <pre className="text-xs text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-pre-wrap font-mono">
                            {detailTransaction.parsed_data
                              ? JSON.stringify(detailTransaction.parsed_data, null, 2)
                              : "No parsed data available"}
                          </pre>
                        </div>
                      ) : (
                        <div className="bg-earth-100 dark:bg-earth-900 rounded-xl p-4 overflow-x-auto">
                          <pre className="text-xs text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-pre-wrap font-mono">
                            {detailTransaction.raw_message || "No raw message available"}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Modal Actions */}
                  <div className="flex items-center justify-end gap-3 border-t border-lsc-border dark:border-earth-700 pt-4">
                    {detailTransaction.status === "failed" && (
                      <button
                        onClick={() => {
                          handleRetry(detailTransaction.id)
                          closeDetail()
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl text-sm font-medium"
                      >
                        <RotateCcw aria-hidden="true" className="w-4 h-4" />
                        Retry Transaction
                      </button>
                    )}
                    <button
                      onClick={closeDetail}
                      className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl text-sm font-medium"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
        </FocusTrap>
      )}
    </div>
  )
}
