import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  AlertTriangle, Loader2, RefreshCw, MessageSquare, CheckCircle,
  Filter, ChevronDown, ChevronUp, Search, X, FileText, XCircle,
} from "lucide-react"
import toast from "react-hot-toast"
import { Modal } from "../components/ui/Modal"
import {
  listUnifiedItemIssues,
  updateItemIssueStatus,
  bulkUpdateItemIssueStatuses,
  contactPatronAboutIssue,
  getUnifiedIssuesSummary,
  type UnifiedItemIssue,
  type UnifiedIssueType,
} from "../api/staff-api"
import { formatDate, formatDateTime, formatCurrency } from "../utils/format-utils"

interface StatusUpdateRequest {
  issueId: number
  issueType: UnifiedIssueType
  newStatus: string
  notes: string
}

export default function ItemIssuesUnifiedPage(): React.ReactElement {
  const { user, token, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Filter states
  const [selectedIssueTypes, setSelectedIssueTypes] = useState<UnifiedIssueType[]>(["lost", "damaged", "claims"])
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [daysAgoFilter, setDaysAgoFilter] = useState<number | undefined>(undefined)
  const [sortBy, setSortBy] = useState("reported_at")
  const [sortOrder, setSortOrder] = useState("desc")

  // Pagination
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(50)

  // Selection
  const [selectedIssues, setSelectedIssues] = useState<number[]>([])
  const [expandedIssue, setExpandedIssue] = useState<number | null>(null)

  // Modal states
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [showBulkStatusModal, setShowBulkStatusModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)
  const [showFilterPanel, setShowFilterPanel] = useState(false)

  // Form states
  const [statusUpdateForm, setStatusUpdateForm] = useState<StatusUpdateRequest | null>(null)
  const [bulkNewStatus, setBulkNewStatus] = useState("")
  const [bulkNotes, setBulkNotes] = useState("")
  const [contactMessage, setContactMessage] = useState("")
  const [sendEmail, setSendEmail] = useState(true)

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, user, navigate])

  // Fetch unified issues
  const { data: issuesData, isLoading, refetch } = useQuery({
    queryKey: [
      "unified-item-issues",
      selectedIssueTypes,
      selectedStatuses,
      daysAgoFilter,
      sortBy,
      sortOrder,
      page,
      pageSize,
    ],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, limit: pageSize, offset: 0 }
      return await listUnifiedItemIssues(token, {
        issue_types: selectedIssueTypes,
        statuses: selectedStatuses.length > 0 ? selectedStatuses : undefined,
        days_ago: daysAgoFilter,
        limit: pageSize,
        offset: page * pageSize,
        sort_by: sortBy,
        sort_order: sortOrder,
      })
    },
    enabled: !!token,
  })

  // Fetch summary
  const { data: summary } = useQuery({
    queryKey: ["unified-issues-summary"],
    queryFn: async () => {
      if (!token) return null
      return await getUnifiedIssuesSummary(token)
    },
    enabled: !!token,
  })

  // Status update mutation
  const updateStatusMutation = useMutation({
    mutationFn: async (req: StatusUpdateRequest) => {
      if (!token) throw new Error("Not authenticated")
      return await updateItemIssueStatus(token, req.issueId, req.issueType, {
        status: req.newStatus,
        notes: req.notes || undefined,
      })
    },
    onSuccess: () => {
      toast.success("Status updated")
      queryClient.invalidateQueries({ queryKey: ["unified-item-issues"] })
      queryClient.invalidateQueries({ queryKey: ["unified-issues-summary"] })
      setShowStatusModal(false)
      setStatusUpdateForm(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Bulk status update mutation
  const bulkStatusMutation = useMutation({
    mutationFn: async () => {
      if (!token) throw new Error("Not authenticated")
      const updates = selectedIssues.flatMap((issueId) => {
        const issue = issuesData?.items.find((i) => i.id === issueId)
        if (!issue) return []
        return {
          id: issueId,
          issue_type: issue.issue_type,
          status: bulkNewStatus,
          notes: bulkNotes || undefined,
        }
      })
      return await bulkUpdateItemIssueStatuses(token, updates)
    },
    onSuccess: () => {
      toast.success("Bulk status update completed")
      queryClient.invalidateQueries({ queryKey: ["unified-item-issues"] })
      queryClient.invalidateQueries({ queryKey: ["unified-issues-summary"] })
      setShowBulkStatusModal(false)
      setSelectedIssues([])
      setBulkNewStatus("")
      setBulkNotes("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Contact patron mutation
  const contactPatronMutation = useMutation({
    mutationFn: async (issueId: number) => {
      if (!token) throw new Error("Not authenticated")
      const issue = issuesData?.items.find((i) => i.id === issueId)
      if (!issue) throw new Error("Issue not found")
      return await contactPatronAboutIssue(token, issueId, issue.issue_type, {
        message: contactMessage,
        send_email: sendEmail,
      })
    },
    onSuccess: (result) => {
      toast.success(`Ready to message ${result.patron_name}`)
      window.open(result.messaging_url, "_blank")
      setShowContactModal(false)
      setContactMessage("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const handleToggleIssueType = (type: UnifiedIssueType) => {
    setSelectedIssueTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    )
    setPage(0)
  }

  const handleToggleStatus = (status: string) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    )
    setPage(0)
  }

  const handleSelectIssue = (issueId: number) => {
    setSelectedIssues((prev) =>
      prev.includes(issueId) ? prev.filter((id) => id !== issueId) : [...prev, issueId]
    )
  }

  const handleSelectAll = () => {
    if (issuesData?.items) {
      if (selectedIssues.length === issuesData.items.length) {
        setSelectedIssues([])
      } else {
        setSelectedIssues(issuesData.items.map((i) => i.id))
      }
    }
  }

  const getStatusColor = (status: string): string => {
    if (["reported"].includes(status)) return "bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100"
    if (["claimed", "under_review", "search_in_progress", "assessment_pending"].includes(status))
      return "bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100"
    if (["resolved", "approved", "denied", "found", "written_off", "repaired", "withdrawn"].includes(status))
      return "bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100"
    return "bg-earth-100 text-earth-900 dark:bg-earth-800 dark:text-earth-100"
  }

  const getTypeColor = (type: UnifiedIssueType): string => {
    switch (type) {
      case "lost":
        return "bg-red-100 text-red-900 dark:bg-red-900 dark:text-red-100"
      case "damaged":
        return "bg-orange-100 text-orange-900 dark:bg-orange-900 dark:text-orange-100"
      case "claims":
        return "bg-purple-100 text-purple-900 dark:bg-purple-900 dark:text-purple-100"
    }
  }

  const allIssues = issuesData?.items || []
  const totalCount = issuesData?.total || 0

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-earth-900">
      <StaffSidebar />

      <div className="pl-64 p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Item Issues Operations
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            Unified view of lost, damaged, and claims-returned items
          </p>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Issues</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{summary.total}</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Lost Items</p>
              <p className="text-2xl font-bold text-red-600">{summary.by_type.lost}</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Damaged Items</p>
              <p className="text-2xl font-bold text-orange-600">{summary.by_type.damaged}</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Claims</p>
              <p className="text-2xl font-bold text-purple-600">{summary.by_type.claims}</p>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/30" />
              <input
                type="text"
                placeholder="Search by item title or patron name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <button
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 hover:bg-lsc-gray dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 rounded-lg bg-lsc-blue hover:bg-lsc-blue-dark text-lsc-white flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* Filter Panel */}
          {showFilterPanel && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 space-y-4">
              <div>
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Issue Type</h3>
                <div className="flex flex-wrap gap-2">
                  {(["lost", "damaged", "claims"] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => handleToggleIssueType(type)}
                      className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${
                        selectedIssueTypes.includes(type)
                          ? getTypeColor(type)
                          : "bg-lsc-gray dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Status</h3>
                <div className="flex flex-wrap gap-2">
                  {["reported", "claimed", "resolved"].map((status) => (
                    <button
                      key={status}
                      onClick={() => handleToggleStatus(status)}
                      className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${
                        selectedStatuses.includes(status)
                          ? getStatusColor(status)
                          : "bg-lsc-gray dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Days Ago
                </label>
                <select
                  value={daysAgoFilter || ""}
                  onChange={(e) => setDaysAgoFilter(e.target.value ? parseInt(e.target.value) : undefined)}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">All time</option>
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Bulk Actions */}
        {selectedIssues.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 flex items-center justify-between">
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              {selectedIssues.length} item(s) selected
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setShowBulkStatusModal(true)}
                className="px-4 py-2 rounded-lg bg-lsc-blue hover:bg-lsc-blue-dark text-lsc-white text-sm font-medium"
              >
                Update Status
              </button>
              <button
                onClick={() => setSelectedIssues([])}
                className="px-4 py-2 rounded-lg bg-lsc-gray dark:bg-earth-700 hover:bg-lsc-gray-dark text-lsc-dark dark:text-lsc-cream text-sm font-medium"
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}

        {/* Issues Table */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-lsc-blue" />
            </div>
          ) : allIssues.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No issues found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-lsc-border dark:border-earth-700 bg-lsc-gray dark:bg-earth-700">
                    <th className="px-4 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedIssues.length === allIssues.length && allIssues.length > 0}
                        onChange={handleSelectAll}
                        className="rounded"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Item
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Patron
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Reported
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {allIssues.map((issue) => (
                    <tr
                      key={`${issue.issue_type}-${issue.id}`}
                      className="border-b border-lsc-border dark:border-earth-700 hover:bg-lsc-gray dark:hover:bg-earth-700 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIssues.includes(issue.id)}
                          onChange={() => handleSelectIssue(issue.id)}
                          className="rounded"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium capitalize ${getTypeColor(issue.issue_type)}`}>
                          {issue.issue_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark dark:text-lsc-cream max-w-xs truncate">
                        {issue.item_title || "N/A"}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark dark:text-lsc-cream">
                        {issue.patron_name || "N/A"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(issue.status)}`}>
                          {issue.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark dark:text-lsc-cream">
                        {formatDate(issue.reported_at)} ({issue.days_since_reported}d ago)
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          onClick={() => {
                            setStatusUpdateForm({
                              issueId: issue.id,
                              issueType: issue.issue_type,
                              newStatus: "",
                              notes: "",
                            })
                            setShowStatusModal(true)
                          }}
                          className="px-3 py-1 rounded text-sm bg-lsc-blue hover:bg-lsc-blue-dark text-lsc-white"
                        >
                          Status
                        </button>
                        <button
                          onClick={() => {
                            contactPatronMutation.mutate(issue.id)
                          }}
                          disabled={!issue.patron_email}
                          className="px-3 py-1 rounded text-sm bg-lsc-green hover:bg-lsc-green-dark text-lsc-white disabled:opacity-50"
                        >
                          <MessageSquare className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalCount > 0 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, totalCount)} of {totalCount} items
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="px-4 py-2 rounded-lg bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={(page + 1) * pageSize >= totalCount}
                className="px-4 py-2 rounded-lg bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Status Update Modal */}
      {showStatusModal && statusUpdateForm && (
        <Modal onClose={() => setShowStatusModal(false)}>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">Update Status</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  New Status
                </label>
                <select
                  value={statusUpdateForm.newStatus}
                  onChange={(e) =>
                    setStatusUpdateForm({
                      ...statusUpdateForm,
                      newStatus: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">Select a status...</option>
                  <option value="reported">Reported</option>
                  <option value="claimed">Claimed</option>
                  <option value="resolved">Resolved</option>
                  {statusUpdateForm.issueType === "damaged" && <option value="in_mending">In Mending</option>}
                  {statusUpdateForm.issueType === "claims" && <option value="under_review">Under Review</option>}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Notes (optional)
                </label>
                <textarea
                  value={statusUpdateForm.notes}
                  onChange={(e) =>
                    setStatusUpdateForm({
                      ...statusUpdateForm,
                      notes: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  rows={3}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => updateStatusMutation.mutate(statusUpdateForm)}
                  disabled={!statusUpdateForm.newStatus || updateStatusMutation.isPending}
                  className="flex-1 px-4 py-2 rounded-lg bg-lsc-blue hover:bg-lsc-blue-dark text-lsc-white font-medium disabled:opacity-50"
                >
                  {updateStatusMutation.isPending ? "Updating..." : "Update"}
                </button>
                <button
                  onClick={() => setShowStatusModal(false)}
                  className="flex-1 px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Bulk Status Update Modal */}
      {showBulkStatusModal && (
        <Modal onClose={() => setShowBulkStatusModal(false)}>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Bulk Update Status ({selectedIssues.length} items)
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  New Status for All
                </label>
                <select
                  value={bulkNewStatus}
                  onChange={(e) => setBulkNewStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">Select a status...</option>
                  <option value="reported">Reported</option>
                  <option value="claimed">Claimed</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Notes (optional)
                </label>
                <textarea
                  value={bulkNotes}
                  onChange={(e) => setBulkNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  rows={3}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => bulkStatusMutation.mutate()}
                  disabled={!bulkNewStatus || bulkStatusMutation.isPending}
                  className="flex-1 px-4 py-2 rounded-lg bg-lsc-blue hover:bg-lsc-blue-dark text-lsc-white font-medium disabled:opacity-50"
                >
                  {bulkStatusMutation.isPending ? "Updating..." : "Update All"}
                </button>
                <button
                  onClick={() => setShowBulkStatusModal(false)}
                  className="flex-1 px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
