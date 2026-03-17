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
import { useTranslation } from '@/i18n'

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
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  matched:
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  partial_match:
    "bg-earth-100 text-brand-accent dark:bg-earth-800/30 dark:text-brand-accent-light",
  disputed: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  approved:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  paid: "bg-gray-100 text-gray-600 dark:bg-gray-700/30 dark:text-gray-400",
}

const statusLabel = (status: EDIInvoiceStatus): string =>
  status.replace("_", " ")

export default function EDIInvoicesTab({ token }: EDIInvoicesTabProps) {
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
      toast.error(
        err instanceof Error ? err.message : "Failed to load invoices"
      )
    } finally {
      setIsLoading(false)
    }
  }, [page, perPage, statusFilter])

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
      toast.success("Invoice reconciled")
      loadInvoices()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to reconcile invoice"
      )
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleApprove = async (invoiceId: number) => {
    setActionLoadingId(invoiceId)
    try {
      await approveInvoice(invoiceId)
      toast.success("Invoice approved")
      loadInvoices()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to approve invoice"
      )
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleBatchReconcile = async () => {
    setBatchReconciling(true)
    try {
      const result = await batchReconcileInvoices()
      toast.success(
        `Reconciled ${result.total_processed} invoices: ${result.matched} matched, ${result.partial_match} partial, ${result.disputed} disputed`
      )
      loadInvoices()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Batch reconcile failed"
      )
    } finally {
      setBatchReconciling(false)
    }
  }

  const handleAutoApprove = async () => {
    setAutoApproving(true)
    try {
      const result = await autoApproveInvoices()
      toast.success(
        `Auto-approved ${result.approved} of ${result.processed} invoices`
      )
      loadInvoices()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Auto-approve failed"
      )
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
      toast.error(
        err instanceof Error ? err.message : "Failed to load invoice details"
      )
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
      toast.success("Invoice disputed")
      setDisputeTarget(null)
      setDisputeReason("")
      loadInvoices()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to dispute invoice"
      )
    } finally {
      setIsSubmittingDispute(false)
    }
  }

  const totalPages = Math.ceil(total / perPage)

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-yellow-600 dark:text-yellow-400">
            <FileText aria-hidden="true" className="w-4 h-4" />
            Pending
          </div>
          <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-300 mt-1">
            {pendingCount}
          </p>
        </div>
        <div className="bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/70">
            <DollarSign aria-hidden="true" className="w-4 h-4" />
            Total Amount
          </div>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream mt-1">
            {formatMoney(pendingAmount)}
          </p>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
            <AlertTriangle aria-hidden="true" className="w-4 h-4" />
            Variance Alerts
          </div>
          <p className="text-2xl font-bold text-red-700 dark:text-red-300 mt-1">
            {varianceCount}
          </p>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-3">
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

        <div className="flex-1" />

        <button
          onClick={handleBatchReconcile}
          disabled={batchReconciling}
          className="flex items-center gap-2 px-3 py-2 bg-brand-cream hover:bg-brand-cream/80 dark:bg-brand-surface dark:hover:bg-brand-surface/90 text-brand-dark dark:text-earth-300 rounded-xl text-sm font-medium disabled:opacity-50"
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
          className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium disabled:opacity-50"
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
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : invoices.length === 0 ? (
        <div className="text-center py-12">
          <FileText
            aria-hidden="true"
            className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4"
          />
          <p className="text-brand-dark/70 dark:text-brand-cream/80 font-medium">
            No invoices found
          </p>
          <p className="text-sm text-brand-dark/50 dark:text-brand-cream/50 mt-1">
            EDI invoices will appear here once received from vendors.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-brand-border dark:border-earth-700 rounded-xl">
            <table className="w-full">
              <thead className="bg-brand-cream dark:bg-brand-surface/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Invoice #
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Vendor
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    PO #
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Variance
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Match Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Date
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {invoices.map((invoice) => {
                  const variance = invoice.variance_amount ?? 0
                  const hasVariance = variance > 0
                  return (
                    <tr
                      key={invoice.id}
                      className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/30"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-brand-dark dark:text-brand-cream">
                        {invoice.invoice_number}
                      </td>
                      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                        {invoice.vendor_name || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-brand-dark/60 dark:text-brand-cream/70">
                        {invoice.po_number || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-brand-dark dark:text-brand-cream">
                        {formatMoney(invoice.total_amount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right">
                        <span
                          className={
                            hasVariance
                              ? "text-red-600 dark:text-red-400 font-medium"
                              : "text-brand-dark/50 dark:text-brand-cream/50"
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
                      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80 whitespace-nowrap">
                        {formatDate(invoice.invoice_date)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleReconcile(invoice.id)}
                            disabled={actionLoadingId === invoice.id}
                            title="Reconcile"
                            className="p-1.5 rounded-lg hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark/60 dark:text-brand-cream/60 hover:text-brand-accent disabled:opacity-50"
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
                            className="p-1.5 rounded-lg hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark/60 dark:text-brand-cream/60 hover:text-green-600 disabled:opacity-50"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenDispute(invoice)}
                            title="Dispute"
                            className="p-1.5 rounded-lg hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark/60 dark:text-brand-cream/60 hover:text-red-600"
                          >
                            <AlertTriangle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleViewDetail(invoice.id)}
                            disabled={isLoadingDetail}
                            title="View Detail"
                            className="p-1.5 rounded-lg hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark/60 dark:text-brand-cream/60 hover:text-brand-accent disabled:opacity-50"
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
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
                Showing {(page - 1) * perPage + 1}-
                {Math.min(page * perPage, total)} of {total} invoices
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-xl border border-brand-border dark:border-earth-700 disabled:opacity-30 hover:bg-brand-cream dark:hover:bg-brand-surface text-sm text-brand-dark dark:text-brand-cream"
                >
                  Previous
                </button>
                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream px-2">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-xl border border-brand-border dark:border-earth-700 disabled:opacity-30 hover:bg-brand-cream dark:hover:bg-brand-surface text-sm text-brand-dark dark:text-brand-cream"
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Invoice detail"
        >
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDetailInvoice(null)}
          />
          <div className="relative bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream">
                  Invoice {detailInvoice.invoice_number}
                </h2>
                <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mt-0.5">
                  {detailInvoice.vendor_name || "Unknown Vendor"} &middot;{" "}
                  {formatDate(detailInvoice.invoice_date)}
                  {detailInvoice.due_date &&
                    ` &middot; Due ${formatDate(detailInvoice.due_date)}`}
                </p>
              </div>
              <button
                onClick={() => setDetailInvoice(null)}
                className="p-2 text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream rounded-xl"
                aria-label="Close detail"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Invoice Summary */}
              <div>
                <h3 className="text-sm font-serif font-semibold text-brand-dark dark:text-brand-cream mb-3">
                  Invoice Summary
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl p-3">
                    <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50">
                      Subtotal
                    </p>
                    <p className="text-sm font-medium text-brand-dark dark:text-brand-cream mt-0.5">
                      {formatMoney(detailInvoice.subtotal ?? 0)}
                    </p>
                  </div>
                  <div className="bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl p-3">
                    <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50">
                      Tax
                    </p>
                    <p className="text-sm font-medium text-brand-dark dark:text-brand-cream mt-0.5">
                      {formatMoney(detailInvoice.tax_amount)}
                    </p>
                  </div>
                  <div className="bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl p-3">
                    <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50">
                      Shipping
                    </p>
                    <p className="text-sm font-medium text-brand-dark dark:text-brand-cream mt-0.5">
                      {formatMoney(detailInvoice.shipping_amount)}
                    </p>
                  </div>
                  <div className="bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl p-3">
                    <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50">
                      Discount
                    </p>
                    <p className="text-sm font-medium text-brand-dark dark:text-brand-cream mt-0.5">
                      -{formatMoney(detailInvoice.discount_amount)}
                    </p>
                  </div>
                  <div className="bg-brand-accent/10 dark:bg-brand-accent/20 rounded-xl p-3">
                    <p className="text-xs text-brand-accent">Total</p>
                    <p className="text-sm font-bold text-brand-accent mt-0.5">
                      {formatMoney(detailInvoice.total_amount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* PO Comparison */}
              {detailInvoice.po_number && (
                <div>
                  <h3 className="text-sm font-serif font-semibold text-brand-dark dark:text-brand-cream mb-3">
                    PO Comparison
                  </h3>
                  <div className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-brand-dark/50 dark:text-brand-cream/50">
                          PO Total
                        </p>
                        <p className="font-medium text-brand-dark dark:text-brand-cream mt-0.5">
                          {detailInvoice.po_total != null
                            ? formatMoney(detailInvoice.po_total)
                            : "-"}
                        </p>
                      </div>
                      <div>
                        <p className="text-brand-dark/50 dark:text-brand-cream/50">
                          Invoice Total
                        </p>
                        <p className="font-medium text-brand-dark dark:text-brand-cream mt-0.5">
                          {formatMoney(detailInvoice.total_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-brand-dark/50 dark:text-brand-cream/50">
                          Variance
                        </p>
                        <p
                          className={`font-medium mt-0.5 ${
                            (detailInvoice.variance_amount ?? 0) > 0
                              ? "text-red-600 dark:text-red-400"
                              : "text-green-600 dark:text-green-400"
                          }`}
                        >
                          {formatMoney(detailInvoice.variance_amount ?? 0)}
                        </p>
                      </div>
                    </div>
                    {detailInvoice.variance_reason && (
                      <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60 mt-3 border-t border-brand-border dark:border-earth-700 pt-3">
                        {detailInvoice.variance_reason}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Line Items */}
              {detailInvoice.line_items && detailInvoice.line_items.length > 0 && (
                <div>
                  <h3 className="text-sm font-serif font-semibold text-brand-dark dark:text-brand-cream mb-3">
                    Line Items ({detailInvoice.matched_line_items}/
                    {detailInvoice.total_line_items} matched)
                  </h3>
                  <div className="overflow-x-auto border border-brand-border dark:border-earth-700 rounded-xl">
                    <table className="w-full">
                      <thead className="bg-brand-cream dark:bg-brand-surface/50">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                            Line #
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                            ISBN
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                            Title
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                            Qty
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                            Unit Price
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                            Total
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                            Match
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {detailInvoice.line_items.map((item) => (
                          <tr
                            key={item.line_number}
                            className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/30"
                          >
                            <td className="px-3 py-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                              {item.line_number}
                            </td>
                            <td className="px-3 py-2 text-sm font-mono text-brand-dark/60 dark:text-brand-cream/70">
                              {item.isbn || "-"}
                            </td>
                            <td className="px-3 py-2 text-sm text-brand-dark dark:text-brand-cream max-w-xs truncate">
                              {item.title || "-"}
                            </td>
                            <td className="px-3 py-2 text-sm text-right text-brand-dark dark:text-brand-cream">
                              {item.quantity}
                            </td>
                            <td className="px-3 py-2 text-sm text-right text-brand-dark/70 dark:text-brand-cream/80">
                              {formatMoney(item.unit_price)}
                            </td>
                            <td className="px-3 py-2 text-sm text-right font-medium text-brand-dark dark:text-brand-cream">
                              {formatMoney(item.line_total)}
                            </td>
                            <td className="px-3 py-2">
                              {item.match_status ? (
                                <span
                                  className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full capitalize ${
                                    item.match_status === "matched"
                                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                      : item.match_status === "unmatched"
                                        ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                                        : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                                  }`}
                                >
                                  {item.match_status}
                                </span>
                              ) : (
                                <span className="text-xs text-brand-dark/40 dark:text-brand-cream/40">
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
              <div className="flex flex-wrap gap-3 border-t border-brand-border dark:border-earth-700 pt-4">
                <button
                  onClick={() => {
                    handleReconcile(detailInvoice.id)
                    setDetailInvoice(null)
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-cream hover:bg-brand-cream/80 dark:bg-brand-surface dark:hover:bg-brand-surface/90 text-brand-dark dark:text-earth-300 rounded-xl text-sm font-medium"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reconcile
                </button>
                <button
                  onClick={() => {
                    handleApprove(detailInvoice.id)
                    setDetailInvoice(null)
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl text-sm font-medium"
                >
                  <Check className="w-4 h-4" />
                  Approve
                </button>
                <button
                  onClick={() => {
                    setDetailInvoice(null)
                    handleOpenDispute(detailInvoice)
                  }}
                  className="flex items-center gap-2 px-4 py-2 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl text-sm font-medium"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Dispute
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {disputeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Dispute invoice"
        >
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDisputeTarget(null)}
          />
          <div className="relative bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream">
                Dispute Invoice
              </h2>
              <button
                onClick={() => setDisputeTarget(null)}
                className="p-2 text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream rounded-xl"
                aria-label="Close dispute"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Disputing invoice{" "}
                <span className="font-medium text-brand-dark dark:text-brand-cream">
                  {disputeTarget.invoice_number}
                </span>{" "}
                from {disputeTarget.vendor_name || "unknown vendor"} for{" "}
                {formatMoney(disputeTarget.total_amount)}.
              </p>
              <div>
                <label
                  htmlFor="dispute-reason"
                  className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1"
                >
                  Reason for dispute *
                </label>
                <textarea
                  id="dispute-reason"
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder={t('components.acquisition.eDIInvoicesTab.describeTheDiscrepancyOrIssue')}
                  rows={4}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm resize-none placeholder:text-brand-dark/40 dark:placeholder:text-brand-cream/40"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDisputeTarget(null)}
                  className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitDispute}
                  disabled={!disputeReason.trim() || isSubmittingDispute}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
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
      )}
    </div>
  )
}
