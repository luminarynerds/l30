import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  Users, Loader2, Search, Plus, Calendar, AlertTriangle,
  Building2, BarChart3, RefreshCw, CreditCard, DollarSign, Clock,
  FileText, Download, ChevronDown, X, Mail, Bell, ClipboardList,
  UserCheck, CheckCircle2, XCircle, AlertCircle, TrendingUp
} from "lucide-react"
import toast from "react-hot-toast"
import {
  bulkUpdatePartnerStatus,
  bulkCancelVisits,
  bulkExtendDueDates,
  bulkForfeitDeposits,
  getPartnersExportUrl,
  getVisitsExportUrl,
  getBulkCheckoutsExportUrl,
  getDepositsExportUrl,
  getInstitutionalCardsExportUrl,
  regenerateStatistics,
  getPartnerActivityReport,
  getOverdueSummary,
  getDepositSummary,
  getVisitCompletionAudit,
  getPartnerEngagementAudit,
  listNotificationTemplates,
  createNotificationTemplate,
  updateNotificationTemplate,
  deleteNotificationTemplate,
  setDefaultTemplate,
  previewNotification,
  listNotificationLogs,
  getNotificationStats,
  PartnerStatus,
  VisitStatus,
  BulkCheckoutStatus,
  DepositStatus,
  InstitutionalCardStatus,
  OutreachNotificationTemplate,
  NotificationType,
  NotificationChannel,
  OverdueSummary,
  DepositSummary,
  PartnerEngagementAudit,
  NotificationStats,
} from "../services/staff-outreach-api"

type TabId = "overview" | "partners" | "visits" | "checkouts" | "deposits" | "cards" | "templates" | "reports"

