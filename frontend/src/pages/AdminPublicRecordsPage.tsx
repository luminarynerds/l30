import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  FileText,
  Search,
  Filter,
  RefreshCw,
  Loader2,
  Plus,
  Clock,
  CheckCircle,
  AlertCircle,
  Download,
  ChevronLeft,
  ChevronRight,
  X,
  Save,
  Calendar,
  Mail,
  User,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

interface PublicRecordsRequest {
  id: number
  tracking_number: string
  requester_name: string
  requester_email?: string
  requester_organization?: string
  request_type: string
  description: string
  status: string
  date_received: string
  date_due?: string
  date_completed?: string
  assigned_to_id?: number
  assigned_to_name?: string
  response_format?: string
  estimated_fee?: number
  fee_paid?: number
  created_at: string
}

interface PublicRecordsStats {
  total_requests: number
  pending: number
  in_progress: number
  completed: number
  overdue: number
  this_month: number
}

export default function AdminPublicRecordsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [requests, setRequests] = useState<PublicRecordsRequest[]>([])
  const [stats, setStats] = useState<PublicRecordsStats | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newRequest, setNewRequest] = useState({
    requester_name: "",
    requester_email: "",
    requester_organization: "",
    request_type: "general",
    description: "",
    response_format: "electronic",
  })

  const pageSize = 20

  useEffect(() => {
    if (!authLoading && (!user || !["STAFF", "ADMIN", "SUPER_ADMIN", "DIRECTOR"].includes(user.role))) {
      toast.error("Staff access required")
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
      if (statusFilter) params.set("status", statusFilter)

      const response = await fetch(`${API_BASE}/public-records/requests?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch requests")
      const data = await response.json()
      setRequests(data.items || [])
      setTotalPages(Math.ceil((data.total || 0) / pageSize))
    } catch (error: unknown) {
      toast.error(t('admin.adminPublicRecords.failedToLoadPublicRecords'))
    } finally {
      setIsLoading(false)
    }
  }, [token, page, statusFilter])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/public-records/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch stats")
      const data = await response.json()
      setStats(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchRequests()
      fetchStats()
    }
  }, [token, isAuthenticated, fetchRequests, fetchStats])

  const handleCreateRequest = async () => {
    if (!token || !newRequest.requester_name || !newRequest.description) {
      toast.error(t('admin.adminPublicRecords.nameAndDescriptionAreRequired'))
      return
    }
    try {
      const response = await fetch(`${API_BASE}/public-records/requests`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requester_name: newRequest.requester_name,
          requester_email: newRequest.requester_email || undefined,
          requester_organization: newRequest.requester_organization || undefined,
          request_type: newRequest.request_type,
          description: newRequest.description,
          response_format: newRequest.response_format,
        }),
      })
      if (!response.ok) throw new Error("Failed to create request")
      toast.success("Request created successfully")
      setShowCreateModal(false)
      setNewRequest({
        requester_name: "",
        requester_email: "",
        requester_organization: "",
        request_type: "general",
        description: "",
        response_format: "electronic",
      })
      fetchRequests()
      fetchStats()
    } catch (error: unknown) {
      toast.error(t('admin.adminPublicRecords.failedToCreateRequest'))
    }
  }

  const handleUpdateStatus = async (requestId: number, newStatus: string) => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/public-records/requests/${requestId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!response.ok) throw new Error("Failed to update status")
      toast.success("Status updated")
      fetchRequests()
      fetchStats()
    } catch (error: unknown) {
      toast.error(t('admin.adminPublicRecords.failedToUpdateStatus'))
    }
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30"
      case "pending":
      case "received":
        return "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30"
      case "in_progress":
        return "text-brand-accent dark:text-brand-accent-light bg-earth-100 dark:bg-earth-800/30"
      case "denied":
        return "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30"
      default:
        return "text-earth-600 dark:text-earth-300 bg-earth-100 dark:bg-earth-700"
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

  if (!user || !["STAFF", "ADMIN", "SUPER_ADMIN", "DIRECTOR"].includes(user.role)) {
    return <></>
  }

  return (
    <StaffLayout title="Public Records Requests">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                Public Records Requests
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Manage FOIA and public records requests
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
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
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
                  <span className="text-xs uppercase">Pending</span>
                </div>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {stats.pending}
                </p>
              </div>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <Search className="w-4 h-4" />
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
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-xs uppercase">Overdue</span>
                </div>
                <p className={`text-2xl font-bold ${stats.overdue > 0 ? "text-red-600 dark:text-red-400" : "text-brand-dark dark:text-brand-cream"}`}>
                  {stats.overdue}
                </p>
              </div>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs uppercase">This Month</span>
                </div>
                <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                  {stats.this_month}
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
              aria-label={t('admin.adminPublicRecords.filterByRequestStatus')}
              className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="denied">Denied</option>
            </select>
          </div>

          {/* Requests List */}
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
              </div>
            ) : requests.length === 0 ? (
              <div className="p-8 text-center">
                <FileText className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                  No Requests Found
                </h3>
                <p className="text-brand-dark/70 dark:text-brand-cream/80">
                  No public records requests match your criteria.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-brand-border dark:divide-earth-700">
                {requests.map((request) => (
                  <div key={request.id} className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-brand-dark dark:text-brand-cream">
                            {request.tracking_number}
                          </span>
                          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(request.status)}`}>
                            {request.status.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-2">
                          {request.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-brand-dark/50 dark:text-brand-cream/70">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {request.requester_name}
                          </span>
                          {request.requester_email && (
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {request.requester_email}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Received: {formatDate(request.date_received)}
                          </span>
                          {request.date_due && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Due: {formatDate(request.date_due)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {request.status === "pending" && (
                          <button
                            onClick={() => handleUpdateStatus(request.id, "in_progress")}
                            className="px-3 py-1.5 text-sm text-brand-accent dark:text-brand-accent-light hover:bg-earth-50 dark:bg-earth-800/20 dark:hover:bg-earth-800/20 rounded-lg"
                          >
                            Start
                          </button>
                        )}
                        {request.status === "in_progress" && (
                          <button
                            onClick={() => handleUpdateStatus(request.id, "completed")}
                            className="px-3 py-1.5 text-sm text-green-600 dark:text-green-400 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20 rounded-lg"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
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

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-lg w-full max-h-[90vh] overflow-auto">
            <div className="p-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                Log New Public Records Request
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
                  Requester Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newRequest.requester_name}
                  onChange={(e) => setNewRequest({ ...newRequest, requester_name: e.target.value })}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={newRequest.requester_email}
                    onChange={(e) => setNewRequest({ ...newRequest, requester_email: e.target.value })}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Organization
                  </label>
                  <input
                    type="text"
                    value={newRequest.requester_organization}
                    onChange={(e) => setNewRequest({ ...newRequest, requester_organization: e.target.value })}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Request Type
                  </label>
                  <select
                    value={newRequest.request_type}
                    onChange={(e) => setNewRequest({ ...newRequest, request_type: e.target.value })}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  >
                    <option value="general">General Request</option>
                    <option value="financial">Financial Records</option>
                    <option value="personnel">Personnel Records</option>
                    <option value="policy">Policy Documents</option>
                    <option value="statistics">Statistics</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Response Format
                  </label>
                  <select
                    value={newRequest.response_format}
                    onChange={(e) => setNewRequest({ ...newRequest, response_format: e.target.value })}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                  >
                    <option value="electronic">Electronic</option>
                    <option value="paper">Paper Copy</option>
                    <option value="inspect">Inspection Only</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={newRequest.description}
                  onChange={(e) => setNewRequest({ ...newRequest, description: e.target.value })}
                  rows={4}
                  placeholder={t('admin.adminPublicRecords.describeTheRecordsBeingRequested')}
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
      </div>
    </StaffLayout>
  )
}