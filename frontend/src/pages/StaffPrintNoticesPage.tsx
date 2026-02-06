import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  Mail, Loader2, Search, Plus, Clock, Calendar, Users, AlertTriangle,
  Package, BarChart3, Printer, RefreshCw, FileText, DollarSign, Send,
  X, Check, Eye, Download, Merge, ChevronRight, MailWarning, History,
  Settings, UserX, CheckCircle2, XCircle
} from "lucide-react"
import toast from "react-hot-toast"
import {
  listNotices,
  listBatches,
  getBatch,
  createBatch,
  addAllPendingToBatch,
  mergeBatchNotices,
  closeBatch,
  generateBatchPdfs,
  markBatchPrinted,
  markBatchMailed,
  markNoticeReturned,
  getNoticeHistory,
  getCostConfig,
  updateCostConfig,
  getCostSummary,
  getDashboardStats,
  getPatronsRequiringPrint,
  getNoticePdfUrl,
  getBatchManifestUrl,
  PrintNotice,
  PrintNoticeBatch,
  PrintNoticeBatchDetail,
  PrintNoticeHistory,
  PrintNoticeStatus,
  PrintNoticeBatchStatus,
  PrintNoticeType,
  DashboardStats,
  CostConfig,
  CostSummary,
  PatronRequiringPrint,
} from "../services/print-notices-api"

type TabId = "queue" | "batches" | "history" | "costs" | "patrons"

const NOTICE_TYPE_LABELS: Record<PrintNoticeType, string> = {
  overdue: "Overdue",
  fine: "Fine",
  hold_ready: "Hold Ready",
  account_expiring: "Account Expiring",
  general: "General",
}

const NOTICE_STATUS_LABELS: Record<PrintNoticeStatus, string> = {
  pending: "Pending",
  queued: "Queued",
  generated: "Generated",
  printed: "Printed",
  mailed: "Mailed",
  delivered: "Delivered",
  returned: "Returned",
  cancelled: "Cancelled",
}

const BATCH_STATUS_LABELS: Record<PrintNoticeBatchStatus, string> = {
  open: "Open",
  closed: "Closed",
  generating: "Generating",
  generated: "Generated",
  printed: "Printed",
  mailed: "Mailed",
  completed: "Completed",
}