export default function StaffOutreachPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabId>("overview")
  const [searchQuery, setSearchQuery] = useState("")

  // Filter states
  const [partnerStatusFilter, setPartnerStatusFilter] = useState<PartnerStatus | "">("")
  const [visitStatusFilter, setVisitStatusFilter] = useState<VisitStatus | "">("")
  const [checkoutStatusFilter, setCheckoutStatusFilter] = useState<BulkCheckoutStatus | "">("")
  const [depositStatusFilter, setDepositStatusFilter] = useState<DepositStatus | "">("")
  const [cardStatusFilter, setCardStatusFilter] = useState<InstitutionalCardStatus | "">("")

  // Modal states
  const [showBulkActionModal, setShowBulkActionModal] = useState(false)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [showReportModal, setShowReportModal] = useState(false)

  // Selection states
  const [selectedPartners, setSelectedPartners] = useState<number[]>([])
  const [selectedVisits, setSelectedVisits] = useState<number[]>([])
  const [selectedCheckouts, setSelectedCheckouts] = useState<number[]>([])
  const [selectedDeposits, setSelectedDeposits] = useState<number[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<OutreachNotificationTemplate | null>(null)

  // Form states
  const [bulkActionType, setBulkActionType] = useState<"partner_status" | "cancel_visits" | "extend_due" | "forfeit_deposits">("partner_status")
  const [newPartnerStatus, setNewPartnerStatus] = useState<PartnerStatus>("active")
  const [cancellationReason, setCancellationReason] = useState("")
  const [extensionDays, setExtensionDays] = useState(14)
  const [forfeitReason, setForfeitReason] = useState("")

  // Template form states
  const [templateForm, setTemplateForm] = useState({
    name: "",
    notification_type: "visit_reminder" as NotificationType,
    channel: "email" as NotificationChannel,
    subject: "",
    body: "",
    is_active: true,
    is_default: false,
  })

  // Report date states
  const [reportStartDate, setReportStartDate] = useState("")
  const [reportEndDate, setReportEndDate] = useState("")
  const [reportPartnerId, setReportPartnerId] = useState<number | null>(null)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Queries
  const { data: overdueSummary, isLoading: overdueLoading, refetch: refetchOverdue } = useQuery({
    queryKey: ["outreach-overdue-summary"],
    queryFn: getOverdueSummary,
    enabled: !!token,
  })

  const { data: depositSummary, isLoading: depositSummaryLoading, refetch: refetchDepositSummary } = useQuery({
    queryKey: ["outreach-deposit-summary"],
    queryFn: getDepositSummary,
    enabled: !!token,
  })

  const { data: engagementAudit, isLoading: engagementLoading, refetch: refetchEngagement } = useQuery({
    queryKey: ["outreach-engagement-audit"],
    queryFn: () => getPartnerEngagementAudit(12),
    enabled: !!token && (activeTab === "overview" || activeTab === "reports"),
  })

  const { data: templatesData, isLoading: templatesLoading, refetch: refetchTemplates } = useQuery({
    queryKey: ["outreach-notification-templates"],
    queryFn: () => listNotificationTemplates({ limit: 100 }),
    enabled: !!token && activeTab === "templates",
  })

  const { data: notificationStats, isLoading: notificationStatsLoading } = useQuery({
    queryKey: ["outreach-notification-stats"],
    queryFn: () => getNotificationStats(),
    enabled: !!token && activeTab === "templates",
  })

  const { data: notificationLogs, isLoading: logsLoading } = useQuery({
    queryKey: ["outreach-notification-logs"],
    queryFn: () => listNotificationLogs({ limit: 50 }),
    enabled: !!token && activeTab === "templates",
  })

  // Mutations
  const bulkPartnerStatusMutation = useMutation({
    mutationFn: ({ ids, status }: { ids: number[]; status: PartnerStatus }) =>
      bulkUpdatePartnerStatus(ids, status),
    onSuccess: (data) => {
      toast.success(`Updated ${data.updated_count} partner(s) to ${data.new_status}`)
      setShowBulkActionModal(false)
      setSelectedPartners([])
      refetchEngagement()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const bulkCancelVisitsMutation = useMutation({
    mutationFn: ({ ids, reason }: { ids: number[]; reason: string }) =>
      bulkCancelVisits(ids, reason),
    onSuccess: (data) => {
      toast.success(`Cancelled ${data.cancelled_count} visit(s)`)
      setShowBulkActionModal(false)
      setSelectedVisits([])
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const bulkExtendMutation = useMutation({
    mutationFn: ({ ids, days }: { ids: number[]; days: number }) =>
      bulkExtendDueDates(ids, days),
    onSuccess: (data) => {
      toast.success(`Extended ${data.extended_count} checkout(s) by ${data.extension_days} days`)
      setShowBulkActionModal(false)
      setSelectedCheckouts([])
      refetchOverdue()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const bulkForfeitMutation = useMutation({
    mutationFn: ({ ids, reason }: { ids: number[]; reason: string }) =>
      bulkForfeitDeposits(ids, reason),
    onSuccess: (data) => {
      toast.success(`Forfeited ${data.forfeited_count} deposit(s) totaling $${data.total_amount_forfeited.toFixed(2)}`)
      setShowBulkActionModal(false)
      setSelectedDeposits([])
      refetchDepositSummary()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const createTemplateMutation = useMutation({
    mutationFn: createNotificationTemplate,
    onSuccess: () => {
      toast.success("Template created")
      setShowTemplateModal(false)
      setTemplateForm({
        name: "",
        notification_type: "visit_reminder",
        channel: "email",
        subject: "",
        body: "",
        is_active: true,
        is_default: false,
      })
      refetchTemplates()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateTemplateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Parameters<typeof updateNotificationTemplate>[1] }) =>
      updateNotificationTemplate(id, data),
    onSuccess: () => {
      toast.success("Template updated")
      setShowTemplateModal(false)
      setSelectedTemplate(null)
      refetchTemplates()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const deleteTemplateMutation = useMutation({
    mutationFn: deleteNotificationTemplate,
    onSuccess: () => {
      toast.success("Template deleted")
      refetchTemplates()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const setDefaultTemplateMutation = useMutation({
    mutationFn: setDefaultTemplate,
    onSuccess: () => {
      toast.success("Set as default template")
      refetchTemplates()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const regenerateStatsMutation = useMutation({
    mutationFn: ({ start, end }: { start: string; end: string }) =>
      regenerateStatistics(start, end),
    onSuccess: () => {
      toast.success("Statistics regenerated")
      setShowReportModal(false)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const handleRefresh = () => {
    refetchOverdue()
    refetchDepositSummary()
    refetchEngagement()
    if (activeTab === "templates") {
      refetchTemplates()
    }
  }

  const handleBulkAction = () => {
    switch (bulkActionType) {
      case "partner_status":
        if (selectedPartners.length === 0) {
          toast.error("Select at least one partner")
          return
        }
        bulkPartnerStatusMutation.mutate({ ids: selectedPartners, status: newPartnerStatus })
        break
      case "cancel_visits":
        if (selectedVisits.length === 0) {
          toast.error("Select at least one visit")
          return
        }
        if (!cancellationReason.trim()) {
          toast.error("Please provide a cancellation reason")
          return
        }
        bulkCancelVisitsMutation.mutate({ ids: selectedVisits, reason: cancellationReason })
        break
      case "extend_due":
        if (selectedCheckouts.length === 0) {
          toast.error("Select at least one checkout")
          return
        }
        bulkExtendMutation.mutate({ ids: selectedCheckouts, days: extensionDays })
        break
      case "forfeit_deposits":
        if (selectedDeposits.length === 0) {
          toast.error("Select at least one deposit")
          return
        }
        if (!forfeitReason.trim()) {
          toast.error("Please provide a reason for forfeiture")
          return
        }
        bulkForfeitMutation.mutate({ ids: selectedDeposits, reason: forfeitReason })
        break
    }
  }

  const handleExport = (type: string) => {
    let url = ""
    switch (type) {
      case "partners":
        url = getPartnersExportUrl({ status: partnerStatusFilter || undefined })
        break
      case "visits":
        url = getVisitsExportUrl({ status: visitStatusFilter || undefined })
        break
      case "checkouts":
        url = getBulkCheckoutsExportUrl({ status: checkoutStatusFilter || undefined })
        break
      case "deposits":
        url = getDepositsExportUrl({ status: depositStatusFilter || undefined })
        break
      case "cards":
        url = getInstitutionalCardsExportUrl({ status: cardStatusFilter || undefined })
        break
    }
    if (url) {
      window.open(url, "_blank")
      toast.success(`Exporting ${type}...`)
    }
    setShowExportModal(false)
  }

  const handleSaveTemplate = () => {
    if (!templateForm.name.trim() || !templateForm.body.trim()) {
      toast.error("Name and body are required")
      return
    }
    if (selectedTemplate) {
      updateTemplateMutation.mutate({ id: selectedTemplate.id, data: templateForm })
    } else {
      createTemplateMutation.mutate(templateForm)
    }
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "overview", label: "Overview", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "partners", label: "Partners", icon: <Building2 className="w-4 h-4" /> },
    { id: "visits", label: "Visits", icon: <Calendar className="w-4 h-4" /> },
    { id: "checkouts", label: "Bulk Checkouts", icon: <ClipboardList className="w-4 h-4" />, badge: overdueSummary?.total_overdue_checkouts },
    { id: "deposits", label: "Deposits", icon: <DollarSign className="w-4 h-4" /> },
    { id: "cards", label: "Inst. Cards", icon: <CreditCard className="w-4 h-4" /> },
    { id: "templates", label: "Notifications", icon: <Bell className="w-4 h-4" /> },
    { id: "reports", label: "Reports", icon: <FileText className="w-4 h-4" /> },
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
      case "completed":
      case "returned":
      case "held":
      case "delivered":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
      case "pending":
      case "scheduled":
      case "confirmed":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
      case "overdue":
      case "suspended":
      case "cancelled":
      case "forfeited":
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
      case "inactive":
      case "partially_returned":
      case "partially_applied":
      case "expired":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
    }
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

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
        <StaffSidebar activeTab="outreach" />
        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
                <Users className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Outreach Management
                </h1>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Manage partners, visits, checkouts, and deposits
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowExportModal(true)}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" /> Export
              </button>
              <button
                onClick={handleRefresh}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" /> Refresh
              </button>
            </div>
          </div>

          {/* Summary Stats */}
          {!overdueLoading && !depositSummaryLoading && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <Building2 className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {engagementAudit?.total_partners || 0}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Active Partners</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-8 h-8 text-red-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {overdueSummary?.total_overdue_checkouts || 0}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Overdue Checkouts</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <DollarSign className="w-8 h-8 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {formatCurrency(depositSummary?.total_amount_held || 0)}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Deposits Held</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <Clock className="w-8 h-8 text-yellow-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {(depositSummary?.expiring_within_30_days?.length || 0) + (depositSummary?.expired_deposits?.length || 0)}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Deposits Expiring</p>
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
                    <span className="px-2 py-0.5 text-xs bg-red-500 text-white rounded-full">{tab.badge}</span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Overdue Checkouts Alert */}
              {overdueSummary && overdueSummary.total_overdue_checkouts > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                    <h3 className="font-semibold text-red-800 dark:text-red-300">
                      Overdue Bulk Checkouts ({overdueSummary.total_overdue_checkouts})
                    </h3>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {overdueSummary.checkouts.slice(0, 5).map((checkout) => (
                      <div key={checkout.checkout_id} className="flex items-center justify-between text-sm p-2 bg-white dark:bg-earth-800 rounded">
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">{checkout.checkout_name}</p>
                          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                            {checkout.partner_name} - {checkout.items_outstanding} items outstanding
                          </p>
                        </div>
                        <span className="text-red-600 dark:text-red-400 font-medium">
                          {checkout.days_overdue} days overdue
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => setActiveTab("checkouts")}
                    className="mt-3 text-sm text-red-600 dark:text-red-400 hover:underline"
                  >
                    View all overdue checkouts
                  </button>
                </div>
              )}

              {/* Partner Engagement Summary */}
              {engagementAudit && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-lsc-orange" />
                    Partner Engagement (Last 12 Months)
                  </h3>
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {engagementAudit.engagement_breakdown.high}
                      </p>
                      <p className="text-sm text-green-800 dark:text-green-300">High</p>
                    </div>
                    <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {engagementAudit.engagement_breakdown.medium}
                      </p>
                      <p className="text-sm text-blue-800 dark:text-blue-300">Medium</p>
                    </div>
                    <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                      <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                        {engagementAudit.engagement_breakdown.low}
                      </p>
                      <p className="text-sm text-yellow-800 dark:text-yellow-300">Low</p>
                    </div>
                    <div className="text-center p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                      <p className="text-2xl font-bold text-gray-600 dark:text-gray-400">
                        {engagementAudit.engagement_breakdown.none}
                      </p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">None</p>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {engagementAudit.partners.slice(0, 10).map((partner) => (
                      <div key={partner.partner_id} className="flex items-center justify-between p-2 bg-lsc-cream/50 dark:bg-earth-700/50 rounded">
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">{partner.partner_name}</p>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                            {partner.visits_completed} visits, {partner.bulk_checkouts} checkouts
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-lsc-orange">{partner.engagement_score} pts</p>
                          {partner.last_activity && (
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                              Last: {formatDate(partner.last_activity)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Deposit Summary */}
              {depositSummary && (
                <div className="grid md:grid-cols-2 gap-4">
                  {depositSummary.expired_deposits.length > 0 && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                      <h4 className="font-semibold text-red-800 dark:text-red-300 mb-3 flex items-center gap-2">
                        <XCircle className="w-4 h-4" />
                        Expired Deposits ({depositSummary.expired_deposits.length})
                      </h4>
                      <div className="space-y-2">
                        {depositSummary.expired_deposits.slice(0, 3).map((dep) => (
                          <div key={dep.deposit_id} className="flex justify-between text-sm p-2 bg-white dark:bg-earth-800 rounded">
                            <span className="text-lsc-dark dark:text-lsc-cream">{dep.partner_name}</span>
                            <span className="text-red-600 dark:text-red-400">{formatCurrency(dep.remaining)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {depositSummary.expiring_within_30_days.length > 0 && (
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
                      <h4 className="font-semibold text-yellow-800 dark:text-yellow-300 mb-3 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Expiring Soon ({depositSummary.expiring_within_30_days.length})
                      </h4>
                      <div className="space-y-2">
                        {depositSummary.expiring_within_30_days.slice(0, 3).map((dep) => (
                          <div key={dep.deposit_id} className="flex justify-between text-sm p-2 bg-white dark:bg-earth-800 rounded">
                            <span className="text-lsc-dark dark:text-lsc-cream">{dep.partner_name}</span>
                            <span className="text-yellow-600 dark:text-yellow-400">{dep.days_until_expiry} days</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Partners Tab */}
          {activeTab === "partners" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40" />
                    <input
                      type="text"
                      placeholder="Search partners..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <select
                    value={partnerStatusFilter}
                    onChange={(e) => setPartnerStatusFilter(e.target.value as PartnerStatus | "")}
                    className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
                <button
                  onClick={() => {
                    setBulkActionType("partner_status")
                    setShowBulkActionModal(true)
                  }}
                  disabled={selectedPartners.length === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-gray-400 text-white rounded-lg text-sm"
                >
                  Bulk Update Status
                </button>
              </div>

              {/* Partners List from Engagement Data */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {engagementLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : engagementAudit?.partners && engagementAudit.partners.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3 font-medium">
                            <input
                              type="checkbox"
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedPartners(engagementAudit.partners.map(p => p.partner_id))
                                } else {
                                  setSelectedPartners([])
                                }
                              }}
                              checked={selectedPartners.length === engagementAudit.partners.length}
                              className="rounded"
                            />
                          </th>
                          <th className="px-4 py-3 font-medium">Partner</th>
                          <th className="px-4 py-3 font-medium">Type</th>
                          <th className="px-4 py-3 font-medium">Visits</th>
                          <th className="px-4 py-3 font-medium">Checkouts</th>
                          <th className="px-4 py-3 font-medium">Engagement</th>
                          <th className="px-4 py-3 font-medium">Last Activity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {engagementAudit.partners.map((partner) => (
                          <tr key={partner.partner_id} className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors">
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={selectedPartners.includes(partner.partner_id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedPartners([...selectedPartners, partner.partner_id])
                                  } else {
                                    setSelectedPartners(selectedPartners.filter(id => id !== partner.partner_id))
                                  }
                                }}
                                className="rounded"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{partner.partner_name}</p>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80 capitalize">
                              {partner.partner_type.replace("_", " ")}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {partner.visits_completed}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {partner.bulk_checkouts}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                partner.engagement_score >= 50 ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" :
                                partner.engagement_score >= 20 ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" :
                                partner.engagement_score > 0 ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" :
                                "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
                              }`}>
                                {partner.engagement_score} pts
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {partner.last_activity ? formatDate(partner.last_activity) : "Never"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <Building2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No partners found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bulk Checkouts Tab */}
          {activeTab === "checkouts" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4 flex-1">
                  <select
                    value={checkoutStatusFilter}
                    onChange={(e) => setCheckoutStatusFilter(e.target.value as BulkCheckoutStatus | "")}
                    className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="active">Active</option>
                    <option value="overdue">Overdue</option>
                    <option value="returned">Returned</option>
                    <option value="partially_returned">Partially Returned</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>
                <button
                  onClick={() => {
                    setBulkActionType("extend_due")
                    setShowBulkActionModal(true)
                  }}
                  disabled={selectedCheckouts.length === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-gray-400 text-white rounded-lg text-sm"
                >
                  Extend Due Dates
                </button>
              </div>

              {/* Overdue Checkouts List */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {overdueLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : overdueSummary?.checkouts && overdueSummary.checkouts.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3 font-medium">
                            <input
                              type="checkbox"
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedCheckouts(overdueSummary.checkouts.map(c => c.checkout_id))
                                } else {
                                  setSelectedCheckouts([])
                                }
                              }}
                              checked={selectedCheckouts.length === overdueSummary.checkouts.length}
                              className="rounded"
                            />
                          </th>
                          <th className="px-4 py-3 font-medium">Checkout</th>
                          <th className="px-4 py-3 font-medium">Partner</th>
                          <th className="px-4 py-3 font-medium">Requestor</th>
                          <th className="px-4 py-3 font-medium">Due Date</th>
                          <th className="px-4 py-3 font-medium">Days Overdue</th>
                          <th className="px-4 py-3 font-medium">Items</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {overdueSummary.checkouts.map((checkout) => (
                          <tr key={checkout.checkout_id} className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors">
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={selectedCheckouts.includes(checkout.checkout_id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedCheckouts([...selectedCheckouts, checkout.checkout_id])
                                  } else {
                                    setSelectedCheckouts(selectedCheckouts.filter(id => id !== checkout.checkout_id))
                                  }
                                }}
                                className="rounded"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{checkout.checkout_name}</p>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {checkout.partner_name}
                            </td>
                            <td className="px-4 py-3">
                              <p className="text-sm text-lsc-dark dark:text-lsc-cream">{checkout.requestor}</p>
                              {checkout.requestor_email && (
                                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{checkout.requestor_email}</p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatDate(checkout.due_date)}
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                                {checkout.days_overdue} days
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {checkout.items_outstanding} / {checkout.total_items}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-50 text-green-500" />
                    <p>No overdue checkouts!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Deposits Tab */}
          {activeTab === "deposits" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4 flex-1">
                  <select
                    value={depositStatusFilter}
                    onChange={(e) => setDepositStatusFilter(e.target.value as DepositStatus | "")}
                    className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All Statuses</option>
                    <option value="held">Held</option>
                    <option value="partially_applied">Partially Applied</option>
                    <option value="fully_applied">Fully Applied</option>
                    <option value="refunded">Refunded</option>
                    <option value="forfeited">Forfeited</option>
                  </select>
                </div>
                <button
                  onClick={() => {
                    setBulkActionType("forfeit_deposits")
                    setShowBulkActionModal(true)
                  }}
                  disabled={selectedDeposits.length === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg text-sm"
                >
                  Forfeit Selected
                </button>
              </div>

              {/* Deposit Summary Cards */}
              {depositSummary && (
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Expired Deposits */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                    <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-red-500" />
                      Expired Deposits
                    </h4>
                    {depositSummary.expired_deposits.length > 0 ? (
                      <div className="space-y-2">
                        {depositSummary.expired_deposits.map((dep) => (
                          <div key={dep.deposit_id} className="flex items-center justify-between p-2 bg-red-50 dark:bg-red-900/20 rounded">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={selectedDeposits.includes(dep.deposit_id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedDeposits([...selectedDeposits, dep.deposit_id])
                                  } else {
                                    setSelectedDeposits(selectedDeposits.filter(id => id !== dep.deposit_id))
                                  }
                                }}
                                className="rounded"
                              />
                              <div>
                                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{dep.partner_name}</p>
                                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{dep.days_expired} days expired</p>
                              </div>
                            </div>
                            <span className="font-medium text-red-600 dark:text-red-400">{formatCurrency(dep.remaining)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No expired deposits</p>
                    )}
                  </div>

                  {/* Expiring Soon */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                    <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-yellow-500" />
                      Expiring Within 30 Days
                    </h4>
                    {depositSummary.expiring_within_30_days.length > 0 ? (
                      <div className="space-y-2">
                        {depositSummary.expiring_within_30_days.map((dep) => (
                          <div key={dep.deposit_id} className="flex items-center justify-between p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                            <div>
                              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{dep.partner_name}</p>
                              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{dep.days_until_expiry} days left</p>
                            </div>
                            <span className="font-medium text-yellow-600 dark:text-yellow-400">{formatCurrency(dep.remaining)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No deposits expiring soon</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Notification Templates Tab */}
          {activeTab === "templates" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Notification Templates</h3>
                <button
                  onClick={() => {
                    setSelectedTemplate(null)
                    setTemplateForm({
                      name: "",
                      notification_type: "visit_reminder",
                      channel: "email",
                      subject: "",
                      body: "",
                      is_active: true,
                      is_default: false,
                    })
                    setShowTemplateModal(true)
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm"
                >
                  <Plus className="w-4 h-4" /> New Template
                </button>
              </div>

              {/* Notification Stats */}
              {notificationStats && (
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 text-center">
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{notificationStats.total_notifications}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Sent</p>
                  </div>
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 text-center">
                    <p className="text-2xl font-bold text-green-600">{notificationStats.delivery_rate.toFixed(1)}%</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Delivery Rate</p>
                  </div>
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 text-center">
                    <p className="text-2xl font-bold text-red-600">{notificationStats.failure_rate.toFixed(1)}%</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Failure Rate</p>
                  </div>
                </div>
              )}

              {/* Templates List */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {templatesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : templatesData?.templates && templatesData.templates.length > 0 ? (
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {templatesData.templates.map((template) => (
                      <div key={template.id} className="p-4 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{template.name}</p>
                              {template.is_default && (
                                <span className="px-2 py-0.5 text-xs bg-lsc-orange text-white rounded-full">Default</span>
                              )}
                              {!template.is_active && (
                                <span className="px-2 py-0.5 text-xs bg-gray-400 text-white rounded-full">Inactive</span>
                              )}
                            </div>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                              {template.notification_type.replace("_", " ")} via {template.channel}
                            </p>
                            {template.subject && (
                              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
                                Subject: {template.subject}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {!template.is_default && (
                              <button
                                onClick={() => setDefaultTemplateMutation.mutate(template.id)}
                                className="px-2 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded"
                              >
                                Set Default
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setSelectedTemplate(template)
                                setTemplateForm({
                                  name: template.name,
                                  notification_type: template.notification_type,
                                  channel: template.channel,
                                  subject: template.subject || "",
                                  body: template.body,
                                  is_active: template.is_active,
                                  is_default: template.is_default,
                                })
                                setShowTemplateModal(true)
                              }}
                              className="px-2 py-1 text-xs bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                if (confirm("Delete this template?")) {
                                  deleteTemplateMutation.mutate(template.id)
                                }
                              }}
                              className="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <Mail className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No notification templates</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Reports Tab */}
          {activeTab === "reports" && (
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                <button
                  onClick={() => {
                    setShowReportModal(true)
                  }}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors text-left"
                >
                  <BarChart3 className="w-8 h-8 text-lsc-orange mb-3" />
                  <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Regenerate Statistics</h4>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    Recalculate outreach statistics for a specific period
                  </p>
                </button>

                <button
                  onClick={() => handleExport("partners")}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors text-left"
                >
                  <Download className="w-8 h-8 text-lsc-orange mb-3" />
                  <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Export Partners</h4>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    Download partner data as CSV
                  </p>
                </button>

                <button
                  onClick={() => handleExport("visits")}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors text-left"
                >
                  <Download className="w-8 h-8 text-lsc-orange mb-3" />
                  <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Export Visits</h4>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    Download visit data as CSV
                  </p>
                </button>

                <button
                  onClick={() => handleExport("checkouts")}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors text-left"
                >
                  <Download className="w-8 h-8 text-lsc-orange mb-3" />
                  <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Export Checkouts</h4>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    Download bulk checkout data as CSV
                  </p>
                </button>

                <button
                  onClick={() => handleExport("deposits")}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors text-left"
                >
                  <Download className="w-8 h-8 text-lsc-orange mb-3" />
                  <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Export Deposits</h4>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    Download deposit data as CSV
                  </p>
                </button>

                <button
                  onClick={() => handleExport("cards")}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors text-left"
                >
                  <Download className="w-8 h-8 text-lsc-orange mb-3" />
                  <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Export Inst. Cards</h4>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    Download institutional card data as CSV
                  </p>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Bulk Action Modal */}
      {showBulkActionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {bulkActionType === "partner_status" && "Update Partner Status"}
                  {bulkActionType === "cancel_visits" && "Cancel Visits"}
                  {bulkActionType === "extend_due" && "Extend Due Dates"}
                  {bulkActionType === "forfeit_deposits" && "Forfeit Deposits"}
                </h2>
                <button onClick={() => setShowBulkActionModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {bulkActionType === "partner_status" && (
                  <>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                      Update status for {selectedPartners.length} partner(s)
                    </p>
                    <select
                      value={newPartnerStatus}
                      onChange={(e) => setNewPartnerStatus(e.target.value as PartnerStatus)}
                      className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="pending">Pending</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </>
                )}

                {bulkActionType === "cancel_visits" && (
                  <>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                      Cancel {selectedVisits.length} visit(s)
                    </p>
                    <textarea
                      value={cancellationReason}
                      onChange={(e) => setCancellationReason(e.target.value)}
                      placeholder="Cancellation reason..."
                      rows={3}
                      className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    />
                  </>
                )}

                {bulkActionType === "extend_due" && (
                  <>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                      Extend due dates for {selectedCheckouts.length} checkout(s)
                    </p>
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Extension Days (1-90)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={extensionDays}
                        onChange={(e) => setExtensionDays(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                      />
                    </div>
                  </>
                )}

                {bulkActionType === "forfeit_deposits" && (
                  <>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                      Forfeit {selectedDeposits.length} deposit(s)
                    </p>
                    <textarea
                      value={forfeitReason}
                      onChange={(e) => setForfeitReason(e.target.value)}
                      placeholder="Reason for forfeiture..."
                      rows={3}
                      className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    />
                  </>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowBulkActionModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkAction}
                  disabled={
                    bulkPartnerStatusMutation.isPending ||
                    bulkCancelVisitsMutation.isPending ||
                    bulkExtendMutation.isPending ||
                    bulkForfeitMutation.isPending
                  }
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Template Modal */}
      {showTemplateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {selectedTemplate ? "Edit Template" : "New Template"}
                </h2>
                <button onClick={() => setShowTemplateModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Name</label>
                  <input
                    type="text"
                    value={templateForm.name}
                    onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Type</label>
                    <select
                      value={templateForm.notification_type}
                      onChange={(e) => setTemplateForm({ ...templateForm, notification_type: e.target.value as NotificationType })}
                      className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    >
                      <option value="visit_reminder">Visit Reminder</option>
                      <option value="due_date_reminder">Due Date Reminder</option>
                      <option value="overdue_notice">Overdue Notice</option>
                      <option value="deposit_expiring">Deposit Expiring</option>
                      <option value="card_expiring">Card Expiring</option>
                      <option value="welcome">Welcome</option>
                      <option value="thank_you">Thank You</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Channel</label>
                    <select
                      value={templateForm.channel}
                      onChange={(e) => setTemplateForm({ ...templateForm, channel: e.target.value as NotificationChannel })}
                      className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    >
                      <option value="email">Email</option>
                      <option value="sms">SMS</option>
                      <option value="in_app">In-App</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Subject (for email)</label>
                  <input
                    type="text"
                    value={templateForm.subject}
                    onChange={(e) => setTemplateForm({ ...templateForm, subject: e.target.value })}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Body</label>
                  <textarea
                    value={templateForm.body}
                    onChange={(e) => setTemplateForm({ ...templateForm, body: e.target.value })}
                    rows={5}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    placeholder="Use {{variable_name}} for dynamic content..."
                  />
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={templateForm.is_active}
                      onChange={(e) => setTemplateForm({ ...templateForm, is_active: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm text-lsc-dark dark:text-lsc-cream">Active</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={templateForm.is_default}
                      onChange={(e) => setTemplateForm({ ...templateForm, is_default: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm text-lsc-dark dark:text-lsc-cream">Default</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowTemplateModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveTemplate}
                  disabled={createTemplateMutation.isPending || updateTemplateMutation.isPending}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Export Data</h2>
                <button onClick={() => setShowExportModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => handleExport("partners")}
                  className="w-full p-3 text-left bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 rounded-lg transition-colors"
                >
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">Partners</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Export all partner data</p>
                </button>
                <button
                  onClick={() => handleExport("visits")}
                  className="w-full p-3 text-left bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 rounded-lg transition-colors"
                >
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">Visits</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Export visit history</p>
                </button>
                <button
                  onClick={() => handleExport("checkouts")}
                  className="w-full p-3 text-left bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 rounded-lg transition-colors"
                >
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">Bulk Checkouts</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Export checkout data</p>
                </button>
                <button
                  onClick={() => handleExport("deposits")}
                  className="w-full p-3 text-left bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 rounded-lg transition-colors"
                >
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">Deposits</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Export deposit records</p>
                </button>
                <button
                  onClick={() => handleExport("cards")}
                  className="w-full p-3 text-left bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 rounded-lg transition-colors"
                >
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">Institutional Cards</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Export card data</p>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Generation Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Regenerate Statistics</h2>
                <button onClick={() => setShowReportModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Start Date</label>
                  <input
                    type="date"
                    value={reportStartDate}
                    onChange={(e) => setReportStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">End Date</label>
                  <input
                    type="date"
                    value={reportEndDate}
                    onChange={(e) => setReportEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (!reportStartDate || !reportEndDate) {
                      toast.error("Please select both dates")
                      return
                    }
                    regenerateStatsMutation.mutate({ start: reportStartDate, end: reportEndDate })
                  }}
                  disabled={regenerateStatsMutation.isPending}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                >
                  Generate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
