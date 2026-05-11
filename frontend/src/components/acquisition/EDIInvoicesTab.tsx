/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from "react"
import {
  Loader2,
  Eye,
  Check,
  AlertTriangle,
  FileText,
  X,
  DollarSign,
  RefreshCw,
} from "lucide-react"
import toast from "react-hot-toast"
import {
  getEDIInvoices,
  getEDIInvoice,
  reconcileInvoice,
  batchReconcileInvoices,
  approveInvoice,
  disputeInvoice,
  autoApproveInvoices,
  type EDIInvoice,
  type EDIInvoiceDetail,
  type EDIInvoiceStatus,
} from "@/api/domains/admin/edi-api"
import { useTranslation} from '@/i18n'
import FocusTrap from 'focus-trap-react'

interface EDIInvoicesTabProps {
  token: string
}

const formatMoney = (amount: number): string =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount
  )

const formatDate = (dateStr: string | null): string => {
  if (!dateStr) return "-"
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All Statuses" },
  { value: "pending", label: "Pending" },
  { value: "matched", label: "Matched" },
  { value: "partial_match", label: "Partial Match" },
  { value: "disputed", label: "Disputed" },
  { value: "approved", label: "Approved" },
  { value: "paid", label: "Paid" },
]

const STATUS_STYLES: Record<EDIInvoiceStatus, string> = {
  pending:
    "bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400",
  matched:
    "bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-400",
  partial_match:
    "bg-earth-100 text-lsc-rose dark:bg-earth-800/30 dark:text-lsc-rose-light",
  disputed: "bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900/30 dark:text-status-danger-400",
  approved:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  paid: "bg-lsc-cream text-lsc-dark/70 dark:bg-earth-700/30 dark:text-lsc-cream/70",
}

const statusLabel = (status: EDIInvoiceStatus): string =>
  status.replace("_", " ")

