import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  Shield,
  FileText,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Loader2,
  Plus,
  Search,
  Filter,
  Eye,
  Clock,
  Scale,
  Users,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  X,
  Save,
  Activity,
  CheckSquare,
  Send,
  Gavel,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

// ========== INTERFACES ==========

interface LawEnforcementRequest {
  id: number
  tracking_number: string
  requesting_agency: string
  request_type: string
  date_received: string
  date_due?: string
  patron_name_on_request?: string
  legal_review_status: string
  workflow_status: string
  created_at: string
}

interface LawEnforcementRequestDetail extends LawEnforcementRequest {
  data_requested: string
  requesting_officer_name?: string
  requesting_officer_badge?: string
  description?: string
  legal_review_notes?: string
  response_summary?: string
  response_date?: string
  patron_notification_date?: string
  denial_reason?: string
}

interface ChecklistItem {
  id: number
  name: string
  description?: string
  required: boolean
  completed: boolean
  completed_date?: string
  completed_by?: string
}

interface AuditLogEntry {
  id: number
  timestamp: string
  action: string
  actor: string
  actor_role: string
  details?: Record<string, unknown>
  change_summary?: string
}

interface LEStats {
  total_requests: number
  pending_review: number
  in_progress: number
  completed: number
  this_year: number
}

