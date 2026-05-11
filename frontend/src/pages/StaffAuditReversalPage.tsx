/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { AdminShell } from '../components/shells/AdminShell'
import { API_BASE } from '@/api/types';
import {
  RotateCcw,
  RefreshCw,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Clock,
  User,
  ChevronLeft,
  ChevronRight,
  X,
  History,
  Shield,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation} from '@/i18n'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

interface AuditEntry {
  id: number
  action_type: string
  entity_type: string
  entity_id: number
  user_id: number
  user_name: string
  previous_value?: Record<string, unknown>
  new_value?: Record<string, unknown>
  is_reversible: boolean
  is_reversed: boolean
  reversed_by_id?: number
  reversed_at?: string
  created_at: string
  ip_address?: string
}

interface ReversalRequest {
  id: number
  audit_entry_id: number
  requested_by_id: number
  requested_by_name: string
  reason: string
  status: "pending" | "approved" | "rejected"
  reviewed_by_id?: number
  reviewed_by_name?: string
  reviewed_at?: string
  review_notes?: string
  created_at: string
}

export default function StaffAuditReversalPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([])
  const [reversalRequests, setReversalRequests] = useState<ReversalRequest[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [viewMode, setViewMode] = useState<"entries" | "requests">("entries")
  const [entityTypeFilter, setEntityTypeFilter] = useState("")
  const [showReversalModal, setShowReversalModal] = useState(false)
  const [selectedEntry, setSelectedEntry] = useState<AuditEntry | null>(null)
  const [reversalReason, setReversalReason] = useState("")

  const pageSize = 20

  useEffect(() => {
    if (!authLoading && (!user || !["admin", "super_admin", "director"].includes(user.role))) {
      toast.error(t('toast.adminAPIStatus.adminAccessRequired'))
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate, t])

  const fetchAuditEntries = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        skip: String((page - 1) * pageSize),
        limit: String(pageSize),
        reversible_only: "true",
      })
      if (entityTypeFilter) params.set("entity_type", entityTypeFilter)

      const response = await fetch(`${API_BASE}/audit-reversal/entries?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch audit entries")
      const data = await response.json()
      setAuditEntries(data.entries || [])
      setTotalPages(Math.ceil((data.total || 0) / pageSize))
    } catch (_error: unknown) {
      toast.error(t('staffAuditReversal.failedToLoadAuditEntries'))
    } finally {
      setIsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, page, entityTypeFilter])

  const fetchReversalRequests = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/audit-reversal/requests?status=pending`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch requests")
      const data = await response.json()
      setReversalRequests(data.requests || [])
    } catch (_error: unknown) {
      toast.error(t('staffAuditReversal.failedToLoadReversalRequests'))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      if (viewMode === "entries") {
        fetchAuditEntries()
      } else {
        fetchReversalRequests()
      }
    }
  }, [token, isAuthenticated, viewMode, fetchAuditEntries, fetchReversalRequests])

  const handleRequestReversal = async () => {
    if (!token || !selectedEntry || !reversalReason.trim()) {
      toast.error(t('staffAuditReversal.pleaseProvideAReasonFor'))
      return
    }
    try {
      const response = await fetch(`${API_BASE}/audit-reversal/request`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          audit_entry_id: selectedEntry.id,
          reason: reversalReason,
        }),
      })
      if (!response.ok) throw new Error("Failed to request reversal")
      toast.success(t('toast.staffAuditReversal.reversalRequestSubmitted'))
      setShowReversalModal(false)
      setSelectedEntry(null)
      setReversalReason("")
      fetchAuditEntries()
    } catch (_error: unknown) {
      toast.error(t('staffAuditReversal.failedToSubmitReversalRequest'))
    }
  }

  const handleApproveReversal = async (requestId: number) => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/audit-reversal/requests/${requestId}/approve`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ notes: "Approved" }),
      })
      if (!response.ok) throw new Error("Failed to approve")
      toast.success(t('staffAuditReversal.reversalApprovedAndExecuted'))
      fetchReversalRequests()
    } catch (_error: unknown) {
      toast.error(t('staffAuditReversal.failedToApproveReversal'))
    }
  }

  const handleRejectReversal = async (requestId: number) => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/audit-reversal/requests/${requestId}/reject`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ notes: "Rejected" }),
      })
      if (!response.ok) throw new Error("Failed to reject")
      toast.success(t('toast.staffAuditReversal.reversalRejected'))
      fetchReversalRequests()
    } catch (_error: unknown) {
      toast.error(t('staffAuditReversal.failedToRejectReversal'))
    }
  }

  const getActionTypeColor = (actionType: string) => {
    switch (actionType.toLowerCase()) {
      case "create":
        return "text-status-success-600 dark:text-status-success-400 bg-status-success-100 dark:bg-status-success-900/30"
      case "update":
        return "text-lsc-rose dark:text-lsc-rose-light bg-earth-100 dark:bg-earth-800/30"
      case "delete":
        return "text-status-danger-600 dark:text-status-danger-400 bg-status-danger-100 dark:bg-status-danger-900/30"
      default:
        return "text-lsc-dark/70 dark:text-lsc-cream/70 bg-earth-100 dark:bg-earth-700"
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
      </div>
    )
  }

  if (!user || !["admin", "super_admin", "director"].includes(user.role)) {
    return <></>
  }

  return (
    <AdminShell title="Audit Reversal Operations">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Audit Reversal Operations
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Request and manage reversals of audit log changes
              </p>
            </div>
            <button
              onClick={() => {
                if (viewMode === "entries") fetchAuditEntries()
                else fetchReversalRequests()
              }}
              className="flex items-center gap-2 px-4 py-2 text-lsc-rose dark:text-lsc-rose-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 bg-lsc-cream dark:bg-earth-800 rounded-xl w-fit">
            {(["entries", "requests"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors capitalize ${
                  viewMode === mode
                    ? "bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                }`}
              >
                {mode === "entries" && <History className="w-4 h-4" />}
                {mode === "requests" && <RotateCcw className="w-4 h-4" />}
                {mode === "entries" ? "Reversible Entries" : `Pending Requests (${reversalRequests.length})`}
              </button>
            ))}
          </div>

          {viewMode === "entries" && (
            <>
              {/* Filters */}
              <div className="flex items-center gap-4">
                <select
                  value={entityTypeFilter}
                  onChange={(e) => {
                    setEntityTypeFilter(e.target.value)
                    setPage(1)
                  }}
                  className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">All Entity Types</option>
                  <option value="user">User</option>
                  <option value="catalog_item">Catalog Item</option>
                  <option value="checkout">Checkout</option>
                  <option value="hold">Hold</option>
                  <option value="fine">Fine</option>
                  <option value="event">Event</option>
                </select>
              </div>

              {/* Audit Entries */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
                  </div>
                ) : auditEntries.length === 0 ? (
                  <div className="p-8 text-center">
                    <History className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" />
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('staffAuditReversal.noReversibleAuditEntriesFound')}</p>
                  </div>
                ) : (
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {auditEntries.map((entry) => (
                      <div key={entry.id} className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getActionTypeColor(entry.action_type)}`}>
                                {entry.action_type}
                              </span>
                              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                {entry.entity_type} #{entry.entity_id}
                              </span>
                              {entry.is_reversed && (
                                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-category-100 dark:bg-category-900/30 text-category-700 dark:text-category-400">
                                  Reversed
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                              <span className="flex items-center gap-1">
                                <User className="w-3 h-3" />
                                {entry.user_name}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatDate(entry.created_at)}
                              </span>
                              {entry.ip_address && <span>IP: {entry.ip_address}</span>}
                            </div>
                          </div>
                          {entry.is_reversible && !entry.is_reversed && (
                            <button
                              onClick={() => {
                                setSelectedEntry(entry)
                                setShowReversalModal(true)
                              }}
                              className="flex items-center gap-2 px-3 py-1.5 text-sm text-lsc-rose hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg"
                            >
                              <RotateCcw className="w-4 h-4" />
                              Request Reversal
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-lsc-border dark:border-earth-700">
                    <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      Page {page} of {totalPages}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage(Math.max(1, page - 1))}
                        disabled={page === 1}
                        className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 disabled:opacity-50"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => setPage(Math.min(totalPages, page + 1))}
                        disabled={page === totalPages}
                        className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 disabled:opacity-50"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {viewMode === "requests" && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              {reversalRequests.length === 0 ? (
                <div className="p-8 text-center">
                  <CheckCircle className="w-12 h-12 mx-auto text-status-success-500 mb-4" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('staffAuditReversal.noPendingReversalRequests')}</p>
                </div>
              ) : (
                <div className="divide-y divide-lsc-border dark:divide-earth-700">
                  {reversalRequests.map((request) => (
                    <div key={request.id} className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <AlertTriangle className="w-4 h-4 text-status-warning-500" />
                            <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                              Reversal Request #{request.id}
                            </span>
                            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-400">
                              {request.status}
                            </span>
                          </div>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                            Audit Entry #{request.audit_entry_id}
                          </p>
                          <p className="text-sm text-lsc-dark dark:text-lsc-cream bg-lsc-cream/50 dark:bg-earth-700 p-2 rounded">
                            <span className="font-medium">Reason:</span> {request.reason}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              Requested by: {request.requested_by_name}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDate(request.created_at)}
                            </span>
                          </div>
                        </div>
                        {request.status === "pending" && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleApproveReversal(request.id)}
                              className="px-3 py-1.5 text-sm text-status-success-600 dark:text-status-success-400 hover:bg-status-success-50 dark:bg-status-success-900/20 dark:hover:bg-status-success-900/20 rounded-lg"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectReversal(request.id)}
                              className="px-3 py-1.5 text-sm text-status-danger-600 dark:text-status-danger-400 hover:bg-status-danger-50 dark:bg-status-danger-900/20 dark:hover:bg-status-danger-900/20 rounded-lg"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

      {/* Reversal Request Modal */}
      {showReversalModal && selectedEntry && (
        <ModalBackdrop onClose={() => setShowReversalModal(false)} title="Request Reversal">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Request Reversal
              </h3>
              <button onClick={() => setShowReversalModal(false)} className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70" aria-label={t('aria.authModals.close')}>
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="p-3 bg-status-warning-50 dark:bg-status-warning-900/30 border border-status-warning-200 dark:border-status-warning-800 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-status-warning-500 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-status-warning-800 dark:text-status-warning-300">
                      Reversal Request
                    </p>
                    <p className="text-status-warning-700 dark:text-status-warning-400 mt-1">
                      This will create a request to reverse the {selectedEntry.action_type} action on {selectedEntry.entity_type} #{selectedEntry.entity_id}. An administrator will need to approve this request.
                    </p>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Reason for Reversal <span className="text-status-danger-500" aria-hidden="true">*</span>
                </label>
                <textarea
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  rows={3}
                  aria-required="true"
                  placeholder={t('staffAuditReversal.explainWhyThisChangeNeeds')}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => setShowReversalModal(false)}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70"
              >
                Cancel
              </button>
              <button
                onClick={handleRequestReversal}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90"
              >
                <RotateCcw className="w-4 h-4" />
                Submit Request
              </button>
            </div>
          </div>
        </ModalBackdrop>
      )}
    </AdminShell>
  )
}