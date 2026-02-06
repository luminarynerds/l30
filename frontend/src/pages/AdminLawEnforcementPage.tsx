import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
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
} from "lucide-react"
import toast from "react-hot-toast"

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

interface LEStats {
  total_requests: number
  pending_review: number
  in_progress: number
  completed: number
  this_year: number
}

export default function AdminLawEnforcementPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [requests, setRequests] = useState<LawEnforcementRequest[]>([])
  const [stats, setStats] = useState<LEStats | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newRequest, setNewRequest] = useState({
    requesting_agency: "",
    request_type: "subpoena",
    patron_name_on_request: "",
    requesting_officer_name: "",
    requesting_officer_badge: "",
    description: "",
  })

  const pageSize = 20

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && !["ADMIN", "SUPER_ADMIN", "DIRECTOR", "LEGAL"].includes(user.role)))) {
      toast.error("Director or Legal access required")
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

      const response = await fetch(`/api/v1/law-enforcement/requests?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch requests")
      const data = await response.json()
      setRequests(data.items || [])
      setTotalPages(Math.ceil((data.total || 0) / pageSize))
    } catch (error) {
      toast.error("Failed to load law enforcement requests")
    } finally {
      setIsLoading(false)
    }
  }, [token, page, statusFilter])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch("/api/v1/law-enforcement/stats", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch stats")
      const data = await response.json()
      setStats(data)
    } catch (error) {
      console.error("Failed to load stats:", error)
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchRequests()
      fetchStats()
    }
  }, [token, isAuthenticated, fetchRequests, fetchStats])

  const handleCreateRequest = async () => {
    if (!token || !newRequest.requesting_agency) {
      toast.error("Agency name is required")
      return
    }
    try {
      const response = await fetch("/api/v1/law-enforcement/requests", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requesting_agency: newRequest.requesting_agency,
          request_type: newRequest.request_type,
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
        patron_name_on_request: "",
        requesting_officer_name: "",
        requesting_officer_badge: "",
        description: "",
      })
      fetchRequests()
      fetchStats()
    } catch (error) {
      toast.error("Failed to create request")
    }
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
        return "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30"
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
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!isAuthenticated || !user || !["ADMIN", "SUPER_ADMIN", "DIRECTOR", "LEGAL"].includes(user.role)) {
    return <></>
  }

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="law-enforcement" />

        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Law Enforcement Requests
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Manage law enforcement requests for patron data
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  fetchRequests()
                  fetchStats()
                }}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
              >
                <Plus className="w-4 h-4" />
                New Request
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                  <FileText className="w-4 h-4" />
                  <span className="text-xs uppercase">Total</span>
                </div>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {stats.total_requests}
                </p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                  <Clock className="w-4 h-4" />
                  <span className="text-xs uppercase">Pending Review</span>
                </div>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {stats.pending_review}
                </p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                  <Scale className="w-4 h-4" />
                  <span className="text-xs uppercase">In Progress</span>
                </div>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {stats.in_progress}
                </p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-xs uppercase">Completed</span>
                </div>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {stats.completed}
                </p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                  <BarChart3 className="w-4 h-4" />
                  <span className="text-xs uppercase">This Year</span>
                </div>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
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
              aria-label="Filter by request status"
              className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="">All Statuses</option>
              <option value="received">Received</option>
              <option value="validating">Validating</option>
              <option value="legal_review">Legal Review</option>
              <option value="preparing_response">Preparing Response</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Requests Table */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : requests.length === 0 ? (
              <div className="p-8 text-center">
                <Shield className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  No Requests Found
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  No law enforcement requests match your criteria.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-lsc-cream dark:bg-earth-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                        Tracking #
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                        Agency
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                        Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                        Received
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                    {requests.map((request) => (
                      <tr key={request.id} className="hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20">
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-lsc-dark dark:text-lsc-cream">
                          {request.tracking_number}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-lsc-dark dark:text-lsc-cream">
                          {request.requesting_agency}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                            {request.request_type}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          {formatDate(request.date_received)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(request.workflow_status)}`}>
                            {request.workflow_status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            onClick={() => navigate(`/admin/law-enforcement/${request.id}`)}
                            className="text-lsc-orange dark:text-lsc-orange-light hover:underline text-sm"
                          >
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
              <div className="flex items-center justify-between px-4 py-3 border-t border-lsc-border dark:border-earth-700">
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Page {page} of {totalPages}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-auto">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Log New Law Enforcement Request
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Requesting Agency <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newRequest.requesting_agency}
                  onChange={(e) => setNewRequest({ ...newRequest, requesting_agency: e.target.value })}
                  placeholder="e.g., Local Police Department"
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Request Type
                </label>
                <select
                  value={newRequest.request_type}
                  onChange={(e) => setNewRequest({ ...newRequest, request_type: e.target.value })}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="subpoena">Subpoena</option>
                  <option value="warrant">Warrant</option>
                  <option value="court_order">Court Order</option>
                  <option value="informal">Informal Request</option>
                  <option value="national_security_letter">National Security Letter</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Patron Name on Request
                </label>
                <input
                  type="text"
                  value={newRequest.patron_name_on_request}
                  onChange={(e) => setNewRequest({ ...newRequest, patron_name_on_request: e.target.value })}
                  placeholder="Name as it appears on the request"
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Officer Name
                  </label>
                  <input
                    type="text"
                    value={newRequest.requesting_officer_name}
                    onChange={(e) => setNewRequest({ ...newRequest, requesting_officer_name: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Badge Number
                  </label>
                  <input
                    type="text"
                    value={newRequest.requesting_officer_badge}
                    onChange={(e) => setNewRequest({ ...newRequest, requesting_officer_badge: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Description
                </label>
                <textarea
                  value={newRequest.description}
                  onChange={(e) => setNewRequest({ ...newRequest, description: e.target.value })}
                  rows={3}
                  placeholder="Description of the request..."
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateRequest}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
              >
                <Save className="w-4 h-4" />
                Create Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