export default function StaffPrintNoticesPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabId>("queue")
  const [searchQuery, setSearchQuery] = useState("")

  // Filter states
  const [noticeStatusFilter, setNoticeStatusFilter] = useState<PrintNoticeStatus | "">("")
  const [noticeTypeFilter, setNoticeTypeFilter] = useState<PrintNoticeType | "">("")
  const [batchStatusFilter, setBatchStatusFilter] = useState<PrintNoticeBatchStatus | "">("")

  // Modal states
  const [showBatchModal, setShowBatchModal] = useState(false)
  const [showBatchDetailModal, setShowBatchDetailModal] = useState(false)
  const [showReturnedModal, setShowReturnedModal] = useState(false)
  const [showCostConfigModal, setShowCostConfigModal] = useState(false)
  const [showNoticePreviewModal, setShowNoticePreviewModal] = useState(false)

  // Selected items
  const [selectedBatch, setSelectedBatch] = useState<PrintNoticeBatchDetail | null>(null)
  const [selectedNotice, setSelectedNotice] = useState<PrintNotice | null>(null)
  const [selectedNoticeIds, setSelectedNoticeIds] = useState<number[]>([])

  // Form states
  const [newBatchName, setNewBatchName] = useState("")
  const [newBatchAutoCloseHours, setNewBatchAutoCloseHours] = useState<number | undefined>(undefined)
  const [returnReason, setReturnReason] = useState("")
  const [updatePatronAddress, setUpdatePatronAddress] = useState(true)

  // Cost config form
  const [costConfigForm, setCostConfigForm] = useState<{
    cost_per_page: string
    first_class_letter: string
    first_class_large_envelope: string
    presort_standard: string
    large_envelope_page_threshold: string
    notes: string
  }>({
    cost_per_page: "",
    first_class_letter: "",
    first_class_large_envelope: "",
    presort_standard: "",
    large_envelope_page_threshold: "",
    notes: "",
  })

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Queries
  const { data: dashboardStats, isLoading: statsLoading, refetch: refetchStats } = useQuery({
    queryKey: ["print-notices-dashboard-stats"],
    queryFn: getDashboardStats,
    enabled: !!token,
  })

  const { data: noticesData, isLoading: noticesLoading, refetch: refetchNotices } = useQuery({
    queryKey: ["print-notices", noticeStatusFilter, noticeTypeFilter],
    queryFn: () => listNotices({
      status: noticeStatusFilter || undefined,
      notice_type: noticeTypeFilter || undefined,
      limit: 100,
    }),
    enabled: !!token && activeTab === "queue",
  })

  const { data: batchesData, isLoading: batchesLoading, refetch: refetchBatches } = useQuery({
    queryKey: ["print-notice-batches", batchStatusFilter],
    queryFn: () => listBatches({
      status: batchStatusFilter || undefined,
      limit: 100,
    }),
    enabled: !!token && activeTab === "batches",
  })

  const { data: historyData, isLoading: historyLoading, refetch: refetchHistory } = useQuery({
    queryKey: ["print-notice-history"],
    queryFn: () => getNoticeHistory({ limit: 100 }),
    enabled: !!token && activeTab === "history",
  })

  const { data: costConfig, isLoading: costConfigLoading } = useQuery({
    queryKey: ["print-notice-cost-config"],
    queryFn: getCostConfig,
    enabled: !!token && activeTab === "costs",
  })

  const { data: costSummary, isLoading: costSummaryLoading, refetch: refetchCostSummary } = useQuery({
    queryKey: ["print-notice-cost-summary"],
    queryFn: () => getCostSummary(),
    enabled: !!token && activeTab === "costs",
  })

  const { data: patronsData, isLoading: patronsLoading, refetch: refetchPatrons } = useQuery({
    queryKey: ["print-notice-patrons-requiring-print"],
    queryFn: getPatronsRequiringPrint,
    enabled: !!token && activeTab === "patrons",
  })

  // Mutations
  const createBatchMutation = useMutation({
    mutationFn: () => createBatch({
      name: newBatchName || undefined,
      auto_close_hours: newBatchAutoCloseHours,
    }),
    onSuccess: () => {
      toast.success("Batch created")
      refetchBatches()
      refetchStats()
      setShowBatchModal(false)
      setNewBatchName("")
      setNewBatchAutoCloseHours(undefined)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const addPendingToBatchMutation = useMutation({
    mutationFn: (batchId: number) => addAllPendingToBatch(batchId),
    onSuccess: (result) => {
      toast.success(`Added ${result.added_count} notices to batch`)
      refetchBatches()
      refetchNotices()
      refetchStats()
      if (selectedBatch) {
        loadBatchDetail(selectedBatch.id)
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const mergeBatchMutation = useMutation({
    mutationFn: (batchId: number) => mergeBatchNotices(batchId),
    onSuccess: (result) => {
      toast.success(`Merged ${result.merged_count} notices, saved $${result.total_savings.toFixed(2)}`)
      if (selectedBatch) {
        loadBatchDetail(selectedBatch.id)
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const closeBatchMutation = useMutation({
    mutationFn: (batchId: number) => closeBatch(batchId),
    onSuccess: () => {
      toast.success("Batch closed")
      refetchBatches()
      if (selectedBatch) {
        loadBatchDetail(selectedBatch.id)
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const generatePdfsMutation = useMutation({
    mutationFn: (batchId: number) => generateBatchPdfs(batchId),
    onSuccess: (result) => {
      toast.success(`Generated ${result.generated_count} PDFs (${result.total_pages} pages)`)
      refetchBatches()
      if (selectedBatch) {
        loadBatchDetail(selectedBatch.id)
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const markPrintedMutation = useMutation({
    mutationFn: (batchId: number) => markBatchPrinted(batchId),
    onSuccess: () => {
      toast.success("Batch marked as printed")
      refetchBatches()
      refetchStats()
      if (selectedBatch) {
        loadBatchDetail(selectedBatch.id)
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const markMailedMutation = useMutation({
    mutationFn: (batchId: number) => markBatchMailed(batchId),
    onSuccess: () => {
      toast.success("Batch marked as mailed")
      refetchBatches()
      refetchStats()
      refetchHistory()
      if (selectedBatch) {
        loadBatchDetail(selectedBatch.id)
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const markReturnedMutation = useMutation({
    mutationFn: ({ noticeId, reason, updateAddress }: { noticeId: number; reason: string; updateAddress: boolean }) =>
      markNoticeReturned(noticeId, reason, updateAddress),
    onSuccess: () => {
      toast.success("Notice marked as returned")
      refetchNotices()
      refetchHistory()
      refetchStats()
      setShowReturnedModal(false)
      setSelectedNotice(null)
      setReturnReason("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateCostConfigMutation = useMutation({
    mutationFn: () => updateCostConfig({
      cost_per_page: costConfigForm.cost_per_page ? parseFloat(costConfigForm.cost_per_page) : undefined,
      first_class_letter: costConfigForm.first_class_letter ? parseFloat(costConfigForm.first_class_letter) : undefined,
      first_class_large_envelope: costConfigForm.first_class_large_envelope ? parseFloat(costConfigForm.first_class_large_envelope) : undefined,
      presort_standard: costConfigForm.presort_standard ? parseFloat(costConfigForm.presort_standard) : undefined,
      large_envelope_page_threshold: costConfigForm.large_envelope_page_threshold ? parseInt(costConfigForm.large_envelope_page_threshold) : undefined,
      notes: costConfigForm.notes || undefined,
    }),
    onSuccess: () => {
      toast.success("Cost configuration updated")
      queryClient.invalidateQueries({ queryKey: ["print-notice-cost-config"] })
      setShowCostConfigModal(false)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const loadBatchDetail = async (batchId: number) => {
    try {
      const batch = await getBatch(batchId)
      setSelectedBatch(batch)
      setShowBatchDetailModal(true)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load batch")
    }
  }

  const handleRefresh = () => {
    refetchStats()
    if (activeTab === "queue") refetchNotices()
    if (activeTab === "batches") refetchBatches()
    if (activeTab === "history") refetchHistory()
    if (activeTab === "costs") refetchCostSummary()
    if (activeTab === "patrons") refetchPatrons()
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "queue", label: "Notice Queue", icon: <Mail className="w-4 h-4" />, badge: dashboardStats?.pending_notices },
    { id: "batches", label: "Batches", icon: <Package className="w-4 h-4" />, badge: dashboardStats?.open_batches },
    { id: "history", label: "History", icon: <History className="w-4 h-4" /> },
    { id: "costs", label: "Costs", icon: <DollarSign className="w-4 h-4" /> },
    { id: "patrons", label: "Print Patrons", icon: <Users className="w-4 h-4" /> },
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case "mailed":
      case "delivered":
      case "completed":
      case "valid":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
      case "pending":
      case "open":
      case "unverified":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
      case "returned":
      case "cancelled":
      case "returned_mail":
      case "invalid":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
      case "queued":
      case "generated":
      case "closed":
      case "generating":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
      case "printed":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
    }
  }

  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "-"

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount)

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!isAuthenticated || !user || user.role === "PATRON") return <></>

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="print-notices" />
        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
                <Mail className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Print Notices
                </h1>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Manage print notice queues, batches, and mailing
                </p>
              </div>
            </div>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {/* Summary Stats */}
          {!statsLoading && dashboardStats && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <Clock className="w-8 h-8 text-yellow-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{dashboardStats.pending_notices}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Pending</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <Package className="w-8 h-8 text-blue-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{dashboardStats.open_batches}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Open Batches</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <Send className="w-8 h-8 text-purple-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{dashboardStats.ready_to_mail}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Ready to Mail</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <MailWarning className="w-8 h-8 text-red-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{dashboardStats.returned_this_month}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Returned (30d)</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <DollarSign className="w-8 h-8 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{formatCurrency(dashboardStats.total_cost_this_month)}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Cost (30d)</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <Users className="w-8 h-8 text-lsc-orange" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{dashboardStats.patrons_requiring_print}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Print Patrons</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="border-b border-lsc-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
                      : "border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream"
                  }`}
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="px-2 py-0.5 text-xs bg-lsc-orange text-white rounded-full">{tab.badge}</span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Notice Queue Tab */}
          {activeTab === "queue" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4 flex-1 flex-wrap">
                  <select
                    value={noticeStatusFilter}
                    onChange={(e) => setNoticeStatusFilter(e.target.value as PrintNoticeStatus | "")}
                    aria-label="Filter by notice status"
                    className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All Statuses</option>
                    {Object.entries(NOTICE_STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                  <select
                    value={noticeTypeFilter}
                    onChange={(e) => setNoticeTypeFilter(e.target.value as PrintNoticeType | "")}
                    aria-label="Filter by notice type"
                    className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All Types</option>
                    {Object.entries(NOTICE_TYPE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {noticesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : noticesData?.items && noticesData.items.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3 font-medium">Recipient</th>
                          <th className="px-4 py-3 font-medium">Type</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Created</th>
                          <th className="px-4 py-3 font-medium">Cost</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {noticesData.items.map((notice) => (
                          <tr key={notice.id} className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors">
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{notice.recipient_name}</p>
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                                  {notice.city}, {notice.state} {notice.zip_code}
                                </p>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                                {NOTICE_TYPE_LABELS[notice.notice_type]}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(notice.status)}`}>
                                {NOTICE_STATUS_LABELS[notice.status]}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatDate(notice.created_at)}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatCurrency(notice.total_cost)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex gap-1">
                                {notice.pdf_file_path && (
                                  <a
                                    href={getNoticePdfUrl(notice.id)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                                    title="View PDF"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </a>
                                )}
                                {notice.status === "mailed" && (
                                  <button
                                    onClick={() => {
                                      setSelectedNotice(notice)
                                      setShowReturnedModal(true)
                                    }}
                                    className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                                    title="Mark Returned"
                                  >
                                    <MailWarning className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <Mail className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No notices found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Batches Tab */}
          {activeTab === "batches" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <select
                  value={batchStatusFilter}
                  onChange={(e) => setBatchStatusFilter(e.target.value as PrintNoticeBatchStatus | "")}
                  aria-label="Filter by batch status"
                  className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">All Statuses</option>
                  {Object.entries(BATCH_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <button
                  onClick={() => setShowBatchModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                >
                  <Plus className="w-4 h-4" /> New Batch
                </button>
              </div>

              {batchesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                </div>
              ) : batchesData?.items && batchesData.items.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {batchesData.items.map((batch) => (
                    <div
                      key={batch.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                            {batch.name || batch.batch_number}
                          </h3>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                            {formatDate(batch.opened_at)}
                          </p>
                        </div>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(batch.status)}`}>
                          {BATCH_STATUS_LABELS[batch.status]}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-sm mb-4">
                        <div className="text-center p-2 bg-lsc-cream dark:bg-earth-700/50 rounded">
                          <p className="font-bold text-lsc-dark dark:text-lsc-cream">{batch.notice_count}</p>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Notices</p>
                        </div>
                        <div className="text-center p-2 bg-lsc-cream dark:bg-earth-700/50 rounded">
                          <p className="font-bold text-lsc-dark dark:text-lsc-cream">{batch.page_count}</p>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Pages</p>
                        </div>
                        <div className="text-center p-2 bg-lsc-cream dark:bg-earth-700/50 rounded">
                          <p className="font-bold text-lsc-dark dark:text-lsc-cream">{formatCurrency(batch.total_cost)}</p>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Cost</p>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => loadBatchDetail(batch.id)}
                          className="px-3 py-1.5 text-xs bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream rounded flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> View
                        </button>
                        {batch.manifest_pdf_path && (
                          <a
                            href={getBatchManifestUrl(batch.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" /> Manifest
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                  <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No batches found</p>
                </div>
              )}
            </div>
          )}

          {/* History Tab */}
          {activeTab === "history" && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
              {historyLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                </div>
              ) : historyData?.items && historyData.items.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-700/50">
                        <th className="px-4 py-3 font-medium">Patron</th>
                        <th className="px-4 py-3 font-medium">Type</th>
                        <th className="px-4 py-3 font-medium">Subject</th>
                        <th className="px-4 py-3 font-medium">Mailed</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                      {historyData.items.map((item) => (
                        <tr key={item.id} className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors">
                          <td className="px-4 py-3">
                            <div>
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{item.patron_name}</p>
                              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{item.patron_library_card}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-lsc-dark dark:text-lsc-cream">
                            {NOTICE_TYPE_LABELS[item.notice_type]}
                          </td>
                          <td className="px-4 py-3 text-sm text-lsc-dark dark:text-lsc-cream max-w-xs truncate">
                            {item.subject}
                          </td>
                          <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                            {formatDate(item.mailed_at)}
                          </td>
                          <td className="px-4 py-3">
                            {item.returned ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                                <XCircle className="w-3 h-3" /> Returned
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                                <CheckCircle2 className="w-3 h-3" /> Delivered
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                            {formatCurrency(item.total_cost)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                  <History className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No history found</p>
                </div>
              )}
            </div>
          )}

          {/* Costs Tab */}
          {activeTab === "costs" && (
            <div className="space-y-6">
              {/* Cost Summary */}
              {!costSummaryLoading && costSummary && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Cost Summary</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{costSummary.total_notices}</p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Notices</p>
                    </div>
                    <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                      <p className="text-2xl font-bold text-green-600">{formatCurrency(costSummary.total_cost)}</p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Cost</p>
                    </div>
                    <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                      <p className="text-2xl font-bold text-red-600">{costSummary.returned_count}</p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Returned</p>
                    </div>
                    <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{(costSummary.return_rate * 100).toFixed(1)}%</p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Return Rate</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Cost Configuration */}
              {!costConfigLoading && costConfig && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Cost Configuration</h3>
                    <button
                      onClick={() => {
                        setCostConfigForm({
                          cost_per_page: costConfig.cost_per_page.toString(),
                          first_class_letter: costConfig.first_class_letter.toString(),
                          first_class_large_envelope: costConfig.first_class_large_envelope.toString(),
                          presort_standard: costConfig.presort_standard.toString(),
                          large_envelope_page_threshold: costConfig.large_envelope_page_threshold.toString(),
                          notes: "",
                        })
                        setShowCostConfigModal(true)
                      }}
                      className="flex items-center gap-2 px-3 py-1.5 text-sm bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream rounded"
                    >
                      <Settings className="w-4 h-4" /> Edit
                    </button>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                    <div className="flex justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded">
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Cost per Page</span>
                      <span className="font-medium text-lsc-dark dark:text-lsc-cream">{formatCurrency(costConfig.cost_per_page)}</span>
                    </div>
                    <div className="flex justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded">
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/80">First Class Letter</span>
                      <span className="font-medium text-lsc-dark dark:text-lsc-cream">{formatCurrency(costConfig.first_class_letter)}</span>
                    </div>
                    <div className="flex justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded">
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Large Envelope</span>
                      <span className="font-medium text-lsc-dark dark:text-lsc-cream">{formatCurrency(costConfig.first_class_large_envelope)}</span>
                    </div>
                    <div className="flex justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded">
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Presort Standard</span>
                      <span className="font-medium text-lsc-dark dark:text-lsc-cream">{formatCurrency(costConfig.presort_standard)}</span>
                    </div>
                    <div className="flex justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded">
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Large Envelope Threshold</span>
                      <span className="font-medium text-lsc-dark dark:text-lsc-cream">{costConfig.large_envelope_page_threshold} pages</span>
                    </div>
                    <div className="flex justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded">
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Effective From</span>
                      <span className="font-medium text-lsc-dark dark:text-lsc-cream">{formatDate(costConfig.effective_from)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Print Patrons Tab */}
          {activeTab === "patrons" && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
              {patronsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                </div>
              ) : patronsData?.patrons && patronsData.patrons.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-700/50">
                        <th className="px-4 py-3 font-medium">Patron</th>
                        <th className="px-4 py-3 font-medium">Library Card</th>
                        <th className="px-4 py-3 font-medium">Preference</th>
                        <th className="px-4 py-3 font-medium">Address Status</th>
                        <th className="px-4 py-3 font-medium">Valid Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                      {patronsData.patrons.map((patron) => (
                        <tr key={patron.id} className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors">
                          <td className="px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">
                            {patron.name}
                          </td>
                          <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                            {patron.library_card}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 capitalize">
                              {patron.notice_preference}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(patron.address_status)}`}>
                              {patron.address_status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {patron.has_valid_address ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-600" />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No patrons requiring print notices</p>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Create Batch Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Create New Batch</h2>
                <button onClick={() => setShowBatchModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Batch Name (optional)</label>
                  <input
                    type="text"
                    value={newBatchName}
                    onChange={(e) => setNewBatchName(e.target.value)}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    placeholder="e.g., January 2026 Overdue Notices"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Auto-close after (hours, optional)</label>
                  <input
                    type="number"
                    value={newBatchAutoCloseHours || ""}
                    onChange={(e) => setNewBatchAutoCloseHours(e.target.value ? parseInt(e.target.value) : undefined)}
                    min={1}
                    max={168}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    placeholder="e.g., 24"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowBatchModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  Cancel
                </button>
                <button
                  onClick={() => createBatchMutation.mutate()}
                  disabled={createBatchMutation.isPending}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg flex items-center gap-2"
                >
                  {createBatchMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Batch
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Batch Detail Modal */}
      {showBatchDetailModal && selectedBatch && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-4xl w-full my-8">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {selectedBatch.name || selectedBatch.batch_number}
                  </h2>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    Created {formatDate(selectedBatch.opened_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedBatch.status)}`}>
                    {BATCH_STATUS_LABELS[selectedBatch.status]}
                  </span>
                  <button onClick={() => setShowBatchDetailModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Batch Stats */}
              <div className="grid grid-cols-4 gap-4 mb-6">
                <div className="text-center p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                  <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{selectedBatch.notice_count}</p>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Notices</p>
                </div>
                <div className="text-center p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                  <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{selectedBatch.page_count}</p>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Pages</p>
                </div>
                <div className="text-center p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                  <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{formatCurrency(selectedBatch.total_postage_cost)}</p>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Postage</p>
                </div>
                <div className="text-center p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                  <p className="text-xl font-bold text-green-600">{formatCurrency(selectedBatch.total_cost)}</p>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Total Cost</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 mb-6">
                {selectedBatch.status === "open" && (
                  <>
                    <button
                      onClick={() => addPendingToBatchMutation.mutate(selectedBatch.id)}
                      disabled={addPendingToBatchMutation.isPending}
                      className="px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" /> Add Pending
                    </button>
                    <button
                      onClick={() => mergeBatchMutation.mutate(selectedBatch.id)}
                      disabled={mergeBatchMutation.isPending}
                      className="px-3 py-1.5 text-sm bg-purple-600 hover:bg-purple-700 text-white rounded flex items-center gap-1"
                    >
                      <Merge className="w-4 h-4" /> Merge
                    </button>
                    <button
                      onClick={() => closeBatchMutation.mutate(selectedBatch.id)}
                      disabled={closeBatchMutation.isPending}
                      className="px-3 py-1.5 text-sm bg-yellow-600 hover:bg-yellow-700 text-white rounded flex items-center gap-1"
                    >
                      <Check className="w-4 h-4" /> Close
                    </button>
                  </>
                )}
                {selectedBatch.status === "closed" && (
                  <button
                    onClick={() => generatePdfsMutation.mutate(selectedBatch.id)}
                    disabled={generatePdfsMutation.isPending}
                    className="px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded flex items-center gap-1"
                  >
                    <FileText className="w-4 h-4" /> Generate PDFs
                  </button>
                )}
                {selectedBatch.status === "generated" && (
                  <>
                    {selectedBatch.manifest_pdf_path && (
                      <a
                        href={getBatchManifestUrl(selectedBatch.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded flex items-center gap-1"
                      >
                        <Download className="w-4 h-4" /> Download Manifest
                      </a>
                    )}
                    <button
                      onClick={() => markPrintedMutation.mutate(selectedBatch.id)}
                      disabled={markPrintedMutation.isPending}
                      className="px-3 py-1.5 text-sm bg-purple-600 hover:bg-purple-700 text-white rounded flex items-center gap-1"
                    >
                      <Printer className="w-4 h-4" /> Mark Printed
                    </button>
                  </>
                )}
                {selectedBatch.status === "printed" && (
                  <button
                    onClick={() => markMailedMutation.mutate(selectedBatch.id)}
                    disabled={markMailedMutation.isPending}
                    className="px-3 py-1.5 text-sm bg-green-600 hover:bg-green-700 text-white rounded flex items-center gap-1"
                  >
                    <Send className="w-4 h-4" /> Mark Mailed
                  </button>
                )}
              </div>

              {/* Notices List */}
              <div className="border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden max-h-80 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-lsc-cream dark:bg-earth-700">
                    <tr className="text-left text-lsc-dark/70 dark:text-lsc-cream/80">
                      <th className="px-4 py-2 font-medium">Recipient</th>
                      <th className="px-4 py-2 font-medium">Type</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                      <th className="px-4 py-2 font-medium">Pages</th>
                      <th className="px-4 py-2 font-medium">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                    {selectedBatch.notices.map((notice) => (
                      <tr key={notice.id} className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50">
                        <td className="px-4 py-2 text-lsc-dark dark:text-lsc-cream">{notice.recipient_name}</td>
                        <td className="px-4 py-2 text-lsc-dark/80 dark:text-lsc-cream/80">{NOTICE_TYPE_LABELS[notice.notice_type]}</td>
                        <td className="px-4 py-2">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${getStatusColor(notice.status)}`}>
                            {NOTICE_STATUS_LABELS[notice.status]}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-lsc-dark/80 dark:text-lsc-cream/80">{notice.pages}</td>
                        <td className="px-4 py-2 text-lsc-dark/80 dark:text-lsc-cream/80">{formatCurrency(notice.total_cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mark Returned Modal */}
      {showReturnedModal && selectedNotice && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Mark as Returned</h2>
                <button onClick={() => setShowReturnedModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mb-4 p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{selectedNotice.recipient_name}</p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  {selectedNotice.address_line1}, {selectedNotice.city}, {selectedNotice.state} {selectedNotice.zip_code}
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Return Reason *</label>
                  <select
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">Select reason...</option>
                    <option value="No such address">No such address</option>
                    <option value="Moved, no forwarding address">Moved, no forwarding address</option>
                    <option value="Refused">Refused</option>
                    <option value="Unclaimed">Unclaimed</option>
                    <option value="Insufficient address">Insufficient address</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="updateAddress"
                    checked={updatePatronAddress}
                    onChange={(e) => setUpdatePatronAddress(e.target.checked)}
                    className="w-4 h-4 text-lsc-orange border-lsc-border rounded focus:ring-lsc-orange"
                  />
                  <label htmlFor="updateAddress" className="text-sm text-lsc-dark dark:text-lsc-cream">
                    Update patron address status to "Returned Mail"
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowReturnedModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (!returnReason) {
                      toast.error("Please select a return reason")
                      return
                    }
                    markReturnedMutation.mutate({
                      noticeId: selectedNotice.id,
                      reason: returnReason,
                      updateAddress: updatePatronAddress,
                    })
                  }}
                  disabled={markReturnedMutation.isPending}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center gap-2"
                >
                  {markReturnedMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Mark Returned
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cost Config Modal */}
      {showCostConfigModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Update Cost Configuration</h2>
                <button onClick={() => setShowCostConfigModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Cost per Page ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={costConfigForm.cost_per_page}
                      onChange={(e) => setCostConfigForm({ ...costConfigForm, cost_per_page: e.target.value })}
                      className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">First Class Letter ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={costConfigForm.first_class_letter}
                      onChange={(e) => setCostConfigForm({ ...costConfigForm, first_class_letter: e.target.value })}
                      className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Large Envelope ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={costConfigForm.first_class_large_envelope}
                      onChange={(e) => setCostConfigForm({ ...costConfigForm, first_class_large_envelope: e.target.value })}
                      className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Presort Standard ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={costConfigForm.presort_standard}
                      onChange={(e) => setCostConfigForm({ ...costConfigForm, presort_standard: e.target.value })}
                      className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Large Envelope Page Threshold</label>
                  <input
                    type="number"
                    value={costConfigForm.large_envelope_page_threshold}
                    onChange={(e) => setCostConfigForm({ ...costConfigForm, large_envelope_page_threshold: e.target.value })}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Notes (optional)</label>
                  <textarea
                    value={costConfigForm.notes}
                    onChange={(e) => setCostConfigForm({ ...costConfigForm, notes: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream resize-none"
                    placeholder="e.g., Rate increase effective January 2026"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowCostConfigModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  Cancel
                </button>
                <button
                  onClick={() => updateCostConfigMutation.mutate()}
                  disabled={updateCostConfigMutation.isPending}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg flex items-center gap-2"
                >
                  {updateCostConfigMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Configuration
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
