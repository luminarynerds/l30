import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  getPrivacyAuditLogs,
  getActionLabel,
  getResourceTypeLabel,
  getPrivacyLabel,
  checkCanRevert,
  revertAuditAction,
  RESOURCE_TYPES,
  AUDIT_ACTIONS,
  PrivacyAuditLog,
  CanRevertResponse,
} from "../services/audit-log-api"
import {
  FileText,
  Search,
  Loader2,
  RefreshCw,
  Filter,
  ChevronLeft,
  ChevronRight,
  User,
  Globe,
  ArrowRight,
  Clock,
  X,
  Undo2,
  RotateCcw,
  AlertTriangle,
} from "lucide-react"
import toast from "react-hot-toast"

export default function StaffAuditLogPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // Data state
  const [logs, setLogs] = useState<PrivacyAuditLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // Filters
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [userEmail, setUserEmail] = useState("")
  const [resourceType, setResourceType] = useState("")
  const [action, setAction] = useState("")
  const [daysBack, setDaysBack] = useState(30)
  const [showFilters, setShowFilters] = useState(false)

  // Selected log detail
  const [selectedLog, setSelectedLog] = useState<PrivacyAuditLog | null>(null)

  // Revert functionality state
  const [revertStatus, setRevertStatus] = useState<CanRevertResponse | null>(null)
  const [isCheckingRevert, setIsCheckingRevert] = useState(false)
  const [isReverting, setIsReverting] = useState(false)
  const [showRevertConfirm, setShowRevertConfirm] = useState(false)

  // Auth check
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Fetch logs
  const fetchLogs = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await getPrivacyAuditLogs(token, {
        user_email: userEmail || undefined,
        resource_type: resourceType || undefined,
        action: action || undefined,
        days_back: daysBack,
        page,
        page_size: pageSize,
      })
      setLogs(response.logs)
      setTotal(response.total)
      setTotalPages(response.total_pages)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load audit logs")
    } finally {
      setIsLoading(false)
    }
  }, [token, userEmail, resourceType, action, daysBack, page, pageSize])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchLogs()
    }
  }, [token, isAuthenticated, fetchLogs])

  const handleSearch = () => {
    setPage(1)
    fetchLogs()
  }

  const clearFilters = () => {
    setUserEmail("")
    setResourceType("")
    setAction("")
    setDaysBack(30)
    setPage(1)
  }

  // Check if current user is an admin (can revert actions)
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"

  // Check if selected log can be reverted when modal opens
  const checkRevertStatus = useCallback(async (logId: number) => {
    if (!token || !isAdmin) return
    setIsCheckingRevert(true)
    setRevertStatus(null)
    try {
      const status = await checkCanRevert(token, logId)
      setRevertStatus(status)
    } catch (error) {
      setRevertStatus({ can_revert: false, reason: "Failed to check revert status" })
    } finally {
      setIsCheckingRevert(false)
    }
  }, [token, isAdmin])

  // Handle opening the detail modal
  const handleSelectLog = (log: PrivacyAuditLog) => {
    setSelectedLog(log)
    setShowRevertConfirm(false)
    setRevertStatus(null)
    if (isAdmin) {
      checkRevertStatus(log.id)
    }
  }

  // Handle closing the detail modal
  const handleCloseModal = () => {
    setSelectedLog(null)
    setShowRevertConfirm(false)
    setRevertStatus(null)
  }

  // Handle revert action
  const handleRevert = async () => {
    if (!token || !selectedLog) return
    setIsReverting(true)
    try {
      const result = await revertAuditAction(token, selectedLog.id)
      if (result.success) {
        toast.success(result.message || "Action reverted successfully")
        handleCloseModal()
        fetchLogs() // Refresh the log list
      } else {
        toast.error(result.message || "Failed to revert action")
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to revert action")
    } finally {
      setIsReverting(false)
      setShowRevertConfirm(false)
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
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!isAuthenticated || !user || user.role === "PATRON") {
    return <></>
  }

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="audit-logs" />

        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Privacy Audit Logs
              </h1>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/80">
                Track privacy setting changes across the system
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
                  showFilters
                    ? "bg-lsc-orange text-white"
                    : "text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20"
                }`}
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
              <button
                onClick={fetchLogs}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    User Email
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" />
                    <input
                      type="text"
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      placeholder="Search by email..."
                      className="w-full pl-10 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Resource Type
                  </label>
                  <select
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value)}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    <option value="">All Types</option>
                    {RESOURCE_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Action
                  </label>
                  <select
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    <option value="">All Actions</option>
                    {AUDIT_ACTIONS.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Days Back
                  </label>
                  <select
                    value={daysBack}
                    onChange={(e) => setDaysBack(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    <option value={7}>Last 7 days</option>
                    <option value={30}>Last 30 days</option>
                    <option value={90}>Last 90 days</option>
                    <option value={180}>Last 180 days</option>
                    <option value={365}>Last year</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-4">
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                >
                  Clear Filters
                </button>
                <button
                  onClick={handleSearch}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors"
                >
                  <Search className="w-4 h-4" />
                  Search
                </button>
              </div>
            </div>
          )}

          {/* Results summary */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
              Showing {logs.length} of {total} audit log entries
            </p>
          </div>

          {/* Logs table */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
              </div>
            ) : logs.length === 0 ? (
              <div className="p-8 text-center">
                <FileText className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  No Audit Logs Found
                </h3>
                <p className="text-lsc-dark/60 dark:text-lsc-cream/80">
                  No privacy changes found matching your filters.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-lsc-cream dark:bg-earth-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                        Time
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                        User
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                        Action
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                        Resource
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                        Change
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                        IP Address
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                    {logs.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => handleSelectLog(log)}
                        className="hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                            <Clock className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" />
                            {formatDate(log.created_at)}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" />
                            <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                              {log.user_email || `User #${log.user_id}`}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
                              {getActionLabel(log.action)}
                            </span>
                            {log.reverted_from_log_id && (
                              <span className="flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
                                <RotateCcw className="w-3 h-3" />
                                Reverted #{log.reverted_from_log_id}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                            {getResourceTypeLabel(log.resource_type)}
                            {log.resource_id && ` #${log.resource_id}`}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                              {getPrivacyLabel(log.old_privacy)}
                            </span>
                            <ArrowRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" />
                            <span className="px-2 py-0.5 rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
                              {getPrivacyLabel(log.new_privacy)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                            <Globe className="w-4 h-4" />
                            {log.ip_address || "Unknown"}
                          </div>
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
                <div className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                  Page {page} of {totalPages}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="p-2 text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className="p-2 text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Audit Log Details
              </h3>
              <button
                onClick={handleCloseModal}
                className="p-1 text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 uppercase">Log ID</p>
                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{selectedLog.id}</p>
                </div>
                <div>
                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 uppercase">Timestamp</p>
                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    {formatDate(selectedLog.created_at)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 uppercase">User</p>
                <div className="flex items-center gap-2 mt-1">
                  <User className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                    {selectedLog.user_email || "Unknown"}
                  </span>
                  <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                    (ID: {selectedLog.user_id})
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 uppercase">Action</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-block px-3 py-1 text-sm font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
                    {getActionLabel(selectedLog.action)}
                  </span>
                  {selectedLog.reverted_from_log_id && (
                    <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
                      <RotateCcw className="w-3 h-3" />
                      Reverted from #{selectedLog.reverted_from_log_id}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 uppercase">Resource</p>
                <p className="text-sm text-lsc-dark dark:text-lsc-cream mt-1">
                  {getResourceTypeLabel(selectedLog.resource_type)}
                  {selectedLog.resource_id && (
                    <span className="text-lsc-dark/60 dark:text-lsc-cream/60">
                      {" "}(ID: {selectedLog.resource_id})
                    </span>
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 uppercase">Privacy Change</p>
                <div className="flex items-center gap-3 mt-2 p-3 bg-lsc-cream/50 dark:bg-lsc-brown/20 rounded-lg">
                  <div className="text-center">
                    <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">Before</p>
                    <span className="inline-block mt-1 px-3 py-1 text-sm font-medium rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                      {getPrivacyLabel(selectedLog.old_privacy)}
                    </span>
                  </div>
                  <ArrowRight className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" />
                  <div className="text-center">
                    <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">After</p>
                    <span className="inline-block mt-1 px-3 py-1 text-sm font-medium rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
                      {getPrivacyLabel(selectedLog.new_privacy)}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 uppercase">IP Address</p>
                <div className="flex items-center gap-2 mt-1">
                  <Globe className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                    {selectedLog.ip_address || "Not recorded"}
                  </span>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-between items-center">
              {/* Revert button - only shown for ADMIN and SUPER_ADMIN */}
              {isAdmin && (
                <div className="relative group">
                  <button
                    onClick={() => setShowRevertConfirm(true)}
                    disabled={isCheckingRevert || !revertStatus?.can_revert}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      isCheckingRevert || !revertStatus?.can_revert
                        ? "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 cursor-not-allowed"
                        : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/50"
                    }`}
                  >
                    {isCheckingRevert ? (
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    ) : (
                      <Undo2 className="w-4 h-4" />
                    )}
                    Undo This Change
                  </button>
                  {/* Tooltip for disabled state */}
                  {!isCheckingRevert && revertStatus && !revertStatus.can_revert && (
                    <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
                      <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 max-w-xs whitespace-nowrap shadow-lg">
                        {revertStatus.reason || "This action cannot be reverted"}
                        <div className="absolute top-full left-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900" />
                      </div>
                    </div>
                  )}
                </div>
              )}
              {!isAdmin && <div />}
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revert Confirmation Modal */}
      {showRevertConfirm && selectedLog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  Confirm Revert
                </h3>
              </div>
            </div>
            <div className="p-4 space-y-4">
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                Are you sure you want to undo this privacy change?
              </p>
              <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/20 rounded-lg">
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 uppercase mb-2">This will change</p>
                <div className="flex items-center gap-3 text-sm">
                  <span className="px-2 py-0.5 rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
                    {getPrivacyLabel(selectedLog.new_privacy)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" />
                  <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                    {getPrivacyLabel(selectedLog.old_privacy)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                This action will create a new audit log entry recording the revert.
              </p>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => setShowRevertConfirm(false)}
                disabled={isReverting}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleRevert}
                disabled={isReverting}
                className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-50"
              >
                {isReverting ? (
                  <>
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    Reverting...
                  </>
                ) : (
                  <>
                    <Undo2 className="w-4 h-4" />
                    Yes, Revert
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