export default function EDIInvoicesTab({ token: _token }: EDIInvoicesTabProps) {
  const { t } = useTranslation()
  const [invoices, setInvoices] = useState<EDIInvoice[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const perPage = 20
  const [isLoading, setIsLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState("")

  // Detail modal
  const [detailInvoice, setDetailInvoice] = useState<EDIInvoiceDetail | null>(
    null
  )
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)

  // Dispute modal
  const [disputeTarget, setDisputeTarget] = useState<EDIInvoice | null>(null)
  const [disputeReason, setDisputeReason] = useState("")
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false)

  // Action loading states
  const [batchReconciling, setBatchReconciling] = useState(false)
  const [autoApproving, setAutoApproving] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null)

  const loadInvoices = useCallback(async () => {
    setIsLoading(true)
    try {
      const params: { status?: EDIInvoiceStatus; page: number; per_page: number } = {
        page,
        per_page: perPage,
      }
      if (statusFilter) {
        params.status = statusFilter as EDIInvoiceStatus
      }
      const data = await getEDIInvoices(params)
      setInvoices(data.items)
      setTotal(data.total)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.invoiceLoadFailed'))
    } finally {
      setIsLoading(false)
    }
  }, [page, perPage, statusFilter, t])

  useEffect(() => {
    loadInvoices()
  }, [loadInvoices])

  useEffect(() => {
    setPage(1)
  }, [statusFilter])

  // Summary computations
  const pendingCount = invoices.filter((i) => i.status === "pending").length
  const pendingAmount = invoices
    .filter((i) => i.status === "pending")
    .reduce((sum, i) => sum + i.total_amount, 0)
  const varianceCount = invoices.filter(
    (i) => i.status === "disputed" || i.status === "partial_match"
  ).length

  // Actions
  const handleReconcile = async (invoiceId: number) => {
    setActionLoadingId(invoiceId)
    try {
      await reconcileInvoice(invoiceId)
      toast.success(t('toast.invoiceReconciled'))
      loadInvoices()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToReconcileInvoice'))
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleApprove = async (invoiceId: number) => {
    setActionLoadingId(invoiceId)
    try {
      await approveInvoice(invoiceId)
      toast.success(t('toast.invoiceApproved'))
      loadInvoices()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToApproveInvoice'))
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleBatchReconcile = async () => {
    setBatchReconciling(true)
    try {
      const result = await batchReconcileInvoices()
      toast.success(t('toast.invoiceBatchReconciled', { total: result.total_processed, matched: result.matched, partial: result.partial_match, disputed: result.disputed }))
      loadInvoices()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.batchReconcileFailed'))
    } finally {
      setBatchReconciling(false)
    }
  }

  const handleAutoApprove = async () => {
    setAutoApproving(true)
    try {
      const result = await autoApproveInvoices()
      toast.success(t('toast.invoiceAutoApproved', { approved: result.approved, processed: result.processed }))
      loadInvoices()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.autoapproveFailed'))
    } finally {
      setAutoApproving(false)
    }
  }

  const handleViewDetail = async (invoiceId: number) => {
    setIsLoadingDetail(true)
    try {
      const detail = await getEDIInvoice(invoiceId)
      setDetailInvoice(detail)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.invoiceDetailLoadFailed'))
    } finally {
      setIsLoadingDetail(false)
    }
  }

  const handleOpenDispute = (invoice: EDIInvoice) => {
    setDisputeTarget(invoice)
    setDisputeReason("")
  }

  const handleSubmitDispute = async () => {
    if (!disputeTarget || !disputeReason.trim()) return
    setIsSubmittingDispute(true)
    try {
      await disputeInvoice(disputeTarget.id, disputeReason.trim())
      toast.success(t('toast.invoiceDisputed'))
      setDisputeTarget(null)
      setDisputeReason("")
      loadInvoices()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToDisputeInvoice'))
    } finally {
      setIsSubmittingDispute(false)
    }
  }

  const totalPages = Math.ceil(total / perPage)

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-status-warning-50 dark:bg-status-warning-900/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-status-warning-600 dark:text-status-warning-400">
            <FileText aria-hidden="true" className="w-4 h-4" />
            Pending
          </div>
          <p className="text-2xl font-bold text-status-warning-700 dark:text-status-warning-300 mt-1">
            {pendingCount}
          </p>
        </div>
        <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            <DollarSign aria-hidden="true" className="w-4 h-4" />
            Total Amount
          </div>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mt-1">
            {formatMoney(pendingAmount)}
          </p>
        </div>
        <div className="bg-status-danger-50 dark:bg-status-danger-900/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-status-danger-600 dark:text-status-danger-400">
            <AlertTriangle aria-hidden="true" className="w-4 h-4" />
            Variance Alerts
          </div>
          <p className="text-2xl font-bold text-status-danger-700 dark:text-status-danger-300 mt-1">
            {varianceCount}
          </p>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-3">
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

        <div className="flex-1" />

        <button
          onClick={handleBatchReconcile}
          disabled={batchReconciling}
          className="flex items-center gap-2 px-3 py-2 bg-lsc-cream hover:bg-lsc-cream/80 dark:bg-lsc-brown dark:hover:bg-lsc-brown/90 text-lsc-dark dark:text-earth-300 rounded-xl text-sm font-medium disabled:opacity-50"
        >
          {batchReconciling ? (
            <Loader2 aria-hidden="true" className="w-4 h-4 motion-safe:animate-spin" />
          ) : (
            <RefreshCw aria-hidden="true" className="w-4 h-4" />
          )}
          Batch Reconcile
        </button>

        <button
          onClick={handleAutoApprove}
          disabled={autoApproving}
          className="flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl font-medium disabled:opacity-50"
        >
          {autoApproving ? (
            <Loader2 aria-hidden="true" className="w-4 h-4 motion-safe:animate-spin" />
          ) : (
            <Check aria-hidden="true" className="w-4 h-4" />
          )}
          Auto-Approve
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
        </div>
      ) : invoices.length === 0 ? (
        <div className="text-center py-12">
          <FileText
            aria-hidden="true"
            className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4"
          />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
            No invoices found
          </p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/50 mt-1">
            EDI invoices will appear here once received from vendors.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-lsc-border dark:border-earth-700 rounded-xl">
            <table className="w-full">
              <thead className="bg-lsc-cream dark:bg-lsc-brown/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Invoice #
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Vendor
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    PO #
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Variance
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Match Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Date
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                {invoices.map((invoice) => {
                  const variance = invoice.variance_amount ?? 0
                  const hasVariance = variance > 0
                  return (
                    <tr
                      key={invoice.id}
                      className="hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/30"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                        {invoice.invoice_number}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {invoice.vendor_name || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                        {invoice.po_number || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-lsc-dark dark:text-lsc-cream">
                        {formatMoney(invoice.total_amount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right">
                        <span
                          className={
                            hasVariance
                              ? "text-status-danger-600 dark:text-status-danger-400 font-medium"
                              : "text-lsc-dark/70 dark:text-lsc-cream/50"
                          }
                        >
                          {hasVariance
                            ? formatMoney(variance)
                            : formatMoney(0)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full capitalize ${STATUS_STYLES[invoice.status] || ""}`}
                        >
                          {statusLabel(invoice.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">
                        {formatDate(invoice.invoice_date)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleReconcile(invoice.id)}
                            disabled={actionLoadingId === invoice.id}
                            title="Reconcile"
                            className="p-1.5 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/60 hover:text-lsc-rose disabled:opacity-50"
                          >
                            {actionLoadingId === invoice.id ? (
                              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                            ) : (
                              <RefreshCw className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => handleApprove(invoice.id)}
                            disabled={actionLoadingId === invoice.id}
                            title="Approve"
                            className="p-1.5 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/60 hover:text-status-success-600 disabled:opacity-50"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenDispute(invoice)}
                            title="Dispute"
                            className="p-1.5 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/60 hover:text-status-danger-600"
                          >
                            <AlertTriangle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleViewDetail(invoice.id)}
                            disabled={isLoadingDetail}
                            title="View Detail"
                            className="p-1.5 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/60 hover:text-lsc-rose disabled:opacity-50"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                Showing {(page - 1) * perPage + 1}-
                {Math.min(page * perPage, total)} of {total} invoices
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-xl border border-lsc-border dark:border-earth-700 disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-lsc-brown text-sm text-lsc-dark dark:text-lsc-cream"
                >
                  Previous
                </button>
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream px-2">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-xl border border-lsc-border dark:border-earth-700 disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-lsc-brown text-sm text-lsc-dark dark:text-lsc-cream"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {detailInvoice && (
                <FocusTrap active={true} focusTrapOptions={{ escapeDeactivates: false, allowOutsideClick: true, returnFocusOnDeactivate: true, fallbackFocus: () => document.body }}>
<div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('aria.acquisition.invoiceDetail')}
        >
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDetailInvoice(null)}
          />
          <div className="relative bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  Invoice {detailInvoice.invoice_number}
                </h2>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 mt-0.5">
                  {detailInvoice.vendor_name || "Unknown Vendor"} &middot;{" "}
                  {formatDate(detailInvoice.invoice_date)}
                  {detailInvoice.due_date &&
                    ` &middot; Due ${formatDate(detailInvoice.due_date)}`}
                </p>
              </div>
              <button
                onClick={() => setDetailInvoice(null)}
                className="p-2 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream rounded-xl"
                aria-label={t('aria.acquisition.closeDetail')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Invoice Summary */}
              <div>
                <h3 className="text-sm font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                  Invoice Summary
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-3">
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
                      Subtotal
                    </p>
                    <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mt-0.5">
                      {formatMoney(detailInvoice.subtotal ?? 0)}
                    </p>
                  </div>
                  <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-3">
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
                      Tax
                    </p>
                    <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mt-0.5">
                      {formatMoney(detailInvoice.tax_amount)}
                    </p>
                  </div>
                  <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-3">
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
                      Shipping
                    </p>
                    <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mt-0.5">
                      {formatMoney(detailInvoice.shipping_amount)}
                    </p>
                  </div>
                  <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-3">
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
                      Discount
                    </p>
                    <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mt-0.5">
                      -{formatMoney(detailInvoice.discount_amount)}
                    </p>
                  </div>
                  <div className="bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-xl p-3">
                    <p className="text-xs text-lsc-rose">Total</p>
                    <p className="text-sm font-bold text-lsc-rose mt-0.5">
                      {formatMoney(detailInvoice.total_amount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* PO Comparison */}
              {detailInvoice.po_number && (
                <div>
                  <h3 className="text-sm font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                    PO Comparison
                  </h3>
                  <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-4">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-lsc-dark/70 dark:text-lsc-cream/50">
                          PO Total
                        </p>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-0.5">
                          {detailInvoice.po_total != null
                            ? formatMoney(detailInvoice.po_total)
                            : "-"}
                        </p>
                      </div>
                      <div>
                        <p className="text-lsc-dark/70 dark:text-lsc-cream/50">
                          Invoice Total
                        </p>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-0.5">
                          {formatMoney(detailInvoice.total_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-lsc-dark/70 dark:text-lsc-cream/50">
                          Variance
                        </p>
                        <p
                          className={`font-medium mt-0.5 ${
                            (detailInvoice.variance_amount ?? 0) > 0
                              ? "text-status-danger-600 dark:text-status-danger-400"
                              : "text-status-success-600 dark:text-status-success-400"
                          }`}
                        >
                          {formatMoney(detailInvoice.variance_amount ?? 0)}
                        </p>
                      </div>
                    </div>
                    {detailInvoice.variance_reason && (
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-3 border-t border-lsc-border dark:border-earth-700 pt-3">
                        {detailInvoice.variance_reason}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Line Items */}
              {detailInvoice.line_items && detailInvoice.line_items.length > 0 && (
                <div>
                  <h3 className="text-sm font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                    Line Items ({detailInvoice.matched_line_items}/
                    {detailInvoice.total_line_items} matched)
                  </h3>
                  <div className="overflow-x-auto border border-lsc-border dark:border-earth-700 rounded-xl">
                    <table className="w-full">
                      <thead className="bg-lsc-cream dark:bg-lsc-brown/50">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Line #
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            ISBN
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Title
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Qty
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Unit Price
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Total
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Match
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {detailInvoice.line_items.map((item) => (
                          <tr
                            key={item.line_number}
                            className="hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/30"
                          >
                            <td className="px-3 py-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {item.line_number}
                            </td>
                            <td className="px-3 py-2 text-sm font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                              {item.isbn || "-"}
                            </td>
                            <td className="px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream max-w-xs truncate" title={item.title || "-"}>
                              {item.title || "-"}
                            </td>
                            <td className="px-3 py-2 text-sm text-right text-lsc-dark dark:text-lsc-cream">
                              {item.quantity}
                            </td>
                            <td className="px-3 py-2 text-sm text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                              {formatMoney(item.unit_price)}
                            </td>
                            <td className="px-3 py-2 text-sm text-right font-medium text-lsc-dark dark:text-lsc-cream">
                              {formatMoney(item.line_total)}
                            </td>
                            <td className="px-3 py-2">
                              {item.match_status ? (
                                <span
                                  className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full capitalize ${
                                    item.match_status === "matched"
                                      ? "bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-400"
                                      : item.match_status === "unmatched"
                                        ? "bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900/30 dark:text-status-danger-400"
                                        : "bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400"
                                  }`}
                                >
                                  {item.match_status}
                                </span>
                              ) : (
                                <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
                                  -
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Detail Action Buttons */}
              <div className="flex flex-wrap gap-3 border-t border-lsc-border dark:border-earth-700 pt-4">
                <button
                  onClick={() => {
                    handleReconcile(detailInvoice.id)
                    setDetailInvoice(null)
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-cream hover:bg-lsc-cream/80 dark:bg-lsc-brown dark:hover:bg-lsc-brown/90 text-lsc-dark dark:text-earth-300 rounded-xl text-sm font-medium"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reconcile
                </button>
                <button
                  onClick={() => {
                    handleApprove(detailInvoice.id)
                    setDetailInvoice(null)
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl text-sm font-medium"
                >
                  <Check className="w-4 h-4" />
                  Approve
                </button>
                <button
                  onClick={() => {
                    setDetailInvoice(null)
                    handleOpenDispute(detailInvoice)
                  }}
                  className="flex items-center gap-2 px-4 py-2 border border-status-danger-300 dark:border-status-danger-700 text-status-danger-600 dark:text-status-danger-400 hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20 rounded-xl text-sm font-medium"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Dispute
                </button>
              </div>
            </div>
          </div>
        </div>
        </FocusTrap>
      )}

      {/* Dispute Modal */}
      {disputeTarget && (
                <FocusTrap active={true} focusTrapOptions={{ escapeDeactivates: false, allowOutsideClick: true, returnFocusOnDeactivate: true, fallbackFocus: () => document.body }}>
<div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('aria.acquisition.disputeInvoice')}
        >
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDisputeTarget(null)}
          />
          <div className="relative bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                Dispute Invoice
              </h2>
              <button
                onClick={() => setDisputeTarget(null)}
                className="p-2 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream rounded-xl"
                aria-label={t('aria.acquisition.closeDispute')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Disputing invoice{" "}
                <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                  {disputeTarget.invoice_number}
                </span>{" "}
                from {disputeTarget.vendor_name || "unknown vendor"} for{" "}
                {formatMoney(disputeTarget.total_amount)}.
              </p>
              <div>
                <label
                  htmlFor="dispute-reason"
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
                >
                  Reason for dispute *
                </label>
                <textarea
                  id="dispute-reason"
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder={t('components.acquisition.eDIInvoicesTab.describeTheDiscrepancyOrIssue')}
                  rows={4}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm resize-none placeholder:text-lsc-dark/70 dark:placeholder:text-lsc-cream/40"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDisputeTarget(null)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitDispute}
                  disabled={!disputeReason.trim() || isSubmittingDispute}
                  className="flex items-center gap-2 px-4 py-2 bg-status-danger-600 hover:bg-status-danger-700 text-white rounded-xl font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingDispute ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                  Submit Dispute
                </button>
              </div>
            </div>
          </div>
        </div>
        </FocusTrap>
      )}
    </div>
  )
}