export default function AdminLawEnforcementPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [requests, setRequests] = useState<LawEnforcementRequest[]>([])
  const [stats, setStats] = useState<LEStats | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("")
  // ========== DETAIL PANEL STATE ==========
  const [selectedRequest, setSelectedRequest] = useState<LawEnforcementRequestDetail | null>(null)
  const [showDetailPanel, setShowDetailPanel] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailTab, setDetailTab] = useState<"overview" | "checklist" | "audit">("overview")
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([])

  // ========== MODALS STATE ==========
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showWorkflowModal, setShowWorkflowModal] = useState(false)

  // ========== FORMS STATE ==========
  const [newRequest, setNewRequest] = useState({
    requesting_agency: "",
    request_type: "subpoena",
    date_received: new Date().toISOString().split("T")[0],
    data_requested: "",
    patron_name_on_request: "",
    requesting_officer_name: "",
    requesting_officer_badge: "",
    description: "",
  })

  const [editRequest, setEditRequest] = useState<Partial<LawEnforcementRequest> | null>(null)

  // ========== WORKFLOW ACTION STATE ==========
  const [workflowAction, setWorkflowAction] = useState<{
    action: "legal_review" | "workflow_status" | "response" | "patron_notification"
    data: Record<string, unknown>
  } | null>(null)
  const [noteText, setNoteText] = useState("")

  // ========== FILTERS STATE ==========
  const [typeFilter, setTypeFilter] = useState("")
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear().toString())

  const pageSize = 20

  useEffect(() => {
    if (!authLoading && (!user || !["ADMIN", "SUPER_ADMIN", "DIRECTOR", "LEGAL"].includes(user.role))) {
      toast.error(t('admin.adminLawEnforcement.directorOrLegalAccessRequired'))
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchRequests = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        skip: String((page - 1) * pageSize),
        limit: String(pageSize),
      })
      if (statusFilter) params.set("workflow_status", statusFilter)

      const response = await fetch(`${API_BASE}/law-enforcement/requests?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch requests")
      const data = await response.json()
      setRequests(data.items || [])
      setTotalPages(Math.ceil((data.total || 0) / pageSize))
    } catch (error: unknown) {
      toast.error(t('admin.adminLawEnforcement.failedToLoadLawEnforcement'))
    } finally {
      setIsLoading(false)
    }
  }, [token, page, statusFilter])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/law-enforcement/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch stats")
      const data = await response.json()
      setStats(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  // ========== DETAIL PANEL FETCH FUNCTIONS ==========

  const fetchRequestDetail = useCallback(
    async (requestId: number) => {
      if (!token) return
      setDetailLoading(true)
      try {
        const response = await fetch(`${API_BASE}/law-enforcement/requests/${requestId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!response.ok) throw new Error("Failed to fetch request details")
        const data = await response.json()
        setSelectedRequest(data)
      } catch (error: unknown) {
        toast.error(t('admin.adminLawEnforcement.failedToLoadRequestDetails'))
      } finally {
        setDetailLoading(false)
      }
    },
    [token]
  )

  const fetchChecklist = useCallback(
    async (requestId: number) => {
      if (!token) return
      try {
        const response = await fetch(`${API_BASE}/law-enforcement/requests/${requestId}/checklist`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!response.ok) throw new Error("Failed to fetch checklist")
        const data = await response.json()
        setChecklist(data.items || [])
      } catch (error: unknown) {
        toast.error(t('admin.adminLawEnforcement.failedToLoadChecklist'))
      }
    },
    [token]
  )

  const fetchAuditLog = useCallback(
    async (requestId: number) => {
      if (!token) return
      try {
        const response = await fetch(`${API_BASE}/law-enforcement/requests/${requestId}/audit`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!response.ok) throw new Error("Failed to fetch audit log")
        const data = await response.json()
        setAuditLog(data.items || [])
      } catch (error: unknown) {
        toast.error(t('admin.adminLawEnforcement.failedToLoadAuditLog'))
      }
    },
    [token]
  )

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchRequests()
      fetchStats()
    }
  }, [token, isAuthenticated, fetchRequests, fetchStats])

  // ========== ACTION HANDLERS ==========

  const handleCreateRequest = async () => {
    if (!token || !newRequest.requesting_agency || !newRequest.date_received || !newRequest.data_requested) {
      toast.error(t('admin.adminLawEnforcement.agencyDateReceivedAndData'))
      return
    }
    try {
      const response = await fetch(`${API_BASE}/law-enforcement/requests`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requesting_agency: newRequest.requesting_agency,
          request_type: newRequest.request_type,
          date_received: newRequest.date_received,
          data_requested: newRequest.data_requested,
          patron_name_on_request: newRequest.patron_name_on_request || undefined,
          requesting_officer_name: newRequest.requesting_officer_name || undefined,
          requesting_officer_badge: newRequest.requesting_officer_badge || undefined,
          description: newRequest.description || undefined,
        }),
      })
      if (!response.ok) throw new Error("Failed to create request")
      toast.success("Request created successfully")
      setShowCreateModal(false)
      setNewRequest({
        requesting_agency: "",
        request_type: "subpoena",
        date_received: new Date().toISOString().split("T")[0],
        data_requested: "",
        patron_name_on_request: "",
        requesting_officer_name: "",
        requesting_officer_badge: "",
        description: "",
      })
      fetchRequests()
      fetchStats()
    } catch (error: unknown) {
      toast.error(t('admin.adminLawEnforcement.failedToCreateRequest'))
    }
  }

  const openDetailPanel = async (request: LawEnforcementRequest) => {
    setSelectedRequest(null)
    setShowDetailPanel(true)
    setDetailTab("overview")
    await fetchRequestDetail(request.id)
    await fetchChecklist(request.id)
    await fetchAuditLog(request.id)
  }

  const handleEditRequest = async (updates: Partial<LawEnforcementRequest>) => {
    if (!token || !selectedRequest) return
    try {
      const response = await fetch(`${API_BASE}/law-enforcement/requests/${selectedRequest.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updates),
      })
      if (!response.ok) throw new Error("Failed to update request")
      toast.success("Request updated successfully")
      setShowEditModal(false)
      setEditRequest(null)
      await fetchRequestDetail(selectedRequest.id)
      fetchRequests()
    } catch (error: unknown) {
      toast.error(t('admin.adminLawEnforcement.failedToUpdateRequest'))
    }
  }

  const handleWorkflowAction = async (
    action: "legal_review" | "workflow_status" | "response" | "patron_notification",
    data: Record<string, unknown>
  ) => {
    if (!token || !selectedRequest) return
    try {
      const endpoint = `${API_BASE}/law-enforcement/requests/${selectedRequest.id}/${action}`
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })
      if (!response.ok) throw new Error(`Failed to perform ${action}`)
      toast.success(`${action.replace(/_/g, " ")} completed successfully`)
      setShowWorkflowModal(false)
      setWorkflowAction(null)
      setNoteText("")
      await fetchRequestDetail(selectedRequest.id)
      await fetchAuditLog(selectedRequest.id)
      fetchRequests()
      fetchStats()
    } catch (error: unknown) {
      toast.error(t('admin.adminLawEnforcement.failedToPerformWorkflowAction'))
    }
  }

  const handleChecklistToggle = async (itemId: number, completed: boolean) => {
    if (!token || !selectedRequest) return
    try {
      const response = await fetch(
        `${API_BASE}/law-enforcement/requests/${selectedRequest.id}/checklist/${itemId}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ completed }),
        }
      )
      if (!response.ok) throw new Error("Failed to update checklist item")
      const updatedItem = await response.json()
      setChecklist(checklist.map((item) => (item.id === itemId ? updatedItem : item)))
      toast.success(completed ? "Item completed" : "Item marked incomplete")
      await fetchAuditLog(selectedRequest.id)
    } catch (error: unknown) {
      toast.error(t('admin.adminLawEnforcement.failedToUpdateChecklistItem'))
    }
  }

  const handleAddNote = async () => {
    if (!token || !selectedRequest || !noteText.trim()) {
      toast.error(t('admin.adminLawEnforcement.noteTextIsRequired'))
      return
    }
    try {
      const response = await fetch(
        `${API_BASE}/law-enforcement/requests/${selectedRequest.id}/notes`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: noteText }),
        }
      )
      if (!response.ok) throw new Error("Failed to add note")
      toast.success("Note added successfully")
      setNoteText("")
      await fetchAuditLog(selectedRequest.id)
    } catch (error: unknown) {
      toast.error(t('admin.adminLawEnforcement.failedToAddNote'))
    }
  }

  // ========== HELPER COMPONENTS ==========

  const DetailField = ({
    label,
    value,
    icon: Icon,
  }: {
    label: string
    value?: string | null
    icon?: React.ReactNode
  }) => (
    <div className="py-3 border-b border-brand-border dark:border-earth-700 last:border-0">
      <div className="flex items-start gap-3">
        {Icon && <div className="text-brand-dark/50 dark:text-brand-cream/70 mt-1">{Icon}</div>}
        <div className="flex-1">
          <p className="text-xs uppercase text-brand-dark/70 dark:text-brand-cream/70 font-medium">
            {label}
          </p>
          <p className="text-brand-dark dark:text-brand-cream mt-1">
            {value || <span className="text-brand-dark/40 dark:text-brand-cream/70">Not set</span>}
          </p>
        </div>
      </div>
    </div>
  )

  const WorkflowActionModal = () => {
    if (!showWorkflowModal || !selectedRequest) return null

    const isLegalReview = workflowAction?.action === "legal_review"
    const isStatusChange = workflowAction?.action === "workflow_status"
    const isResponse = workflowAction?.action === "response"
    const isNotification = workflowAction?.action === "patron_notification"

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-lg w-full">
          <div className="p-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
              <Gavel className="w-5 h-5" />
              {isLegalReview && "Legal Review"}
              {isStatusChange && "Change Status"}
              {isResponse && "Record Response"}
              {isNotification && "Send Notification"}
            </h3>
            <button
              onClick={() => {
                setShowWorkflowModal(false)
                setWorkflowAction(null)
                setNoteText("")
              }}
              className="p-1 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-4 space-y-4">
            {isLegalReview && (
              <>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                    Legal Review Status
                  </label>
                  <select
                    value={(workflowAction?.data?.status as string) || ""}
                    onChange={(e) =>
                      setWorkflowAction({
                        ...workflowAction!,
                        data: { ...workflowAction!.data, status: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  >
                    <option value="">Select status</option>
                    <option value="pending">Pending Review</option>
                    <option value="approved">Approved</option>
                    <option value="denied">Denied</option>
                    <option value="partial">Partial Disclosure</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                    Notes
                  </label>
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={3}
                    placeholder="Legal review notes..."
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  />
                </div>
              </>
            )}

            {isStatusChange && (
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                  New Status
                </label>
                <select
                  value={(workflowAction?.data?.status as string) || ""}
                  onChange={(e) =>
                    setWorkflowAction({
                      ...workflowAction!,
                      data: { ...workflowAction!.data, status: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                >
                  <option value="">Select status</option>
                  <option value="received">Received</option>
                  <option value="validating">Validating</option>
                  <option value="legal_review">Legal Review</option>
                  <option value="preparing_response">Preparing Response</option>
                  <option value="completed">Completed</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            )}

            {isResponse && (
              <>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                    Response Date
                  </label>
                  <input
                    type="date"
                    value={(workflowAction?.data?.response_date as string) || ""}
                    onChange={(e) =>
                      setWorkflowAction({
                        ...workflowAction!,
                        data: { ...workflowAction!.data, response_date: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                    Response Summary
                  </label>
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={3}
                    placeholder="Summary of response..."
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  />
                </div>
              </>
            )}

            {isNotification && (
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                  Notification Date
                </label>
                <input
                  type="date"
                  value={(workflowAction?.data?.notification_date as string) || ""}
                  onChange={(e) =>
                    setWorkflowAction({
                      ...workflowAction!,
                      data: { ...workflowAction!.data, notification_date: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                />
              </div>
            )}
          </div>
          <div className="p-4 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
            <button
              onClick={() => {
                setShowWorkflowModal(false)
                setWorkflowAction(null)
                setNoteText("")
              }}
              className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (workflowAction) {
                  const data = { ...workflowAction.data }
                  if (noteText) data.notes = noteText
                  handleWorkflowAction(workflowAction.action, data)
                }
              }}
              className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90"
            >
              <Send className="w-4 h-4" />
              Confirm
            </button>
          </div>
        </div>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
      case "response_sent":
        return "text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30"
      case "pending_review":
      case "received":
        return "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30"
      case "rejected":
        return "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30"
      default:
        return "text-brand-accent dark:text-brand-accent-light bg-earth-100 dark:bg-earth-800/30"
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!user || !["ADMIN", "SUPER_ADMIN", "DIRECTOR", "LEGAL"].includes(user.role)) {
    return <></>
  }

  return (
    <StaffLayout title="Law Enforcement Requests">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                Law Enforcement Requests
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Manage law enforcement requests for patron data
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  fetchRequests()
                  fetchStats()
                }}
                className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors"
              >
                <Plus className="w-4 h-4" />
                New Request
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <FileText className="w-4 h-4" />
                  <span className="text-xs uppercase">Total</span>
                </div>
                <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                  {stats.total_requests}
                </p>
              </div>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <Clock className="w-4 h-4" />
                  <span className="text-xs uppercase">Pending Review</span>
                </div>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {stats.pending_review}
                </p>
              </div>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <Scale className="w-4 h-4" />
                  <span className="text-xs uppercase">In Progress</span>
                </div>
                <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">
                  {stats.in_progress}
                </p>
              </div>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-xs uppercase">Completed</span>
                </div>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {stats.completed}
                </p>
              </div>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <BarChart3 className="w-4 h-4" />
                  <span className="text-xs uppercase">This Year</span>
                </div>
                <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                  {stats.this_year}
                </p>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label={t('admin.adminLawEnforcement.filterByRequestStatus')}
              className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
            >
              <option value="">All Statuses</option>
              <option value="received">Received</option>
              <option value="validating">Validating</option>
              <option value="legal_review">Legal Review</option>
              <option value="preparing_response">Preparing Response</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value)
                setPage(1)
              }}
              aria-label={t('admin.adminLawEnforcement.filterByRequestType')}
              className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
            >
              <option value="">All Types</option>
              <option value="subpoena">Subpoena</option>
              <option value="warrant">Warrant</option>
              <option value="court_order">Court Order</option>
              <option value="informal">Informal Request</option>
              <option value="national_security_letter">National Security Letter</option>
            </select>

            <select
              value={yearFilter}
              onChange={(e) => {
                setYearFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by year"
              className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
            >
              {[2024, 2025, 2026].map((year) => (
                <option key={year} value={year.toString()}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          {/* Requests Table */}
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
              </div>
            ) : requests.length === 0 ? (
              <div className="p-8 text-center">
                <Shield className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                  No Requests Found
                </h3>
                <p className="text-brand-dark/70 dark:text-brand-cream/80">
                  No law enforcement requests match your criteria.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full" aria-label="Law enforcement requests">
                  <thead className="bg-brand-cream dark:bg-earth-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                        Tracking #
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                        Agency
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                        Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                        Received
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                    {requests.map((request) => (
                      <tr key={request.id} className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20">
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-brand-dark dark:text-brand-cream">
                          {request.tracking_number}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-brand-dark dark:text-brand-cream">
                          {request.requesting_agency}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-300">
                            {request.request_type}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-brand-dark/70 dark:text-brand-cream/70">
                          {formatDate(request.date_received)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(request.workflow_status)}`}>
                            {request.workflow_status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            onClick={() => openDetailPanel(request)}
                            className="text-brand-accent dark:text-brand-accent-light hover:underline text-sm flex items-center gap-1"
                          >
                            <Eye className="w-4 h-4" />
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-brand-border dark:border-earth-700">
                <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  Page {page} of {totalPages}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="p-2 rounded-lg hover:bg-brand-cream dark:hover:bg-brand-surface/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className="p-2 rounded-lg hover:bg-brand-cream dark:hover:bg-brand-surface/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
      </div>

      {/* Detail Panel Slide-Over */}
      {showDetailPanel && selectedRequest && (
        <div className="fixed inset-0 z-50 overflow-hidden" role="presentation" onKeyDown={(e) => { if (e.key === 'Escape') setShowDetailPanel(false) }}>
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowDetailPanel(false)} aria-hidden="true" />
          <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-brand-white dark:bg-earth-800 shadow-xl overflow-y-auto flex flex-col" role="dialog" aria-modal="true" aria-labelledby="detail-panel-title">
            {/* Header */}
            <div className="sticky top-0 border-b border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 p-4 flex items-center justify-between">
              <div className="flex-1">
                <h2 id="detail-panel-title" className="text-xl font-bold text-brand-dark dark:text-brand-cream">
                  {selectedRequest.tracking_number}
                </h2>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  {selectedRequest.requesting_agency}
                </p>
              </div>
              <button
                onClick={() => setShowDetailPanel(false)}
                className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
                aria-label="Close detail panel"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-4 px-4 border-b border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-700/30">
              <button
                onClick={() => setDetailTab("overview")}
                className={`px-4 py-3 font-medium border-b-2 transition-colors ${
                  detailTab === "overview"
                    ? "border-brand-accent text-brand-accent"
                    : "border-transparent text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
                }`}
              >
                <FileText className="w-4 h-4 inline mr-2" />
                Overview
              </button>
              <button
                onClick={() => setDetailTab("checklist")}
                className={`px-4 py-3 font-medium border-b-2 transition-colors ${
                  detailTab === "checklist"
                    ? "border-brand-accent text-brand-accent"
                    : "border-transparent text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
                }`}
              >
                <CheckSquare className="w-4 h-4 inline mr-2" />
                Checklist
              </button>
              <button
                onClick={() => setDetailTab("audit")}
                className={`px-4 py-3 font-medium border-b-2 transition-colors ${
                  detailTab === "audit"
                    ? "border-brand-accent text-brand-accent"
                    : "border-transparent text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
                }`}
              >
                <Activity className="w-4 h-4 inline mr-2" />
                Audit Log
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {detailLoading ? (
                <div className="flex items-center justify-center min-h-[300px]">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
                </div>
              ) : detailTab === "overview" ? (
                // Overview Tab
                <div className="space-y-6">
                  {/* Workflow Actions */}
                  <div className="bg-brand-cream dark:bg-earth-700/30 rounded-xl p-4">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                      <Gavel className="w-5 h-5" />
                      Workflow Actions
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          setWorkflowAction({
                            action: "legal_review",
                            data: { status: selectedRequest.legal_review_status },
                          })
                          setShowWorkflowModal(true)
                        }}
                        className="px-3 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-lg text-sm font-medium hover:bg-amber-200 dark:hover:bg-amber-900/50"
                      >
                        Legal Review
                      </button>
                      <button
                        onClick={() => {
                          setWorkflowAction({
                            action: "workflow_status",
                            data: { status: selectedRequest.workflow_status },
                          })
                          setShowWorkflowModal(true)
                        }}
                        className="px-3 py-2 bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light rounded-lg text-sm font-medium hover:bg-earth-200 dark:hover:bg-earth-800/50"
                      >
                        Change Status
                      </button>
                      <button
                        onClick={() => {
                          setWorkflowAction({
                            action: "response",
                            data: { response_date: selectedRequest.response_date },
                          })
                          setShowWorkflowModal(true)
                        }}
                        className="px-3 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-lg text-sm font-medium hover:bg-green-200 dark:hover:bg-green-900/50"
                      >
                        Record Response
                      </button>
                      <button
                        onClick={() => {
                          setWorkflowAction({
                            action: "patron_notification",
                            data: { notification_date: selectedRequest.patron_notification_date },
                          })
                          setShowWorkflowModal(true)
                        }}
                        className="px-3 py-2 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-lg text-sm font-medium hover:bg-purple-200 dark:hover:bg-purple-900/50"
                      >
                        Notify Patron
                      </button>
                    </div>
                  </div>

                  {/* Request Details */}
                  <div className="bg-brand-white dark:bg-earth-700/30 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">Request Details</h3>
                    <div className="space-y-2">
                      <DetailField label="Tracking Number" value={selectedRequest.tracking_number} icon={<FileText className="w-4 h-4" />} />
                      <DetailField label="Agency" value={selectedRequest.requesting_agency} icon={<Shield className="w-4 h-4" />} />
                      <DetailField label="Request Type" value={selectedRequest.request_type.replace(/_/g, " ")} />
                      <DetailField label="Date Received" value={formatDate(selectedRequest.date_received)} icon={<Clock className="w-4 h-4" />} />
                      <DetailField label="Data Requested" value={selectedRequest.data_requested} />
                      {selectedRequest.patron_name_on_request && (
                        <DetailField label="Patron Name" value={selectedRequest.patron_name_on_request} icon={<Users className="w-4 h-4" />} />
                      )}
                    </div>
                  </div>

                  {/* Legal Review */}
                  <div className="bg-brand-white dark:bg-earth-700/30 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                      <Gavel className="w-5 h-5" />
                      Legal Review
                    </h3>
                    <div className="space-y-2">
                      <div className="py-3">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedRequest.legal_review_status)}`}>
                          {selectedRequest.legal_review_status.replace(/_/g, " ")}
                        </span>
                      </div>
                      {selectedRequest.legal_review_notes && (
                        <DetailField label="Review Notes" value={selectedRequest.legal_review_notes} />
                      )}
                      {selectedRequest.denial_reason && (
                        <DetailField label="Denial Reason" value={selectedRequest.denial_reason} icon={<AlertCircle className="w-4 h-4" />} />
                      )}
                    </div>
                  </div>

                  {/* Response */}
                  {selectedRequest.response_summary && (
                    <div className="bg-brand-white dark:bg-earth-700/30 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                      <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">Response</h3>
                      <div className="space-y-2">
                        {selectedRequest.response_date && (
                          <DetailField label="Response Date" value={formatDate(selectedRequest.response_date)} icon={<Clock className="w-4 h-4" />} />
                        )}
                        <DetailField label="Summary" value={selectedRequest.response_summary} />
                      </div>
                    </div>
                  )}

                  {/* Patron Notification */}
                  {selectedRequest.patron_notification_date && (
                    <div className="bg-brand-white dark:bg-earth-700/30 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                      <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">Patron Notification</h3>
                      <DetailField label="Notification Date" value={formatDate(selectedRequest.patron_notification_date)} icon={<Clock className="w-4 h-4" />} />
                    </div>
                  )}
                </div>
              ) : detailTab === "checklist" ? (
                // Checklist Tab
                <div className="space-y-4">
                  {checklist.length === 0 ? (
                    <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">
                      <CheckSquare className="w-12 h-12 mx-auto opacity-50 mb-3" />
                      <p>No checklist items</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {checklist.map((item) => (
                        <div key={item.id} className="flex items-start gap-3 p-3 border border-brand-border dark:border-earth-700 rounded-lg">
                          <input
                            type="checkbox"
                            checked={item.completed}
                            onChange={(e) => handleChecklistToggle(item.id, e.target.checked)}
                            className="mt-1 w-5 h-5 text-brand-accent rounded"
                          />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className={`font-medium ${item.completed ? "line-through text-brand-dark/50 dark:text-brand-cream/70" : "text-brand-dark dark:text-brand-cream"}`}>
                                {item.name}
                              </p>
                              {item.required && (
                                <span className="px-2 py-1 text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded">
                                  Required
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                                {item.description}
                              </p>
                            )}
                            {item.completed && item.completed_date && (
                              <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-2">
                                Completed {formatDate(item.completed_date)}
                                {item.completed_by && ` by ${item.completed_by}`}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Note Section */}
                  <div className="mt-6 pt-6 border-t border-brand-border dark:border-earth-700">
                    <h4 className="font-medium text-brand-dark dark:text-brand-cream mb-3">Add Note</h4>
                    <div className="space-y-3">
                      <textarea
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        rows={3}
                        placeholder={t('admin.adminLawEnforcement.addANoteToThis')}
                        className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                      />
                      <button
                        onClick={handleAddNote}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90"
                      >
                        <Send className="w-4 h-4" />
                        Add Note
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                // Audit Log Tab
                <div className="space-y-4">
                  {auditLog.length === 0 ? (
                    <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">
                      <Activity className="w-12 h-12 mx-auto opacity-50 mb-3" />
                      <p>{t('admin.adminLawEnforcement.noAuditLogEntries')}</p>
                    </div>
                  ) : (
                    <div className="relative">
                      {/* Timeline */}
                      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-brand-border dark:bg-earth-700" />
                      <div className="space-y-6 pl-12">
                        {auditLog.map((entry, idx) => (
                          <div key={entry.id} className="relative">
                            <div className="absolute -left-8 top-2 w-4 h-4 bg-brand-accent rounded-full border-4 border-brand-white dark:border-earth-800" />
                            <div className="bg-brand-cream dark:bg-earth-700/30 rounded-lg p-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1">
                                  <p className="font-medium text-brand-dark dark:text-brand-cream">
                                    {entry.action}
                                  </p>
                                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                                    {entry.actor} ({entry.actor_role})
                                  </p>
                                  {entry.change_summary && (
                                    <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-2">
                                      {entry.change_summary}
                                    </p>
                                  )}
                                </div>
                                <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70 whitespace-nowrap">
                                  {new Date(entry.timestamp).toLocaleString("en-US", {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-lg w-full max-h-[90vh] overflow-auto">
            <div className="p-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                Log New Law Enforcement Request
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Requesting Agency <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newRequest.requesting_agency}
                  onChange={(e) => setNewRequest({ ...newRequest, requesting_agency: e.target.value })}
                  placeholder="e.g., Local Police Department"
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Date Received <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={newRequest.date_received}
                    onChange={(e) => setNewRequest({ ...newRequest, date_received: e.target.value })}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Request Type
                  </label>
                  <select
                    value={newRequest.request_type}
                    onChange={(e) => setNewRequest({ ...newRequest, request_type: e.target.value })}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  >
                    <option value="subpoena">Subpoena</option>
                    <option value="warrant">Warrant</option>
                    <option value="court_order">Court Order</option>
                    <option value="informal">Informal Request</option>
                    <option value="national_security_letter">National Security Letter</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Data Requested <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={newRequest.data_requested}
                  onChange={(e) => setNewRequest({ ...newRequest, data_requested: e.target.value })}
                  rows={2}
                  placeholder={t('admin.adminLawEnforcement.descriptionOfDataBeingRequested')}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Patron Name on Request
                </label>
                <input
                  type="text"
                  value={newRequest.patron_name_on_request}
                  onChange={(e) => setNewRequest({ ...newRequest, patron_name_on_request: e.target.value })}
                  placeholder={t('admin.adminLawEnforcement.nameAsItAppearsOn')}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Officer Name
                  </label>
                  <input
                    type="text"
                    value={newRequest.requesting_officer_name}
                    onChange={(e) => setNewRequest({ ...newRequest, requesting_officer_name: e.target.value })}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Badge Number
                  </label>
                  <input
                    type="text"
                    value={newRequest.requesting_officer_badge}
                    onChange={(e) => setNewRequest({ ...newRequest, requesting_officer_badge: e.target.value })}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Description
                </label>
                <textarea
                  value={newRequest.description}
                  onChange={(e) => setNewRequest({ ...newRequest, description: e.target.value })}
                  rows={2}
                  placeholder={t('admin.adminLawEnforcement.additionalDescriptionOfTheRequest')}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                />
              </div>
            </div>
            <div className="p-4 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateRequest}
                className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90"
              >
                <Save className="w-4 h-4" />
                Create Request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workflow Action Modal */}
      <WorkflowActionModal />
    </StaffLayout>
  )
}