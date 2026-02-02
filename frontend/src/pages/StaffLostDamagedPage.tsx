import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  AlertTriangle, Loader2, Clock, Users,
  Wrench, Package, BarChart3, CheckCircle,
  DollarSign, RefreshCw, Filter, Play, AlertCircle, Archive,
  FileX, HelpCircle, ClipboardList
} from "lucide-react"
import toast from "react-hot-toast"
import {
  // Lost items
  listLostItems, processFoundItem, writeOffLostItem, autoConvertOverdueToLost,
  LostItemRecord, LostItemStatus, LostItemType,
  // Damaged items
  listDamagedItems, sendToMending, completeRepair,
  DamagedItemRecord, DamagedItemStatus, DamageSeverity,
  // Mending queue
  listMendingQueue, MendingQueueEntry,
  // Claims
  listClaims, resolveClaim,
  ClaimsReturnedDispute, ClaimDisputeStatus,
  // Reports
  getFinancialSummary, getChargesByType, getInventorySummary,
  getPatronRiskReportLostDamaged, getMonthlyTrend,
  // Bulk operations
  bulkWriteOffLostItems, bulkAssignMending,
} from "../services/staff-api"

type TabId = "lost" | "damaged" | "claims" | "mending" | "reports" | "bulk"

// Status display helpers
function getLostStatusColor(status: LostItemStatus): string {
  switch (status) {
    case "reported": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
    case "confirmed": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
    case "charged": return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400"
    case "found": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
    case "written_off": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
    default: return "bg-gray-100 text-gray-800"
  }
}

function getLostTypeLabel(type: LostItemType): string {
  switch (type) {
    case "lost_by_patron": return "Lost by Patron"
    case "lost_in_transit": return "Lost in Transit"
    case "missing_inventory": return "Missing (Inventory)"
    case "claims_returned": return "Claims Returned"
    default: return type
  }
}

function getDamagedStatusColor(status: DamagedItemStatus): string {
  switch (status) {
    case "reported": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
    case "assessing": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
    case "in_mending": return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
    case "repaired": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
    case "withdrawn": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
    default: return "bg-gray-100 text-gray-800"
  }
}

function getSeverityColor(severity: DamageSeverity): string {
  switch (severity) {
    case "minor": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
    case "moderate": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
    case "severe": return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400"
    case "destroyed": return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
    default: return "bg-gray-100 text-gray-800"
  }
}

function getClaimStatusColor(status: ClaimDisputeStatus): string {
  switch (status) {
    case "filed": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
    case "under_review": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
    case "searching": return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
    case "resolved_approved": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
    case "resolved_denied": return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
    case "resolved_found": return "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400"
    default: return "bg-gray-100 text-gray-800"
  }
}

function formatStatus(status: string): string {
  return status.split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "-"
  return `$${amount.toFixed(2)}`
}

export default function StaffLostDamagedPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabId>("lost")

  // Filter states
  const [lostStatusFilter, setLostStatusFilter] = useState<string>("")
  const [lostTypeFilter, setLostTypeFilter] = useState<string>("")
  const [damagedStatusFilter, setDamagedStatusFilter] = useState<string>("")
  const [claimStatusFilter, setClaimStatusFilter] = useState<string>("")
  const [_searchQuery, _setSearchQuery] = useState("")

  // Selection states for bulk operations
  const [selectedLostItems, setSelectedLostItems] = useState<number[]>([])
  const [selectedMendingItems, setSelectedMendingItems] = useState<number[]>([])
  const [lastSelectedLostIndex, setLastSelectedLostIndex] = useState<number | null>(null)
  const [lastSelectedMendingIndex, setLastSelectedMendingIndex] = useState<number | null>(null)

  // Modal states
  const [showFoundModal, setShowFoundModal] = useState(false)
  const [showWriteOffModal, setShowWriteOffModal] = useState(false)
  const [showMendingModal, setShowMendingModal] = useState(false)
  const [showResolveClaimModal, setShowResolveClaimModal] = useState(false)
  const [showAutoConvertModal, setShowAutoConvertModal] = useState(false)
  const [showBulkWriteOffModal, setShowBulkWriteOffModal] = useState(false)
  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false)

  // Selected items for actions
  const [selectedLostItem, setSelectedLostItem] = useState<LostItemRecord | null>(null)
  const [selectedDamagedItem, setSelectedDamagedItem] = useState<DamagedItemRecord | null>(null)
  const [selectedClaim, setSelectedClaim] = useState<ClaimsReturnedDispute | null>(null)
  const [_selectedMendingEntry, _setSelectedMendingEntry] = useState<MendingQueueEntry | null>(null)

  // Form states
  const [foundCondition, setFoundCondition] = useState("good")
  const [resolutionNotes, setResolutionNotes] = useState("")
  const [writeOffNotes, setWriteOffNotes] = useState("")
  const [autoConvertDays, setAutoConvertDays] = useState(60)
  const [autoConvertDryRun, setAutoConvertDryRun] = useState(true)
  const [claimApproved, setClaimApproved] = useState(true)
  const [claimResolutionReason, setClaimResolutionReason] = useState("")
  const [bulkAssignStaffId, setBulkAssignStaffId] = useState("")
  const [bulkPriority, setBulkPriority] = useState(3)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Lost items query
  const { data: lostItemsData, isLoading: lostLoading, refetch: refetchLost } = useQuery({
    queryKey: ["staff-lost-items", lostStatusFilter, lostTypeFilter],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, limit: 50, offset: 0 }
      return await listLostItems(token, {
        ...(lostStatusFilter && { status: lostStatusFilter }),
        ...(lostTypeFilter && { lost_type: lostTypeFilter }),
        limit: 50,
      })
    },
    enabled: !!token && activeTab === "lost",
  })

  // Damaged items query
  const { data: damagedItemsData, isLoading: damagedLoading, refetch: refetchDamaged } = useQuery({
    queryKey: ["staff-damaged-items", damagedStatusFilter],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, limit: 50, offset: 0 }
      return await listDamagedItems(token, {
        ...(damagedStatusFilter && { status: damagedStatusFilter }),
        limit: 50,
      })
    },
    enabled: !!token && activeTab === "damaged",
  })

  // Mending queue query
  const { data: mendingData, isLoading: mendingLoading, refetch: refetchMending } = useQuery({
    queryKey: ["staff-mending-queue"],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, limit: 50, offset: 0 }
      return await listMendingQueue(token, { limit: 50 })
    },
    enabled: !!token && activeTab === "mending",
  })

  // Claims query
  const { data: claimsData, isLoading: claimsLoading, refetch: refetchClaims } = useQuery({
    queryKey: ["staff-claims", claimStatusFilter],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, limit: 50, offset: 0 }
      return await listClaims(token, {
        ...(claimStatusFilter && { status: claimStatusFilter }),
        limit: 50,
      })
    },
    enabled: !!token && activeTab === "claims",
  })

  // Reports queries
  const { data: financialSummary, isLoading: financialLoading } = useQuery({
    queryKey: ["staff-lost-damaged-financial"],
    queryFn: async () => {
      if (!token) return null
      return await getFinancialSummary(token)
    },
    enabled: !!token && activeTab === "reports",
  })

  const { data: inventorySummary, isLoading: inventoryLoading } = useQuery({
    queryKey: ["staff-lost-damaged-inventory"],
    queryFn: async () => {
      if (!token) return null
      return await getInventorySummary(token)
    },
    enabled: !!token && activeTab === "reports",
  })

  const { data: chargesByType } = useQuery({
    queryKey: ["staff-lost-damaged-charges-type"],
    queryFn: async () => {
      if (!token) return null
      return await getChargesByType(token)
    },
    enabled: !!token && activeTab === "reports",
  })

  const { data: _monthlyTrend } = useQuery({
    queryKey: ["staff-lost-damaged-trend"],
    queryFn: async () => {
      if (!token) return []
      return await getMonthlyTrend(token, 6)
    },
    enabled: !!token && activeTab === "reports",
  })

  const { data: patronRiskData } = useQuery({
    queryKey: ["staff-lost-damaged-patron-risk"],
    queryFn: async () => {
      if (!token) return []
      return await getPatronRiskReportLostDamaged(token, { min_incidents: 2, limit: 10 })
    },
    enabled: !!token && activeTab === "reports",
  })

  // Mutations
  const processFoundMutation = useMutation({
    mutationFn: async (data: { lost_record_id: number; found_condition: string; resolution_notes?: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await processFoundItem(token, data)
    },
    onSuccess: (result) => {
      toast.success(result.message || "Item marked as found")
      queryClient.invalidateQueries({ queryKey: ["staff-lost-items"] })
      setShowFoundModal(false)
      setSelectedLostItem(null)
      setResolutionNotes("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const writeOffMutation = useMutation({
    mutationFn: async ({ recordId, notes }: { recordId: number; notes?: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await writeOffLostItem(token, recordId, notes)
    },
    onSuccess: (result) => {
      toast.success(result.message || "Item written off")
      queryClient.invalidateQueries({ queryKey: ["staff-lost-items"] })
      setShowWriteOffModal(false)
      setSelectedLostItem(null)
      setWriteOffNotes("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const autoConvertMutation = useMutation({
    mutationFn: async (data: { threshold_days: number; dry_run: boolean }) => {
      if (!token) throw new Error("Not authenticated")
      return await autoConvertOverdueToLost(token, data)
    },
    onSuccess: (result) => {
      if (result.dry_run) {
        toast.success(`Preview: ${result.processed_count} items would be converted`)
      } else {
        toast.success(`Converted ${result.processed_count} items to lost`)
        queryClient.invalidateQueries({ queryKey: ["staff-lost-items"] })
      }
      setShowAutoConvertModal(false)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const sendToMendingMutation = useMutation({
    mutationFn: async (data: { damage_record_id: number; priority?: number; repair_instructions?: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await sendToMending(token, data)
    },
    onSuccess: (result) => {
      toast.success(result.message || "Item sent to mending")
      queryClient.invalidateQueries({ queryKey: ["staff-damaged-items"] })
      queryClient.invalidateQueries({ queryKey: ["staff-mending-queue"] })
      setShowMendingModal(false)
      setSelectedDamagedItem(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const completeRepairMutation = useMutation({
    mutationFn: async (data: { mending_entry_id: number; new_condition: string; completion_notes?: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await completeRepair(token, data)
    },
    onSuccess: (result) => {
      toast.success(result.message || "Repair completed")
      queryClient.invalidateQueries({ queryKey: ["staff-mending-queue"] })
      queryClient.invalidateQueries({ queryKey: ["staff-damaged-items"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const resolveClaimMutation = useMutation({
    mutationFn: async (data: { dispute_id: number; approved: boolean; resolution_reason: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await resolveClaim(token, data)
    },
    onSuccess: (result) => {
      toast.success(result.message || "Claim resolved")
      queryClient.invalidateQueries({ queryKey: ["staff-claims"] })
      setShowResolveClaimModal(false)
      setSelectedClaim(null)
      setClaimResolutionReason("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const bulkWriteOffMutation = useMutation({
    mutationFn: async (data: { lost_record_ids: number[]; notes?: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await bulkWriteOffLostItems(token, data)
    },
    onSuccess: (result) => {
      toast.success(`Wrote off ${result.success_count} items (${result.failure_count} failed)`)
      queryClient.invalidateQueries({ queryKey: ["staff-lost-items"] })
      setShowBulkWriteOffModal(false)
      setSelectedLostItems([])
      setLastSelectedLostIndex(null)
      setWriteOffNotes("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const bulkAssignMutation = useMutation({
    mutationFn: async (data: { mending_entry_ids: number[]; assigned_to_id: number; priority?: number }) => {
      if (!token) throw new Error("Not authenticated")
      return await bulkAssignMending(token, data)
    },
    onSuccess: (result) => {
      toast.success(`Assigned ${result.success_count} items (${result.failure_count} failed)`)
      queryClient.invalidateQueries({ queryKey: ["staff-mending-queue"] })
      setShowBulkAssignModal(false)
      setSelectedMendingItems([])
      setLastSelectedMendingIndex(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "lost", label: "Lost Items", icon: <FileX className="w-4 h-4" /> },
    { id: "damaged", label: "Damaged Items", icon: <AlertTriangle className="w-4 h-4" /> },
    { id: "claims", label: "Claims Returned", icon: <HelpCircle className="w-4 h-4" /> },
    { id: "mending", label: "Mending Queue", icon: <Wrench className="w-4 h-4" /> },
    { id: "reports", label: "Reports", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "bulk", label: "Bulk Operations", icon: <ClipboardList className="w-4 h-4" /> },
  ]

  const handleRefresh = () => {
    if (activeTab === "lost") refetchLost()
    else if (activeTab === "damaged") refetchDamaged()
    else if (activeTab === "mending") refetchMending()
    else if (activeTab === "claims") refetchClaims()
  }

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
        <StaffSidebar activeTab="lost-damaged" />
        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Lost & Damaged Items
              </h1>
            </div>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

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
                </button>
              ))}
            </nav>
          </div>

          {/* Lost Items Tab */}
          {activeTab === "lost" && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap gap-4 items-center bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Filters:</span>
                </div>
                <select
                  value={lostStatusFilter}
                  onChange={(e) => setLostStatusFilter(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">All Statuses</option>
                  <option value="reported">Reported</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="charged">Charged</option>
                  <option value="found">Found</option>
                  <option value="written_off">Written Off</option>
                </select>
                <select
                  value={lostTypeFilter}
                  onChange={(e) => setLostTypeFilter(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">All Types</option>
                  <option value="lost_by_patron">Lost by Patron</option>
                  <option value="lost_in_transit">Lost in Transit</option>
                  <option value="missing_inventory">Missing (Inventory)</option>
                  <option value="claims_returned">Claims Returned</option>
                </select>
                <button
                  onClick={() => setShowAutoConvertModal(true)}
                  className="ml-auto flex items-center gap-2 px-3 py-1.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm"
                >
                  <Clock className="w-4 h-4" /> Auto-Convert Overdue
                </button>
              </div>

              {/* Lost Items Table */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {lostLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : lostItemsData?.items && lostItemsData.items.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream/50 dark:bg-earth-700/50">
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          <th className="px-4 py-3 font-medium">Item</th>
                          <th className="px-4 py-3 font-medium">Patron</th>
                          <th className="px-4 py-3 font-medium">Type</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Replacement Cost</th>
                          <th className="px-4 py-3 font-medium">Reported</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {lostItemsData.items.map((item) => (
                          <tr key={item.id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-medium text-lsc-dark dark:text-lsc-cream truncate max-w-xs">
                                {item.item_title || `Item #${item.item_copy_id}`}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {item.patron_name || "-"}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {getLostTypeLabel(item.lost_type)}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getLostStatusColor(item.status)}`}>
                                {formatStatus(item.status)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                              {formatCurrency(item.replacement_cost)}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatDate(item.reported_at)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                {(item.status === "reported" || item.status === "confirmed" || item.status === "charged") && (
                                  <>
                                    <button
                                      onClick={() => { setSelectedLostItem(item); setShowFoundModal(true) }}
                                      className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                                      title="Mark as Found"
                                    >
                                      <CheckCircle className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => { setSelectedLostItem(item); setShowWriteOffModal(true) }}
                                      className="p-1.5 text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-900/30 rounded-lg transition-colors"
                                      title="Write Off"
                                    >
                                      <Archive className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <FileX className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No lost items found</p>
                  </div>
                )}
              </div>
              {lostItemsData && (
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Showing {lostItemsData.items.length} of {lostItemsData.total} items
                </div>
              )}
            </div>
          )}

          {/* Damaged Items Tab */}
          {activeTab === "damaged" && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap gap-4 items-center bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Filters:</span>
                </div>
                <select
                  value={damagedStatusFilter}
                  onChange={(e) => setDamagedStatusFilter(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">All Statuses</option>
                  <option value="reported">Reported</option>
                  <option value="assessing">Assessing</option>
                  <option value="in_mending">In Mending</option>
                  <option value="repaired">Repaired</option>
                  <option value="withdrawn">Withdrawn</option>
                </select>
              </div>

              {/* Damaged Items Table */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {damagedLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : damagedItemsData?.items && damagedItemsData.items.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream/50 dark:bg-earth-700/50">
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          <th className="px-4 py-3 font-medium">Item</th>
                          <th className="px-4 py-3 font-medium">Patron</th>
                          <th className="px-4 py-3 font-medium">Severity</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Damage Types</th>
                          <th className="px-4 py-3 font-medium">Est. Repair</th>
                          <th className="px-4 py-3 font-medium">Reported</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {damagedItemsData.items.map((item) => (
                          <tr key={item.id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-medium text-lsc-dark dark:text-lsc-cream truncate max-w-xs">
                                {item.item_title || `Item #${item.item_copy_id}`}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {item.patron_name || "-"}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getSeverityColor(item.severity)}`}>
                                {formatStatus(item.severity)}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getDamagedStatusColor(item.status)}`}>
                                {formatStatus(item.status)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {item.damage_types?.join(", ") || "-"}
                            </td>
                            <td className="px-4 py-3 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                              {formatCurrency(item.estimated_repair_cost)}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatDate(item.reported_at)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                {(item.status === "reported" || item.status === "assessing") && (
                                  <button
                                    onClick={() => { setSelectedDamagedItem(item); setShowMendingModal(true) }}
                                    className="p-1.5 text-purple-600 hover:bg-purple-100 dark:hover:bg-purple-900/30 rounded-lg transition-colors"
                                    title="Send to Mending"
                                  >
                                    <Wrench className="w-4 h-4" />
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
                  <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No damaged items found</p>
                  </div>
                )}
              </div>
              {damagedItemsData && (
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Showing {damagedItemsData.items.length} of {damagedItemsData.total} items
                </div>
              )}
            </div>
          )}

          {/* Claims Returned Tab */}
          {activeTab === "claims" && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap gap-4 items-center bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Filters:</span>
                </div>
                <select
                  value={claimStatusFilter}
                  onChange={(e) => setClaimStatusFilter(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">All Statuses</option>
                  <option value="filed">Filed</option>
                  <option value="under_review">Under Review</option>
                  <option value="searching">Searching</option>
                  <option value="resolved_approved">Resolved - Approved</option>
                  <option value="resolved_denied">Resolved - Denied</option>
                  <option value="resolved_found">Resolved - Found</option>
                </select>
              </div>

              {/* Claims Table */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {claimsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : claimsData?.items && claimsData.items.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream/50 dark:bg-earth-700/50">
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          <th className="px-4 py-3 font-medium">Item</th>
                          <th className="px-4 py-3 font-medium">Patron</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Filed</th>
                          <th className="px-4 py-3 font-medium">Claimed Return</th>
                          <th className="px-4 py-3 font-medium">Previous Claims</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {claimsData.items.map((claim) => (
                          <tr key={claim.id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-medium text-lsc-dark dark:text-lsc-cream truncate max-w-xs">
                                {claim.item_title || `Item #${claim.item_copy_id}`}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {claim.patron_name || "-"}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getClaimStatusColor(claim.status)}`}>
                                {formatStatus(claim.status)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatDate(claim.filed_at)}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {claim.claimed_return_date ? formatDate(claim.claimed_return_date) : "-"}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {claim.patron_previous_claims_count > 0 && (
                                <span className={`${claim.patron_previous_claims_count >= 3 ? "text-red-600 dark:text-red-400" : ""}`}>
                                  {claim.patron_previous_claims_count}
                                </span>
                              )}
                              {claim.patron_previous_claims_count === 0 && "0"}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                {!claim.status.startsWith("resolved") && (
                                  <button
                                    onClick={() => { setSelectedClaim(claim); setShowResolveClaimModal(true) }}
                                    className="p-1.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                    title="Resolve Claim"
                                  >
                                    <CheckCircle className="w-4 h-4" />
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
                  <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No claims returned disputes found</p>
                  </div>
                )}
              </div>
              {claimsData && (
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Showing {claimsData.items.length} of {claimsData.total} claims
                </div>
              )}
            </div>
          )}

          {/* Mending Queue Tab */}
          {activeTab === "mending" && (
            <div className="space-y-4">
              {/* Summary Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                  <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm">Pending</span>
                  </div>
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {mendingData?.items.filter(i => !i.is_in_progress && !i.is_completed).length || 0}
                  </p>
                </div>
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                  <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
                    <Play className="w-4 h-4" />
                    <span className="text-sm">In Progress</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {mendingData?.items.filter(i => i.is_in_progress).length || 0}
                  </p>
                </div>
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                  <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm">High Priority</span>
                  </div>
                  <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                    {mendingData?.items.filter(i => i.priority >= 4 && !i.is_completed).length || 0}
                  </p>
                </div>
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                  <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm">Total</span>
                  </div>
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {mendingData?.total || 0}
                  </p>
                </div>
              </div>

              {/* Mending Queue Table */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {mendingLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : mendingData?.items && mendingData.items.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream/50 dark:bg-earth-700/50">
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          <th className="px-4 py-3 font-medium">Position</th>
                          <th className="px-4 py-3 font-medium">Item</th>
                          <th className="px-4 py-3 font-medium">Priority</th>
                          <th className="px-4 py-3 font-medium">Repair Type</th>
                          <th className="px-4 py-3 font-medium">Assigned To</th>
                          <th className="px-4 py-3 font-medium">Est. Time</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {mendingData.items.map((entry) => (
                          <tr key={entry.id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                            <td className="px-4 py-3 font-mono text-sm text-lsc-dark dark:text-lsc-cream">
                              #{entry.queue_position}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-lsc-dark dark:text-lsc-cream truncate max-w-xs">
                                {entry.item_title || `Item #${entry.item_copy_id}`}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                                entry.priority >= 4 ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" :
                                entry.priority >= 3 ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" :
                                "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                              }`}>
                                P{entry.priority}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {entry.repair_type || "-"}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {entry.assigned_to_name || "Unassigned"}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {entry.estimated_time_hours ? `${entry.estimated_time_hours}h` : "-"}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                                entry.is_completed ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" :
                                entry.is_in_progress ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" :
                                "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                              }`}>
                                {entry.is_completed ? "Completed" : entry.is_in_progress ? "In Progress" : "Pending"}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                {!entry.is_completed && (
                                  <button
                                    onClick={() => completeRepairMutation.mutate({
                                      mending_entry_id: entry.id,
                                      new_condition: "good",
                                    })}
                                    disabled={completeRepairMutation.isPending}
                                    className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                                    title="Mark Complete"
                                  >
                                    <CheckCircle className="w-4 h-4" />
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
                  <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <Wrench className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No items in mending queue</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Reports Tab */}
          {activeTab === "reports" && (
            <div className="space-y-6">
              {/* Financial Summary */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                  <DollarSign className="w-5 h-5" /> Financial Summary
                </h3>
                {financialLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : financialSummary ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Charges</p>
                      <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{formatCurrency(financialSummary.total_charges)}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Collected</p>
                      <p className="text-xl font-bold text-green-600 dark:text-green-400">{formatCurrency(financialSummary.total_collected)}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Outstanding</p>
                      <p className="text-xl font-bold text-orange-600 dark:text-orange-400">{formatCurrency(financialSummary.total_outstanding)}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Waived</p>
                      <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{formatCurrency(financialSummary.total_waived)}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Credits</p>
                      <p className="text-xl font-bold text-blue-600 dark:text-blue-400">{formatCurrency(financialSummary.total_credits)}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Collection Rate</p>
                      <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{(financialSummary.collection_rate * 100).toFixed(1)}%</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No financial data available</p>
                )}
              </div>

              {/* Inventory Summary */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5" /> Inventory Summary
                </h3>
                {inventoryLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : inventorySummary ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Lost</p>
                      <p className="text-xl font-bold text-red-600 dark:text-red-400">{inventorySummary.total_lost}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Damaged</p>
                      <p className="text-xl font-bold text-orange-600 dark:text-orange-400">{inventorySummary.total_damaged}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">In Mending</p>
                      <p className="text-xl font-bold text-purple-600 dark:text-purple-400">{inventorySummary.in_mending}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Items Found</p>
                      <p className="text-xl font-bold text-green-600 dark:text-green-400">{inventorySummary.items_found}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No inventory data available</p>
                )}
              </div>

              {/* Charges by Type */}
              {chargesByType && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" /> Charges by Type
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Lost Items</p>
                      <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{formatCurrency(chargesByType.lost_item_charges)}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Damaged Items</p>
                      <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{formatCurrency(chargesByType.damaged_item_charges)}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Processing Fees</p>
                      <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{formatCurrency(chargesByType.processing_fees)}</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total</p>
                      <p className="text-xl font-bold text-lsc-orange dark:text-lsc-orange-light">{formatCurrency(chargesByType.total)}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Patron Risk Report */}
              {patronRiskData && patronRiskData.length > 0 && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" /> High-Risk Patrons
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream/50 dark:bg-earth-700/50">
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          <th className="px-4 py-2 font-medium">Patron</th>
                          <th className="px-4 py-2 font-medium">Lost</th>
                          <th className="px-4 py-2 font-medium">Damaged</th>
                          <th className="px-4 py-2 font-medium">Claims</th>
                          <th className="px-4 py-2 font-medium">Total Charges</th>
                          <th className="px-4 py-2 font-medium">Risk Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {patronRiskData.map((patron) => (
                          <tr key={patron.patron_id}>
                            <td className="px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream">{patron.patron_name}</td>
                            <td className="px-4 py-2 text-sm">{patron.lost_item_count}</td>
                            <td className="px-4 py-2 text-sm">{patron.damaged_item_count}</td>
                            <td className="px-4 py-2 text-sm">{patron.claims_returned_count}</td>
                            <td className="px-4 py-2 text-sm">{formatCurrency(patron.total_charges)}</td>
                            <td className="px-4 py-2">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                                patron.risk_score >= 80 ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" :
                                patron.risk_score >= 50 ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" :
                                "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                              }`}>
                                {patron.risk_score}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bulk Operations Tab */}
          {activeTab === "bulk" && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-3 gap-6">
                {/* Bulk Write-Off */}
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                    <Archive className="w-5 h-5" /> Bulk Write-Off
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                    Write off multiple lost items that will not be recovered.
                  </p>
                  <button
                    onClick={() => setShowBulkWriteOffModal(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                  >
                    <Archive className="w-4 h-4" /> Open Bulk Write-Off
                  </button>
                </div>

                {/* Bulk Mending Assignment */}
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                    <Wrench className="w-5 h-5" /> Bulk Mending Assign
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                    Assign multiple mending queue items to a staff member.
                  </p>
                  <button
                    onClick={() => setShowBulkAssignModal(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
                  >
                    <Users className="w-4 h-4" /> Open Bulk Assign
                  </button>
                </div>

                {/* Auto-Convert Overdue */}
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                    <Clock className="w-5 h-5" /> Auto-Convert Overdue
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                    Automatically mark overdue items as lost after threshold.
                  </p>
                  <button
                    onClick={() => setShowAutoConvertModal(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                  >
                    <Clock className="w-4 h-4" /> Configure Auto-Convert
                  </button>
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-6">
                <h4 className="font-medium text-yellow-800 dark:text-yellow-400 mb-2 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" /> Bulk Operations Guidelines
                </h4>
                <ul className="text-sm text-yellow-700 dark:text-yellow-500 space-y-1 list-disc list-inside">
                  <li>Always preview changes before executing bulk operations</li>
                  <li>Bulk write-offs are permanent and cannot be undone</li>
                  <li>Auto-convert uses a dry-run mode by default - toggle off to execute</li>
                  <li>Maximum 100 items can be processed in a single bulk operation</li>
                </ul>
              </div>
            </div>
          )}

          {/* Modals */}
          {/* Found Item Modal */}
          {showFoundModal && selectedLostItem && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Mark Item as Found</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                  Item: <strong>{selectedLostItem.item_title || `Item #${selectedLostItem.item_copy_id}`}</strong>
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Condition</label>
                    <select
                      value={foundCondition}
                      onChange={(e) => setFoundCondition(e.target.value)}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    >
                      <option value="excellent">Excellent</option>
                      <option value="good">Good</option>
                      <option value="fair">Fair</option>
                      <option value="poor">Poor</option>
                      <option value="damaged">Damaged</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Notes (optional)</label>
                    <textarea
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                      placeholder="Where was it found, any notes..."
                    />
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => { setShowFoundModal(false); setSelectedLostItem(null) }}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => processFoundMutation.mutate({
                      lost_record_id: selectedLostItem.id,
                      found_condition: foundCondition,
                      ...(resolutionNotes && { resolution_notes: resolutionNotes }),
                    })}
                    disabled={processFoundMutation.isPending}
                    className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50"
                  >
                    {processFoundMutation.isPending ? "Processing..." : "Mark Found"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Write Off Modal */}
          {showWriteOffModal && selectedLostItem && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Write Off Lost Item</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                  Item: <strong>{selectedLostItem.item_title || `Item #${selectedLostItem.item_copy_id}`}</strong>
                </p>
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mb-4">
                  <p className="text-sm text-red-700 dark:text-red-400">
                    This action is permanent. The item will be removed from inventory.
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Notes (optional)</label>
                  <textarea
                    value={writeOffNotes}
                    onChange={(e) => setWriteOffNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    placeholder="Reason for write-off..."
                  />
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => { setShowWriteOffModal(false); setSelectedLostItem(null) }}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => writeOffMutation.mutate({
                      recordId: selectedLostItem.id,
                      ...(writeOffNotes && { notes: writeOffNotes }),
                    })}
                    disabled={writeOffMutation.isPending}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50"
                  >
                    {writeOffMutation.isPending ? "Processing..." : "Write Off"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Send to Mending Modal */}
          {showMendingModal && selectedDamagedItem && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Send to Mending Queue</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                  Item: <strong>{selectedDamagedItem.item_title || `Item #${selectedDamagedItem.item_copy_id}`}</strong>
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Priority (1-5)</label>
                    <select
                      value={bulkPriority}
                      onChange={(e) => setBulkPriority(parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    >
                      <option value={1}>1 - Low</option>
                      <option value={2}>2 - Below Normal</option>
                      <option value={3}>3 - Normal</option>
                      <option value={4}>4 - High</option>
                      <option value={5}>5 - Urgent</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => { setShowMendingModal(false); setSelectedDamagedItem(null) }}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => sendToMendingMutation.mutate({
                      damage_record_id: selectedDamagedItem.id,
                      priority: bulkPriority,
                    })}
                    disabled={sendToMendingMutation.isPending}
                    className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-50"
                  >
                    {sendToMendingMutation.isPending ? "Processing..." : "Send to Mending"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Resolve Claim Modal */}
          {showResolveClaimModal && selectedClaim && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Resolve Claim</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                  Item: <strong>{selectedClaim.item_title || `Item #${selectedClaim.item_copy_id}`}</strong><br />
                  Patron: <strong>{selectedClaim.patron_name}</strong>
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Resolution</label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          checked={claimApproved}
                          onChange={() => setClaimApproved(true)}
                          className="text-green-600"
                        />
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Approve</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          checked={!claimApproved}
                          onChange={() => setClaimApproved(false)}
                          className="text-red-600"
                        />
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Deny</span>
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Reason</label>
                    <textarea
                      value={claimResolutionReason}
                      onChange={(e) => setClaimResolutionReason(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                      placeholder="Explain the resolution decision..."
                      required
                    />
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => { setShowResolveClaimModal(false); setSelectedClaim(null) }}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => resolveClaimMutation.mutate({
                      dispute_id: selectedClaim.id,
                      approved: claimApproved,
                      resolution_reason: claimResolutionReason,
                    })}
                    disabled={resolveClaimMutation.isPending || !claimResolutionReason.trim()}
                    className={`flex-1 px-4 py-2 ${claimApproved ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"} text-white rounded-lg disabled:opacity-50`}
                  >
                    {resolveClaimMutation.isPending ? "Processing..." : claimApproved ? "Approve Claim" : "Deny Claim"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Auto-Convert Modal */}
          {showAutoConvertModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Auto-Convert Overdue Items</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                  Automatically mark items as lost if they have been overdue for a specified number of days.
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Days Overdue Threshold</label>
                    <input
                      type="number"
                      value={autoConvertDays}
                      onChange={(e) => setAutoConvertDays(parseInt(e.target.value) || 60)}
                      min={14}
                      max={365}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={autoConvertDryRun}
                      onChange={(e) => setAutoConvertDryRun(e.target.checked)}
                      className="rounded text-lsc-orange"
                    />
                    <span className="text-sm text-lsc-dark dark:text-lsc-cream">Preview only (dry run)</span>
                  </label>
                  {!autoConvertDryRun && (
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                      <p className="text-sm text-yellow-700 dark:text-yellow-400">
                        Warning: This will mark items as lost and charge patrons.
                      </p>
                    </div>
                  )}
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => setShowAutoConvertModal(false)}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => autoConvertMutation.mutate({
                      threshold_days: autoConvertDays,
                      dry_run: autoConvertDryRun,
                    })}
                    disabled={autoConvertMutation.isPending}
                    className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg disabled:opacity-50"
                  >
                    {autoConvertMutation.isPending ? "Processing..." : autoConvertDryRun ? "Preview" : "Convert"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bulk Write-Off Modal */}
          {showBulkWriteOffModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Bulk Write-Off Lost Items</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                  Select items to write off from the lost items list, then use this modal to process them.
                </p>
                {lostItemsData?.items && lostItemsData.items.filter(i => i.status !== "found" && i.status !== "written_off").length > 0 ? (
                  <>
                    <div className="max-h-60 overflow-y-auto border border-lsc-border dark:border-earth-600 rounded-lg mb-4">
                      {(() => {
                        const eligibleItems = lostItemsData.items.filter(i => i.status !== "found" && i.status !== "written_off")
                        const allIds = eligibleItems.map(i => i.id)
                        return eligibleItems.map((item, index) => (
                        <label key={item.id} className="flex items-center gap-3 p-3 border-b border-lsc-border dark:border-earth-600 last:border-b-0 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedLostItems.includes(item.id)}
                            onChange={(e) => {
                              const shiftKey = e.nativeEvent instanceof MouseEvent && e.nativeEvent.shiftKey
                              if (shiftKey && lastSelectedLostIndex !== null && lastSelectedLostIndex !== index) {
                                const start = Math.min(lastSelectedLostIndex, index)
                                const end = Math.max(lastSelectedLostIndex, index)
                                const rangeIds = allIds.slice(start, end + 1)
                                setSelectedLostItems(prev => Array.from(new Set([...prev, ...rangeIds])))
                              } else if (e.target.checked) {
                                setSelectedLostItems([...selectedLostItems, item.id])
                              } else {
                                setSelectedLostItems(selectedLostItems.filter(id => id !== item.id))
                              }
                              setLastSelectedLostIndex(index)
                            }}
                            className="rounded text-lsc-orange"
                            title="Hold Shift to select range"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{item.item_title || `Item #${item.item_copy_id}`}</p>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{formatCurrency(item.replacement_cost)}</p>
                          </div>
                        </label>
                      ))})()}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Notes (optional)</label>
                      <textarea
                        value={writeOffNotes}
                        onChange={(e) => setWriteOffNotes(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                        placeholder="Reason for bulk write-off..."
                      />
                    </div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
                      {selectedLostItems.length} items selected
                    </p>
                  </>
                ) : (
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No eligible items to write off.</p>
                )}
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => { setShowBulkWriteOffModal(false); setSelectedLostItems([]); setLastSelectedLostIndex(null) }}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => bulkWriteOffMutation.mutate({
                      lost_record_ids: selectedLostItems,
                      ...(writeOffNotes && { notes: writeOffNotes }),
                    })}
                    disabled={bulkWriteOffMutation.isPending || selectedLostItems.length === 0}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50"
                  >
                    {bulkWriteOffMutation.isPending ? "Processing..." : `Write Off ${selectedLostItems.length} Items`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bulk Assign Modal */}
          {showBulkAssignModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Bulk Assign Mending Queue</h3>
                {mendingData?.items && mendingData.items.filter(i => !i.is_completed).length > 0 ? (
                  <>
                    <div className="max-h-60 overflow-y-auto border border-lsc-border dark:border-earth-600 rounded-lg mb-4">
                      {(() => {
                        const eligibleItems = mendingData.items.filter(i => !i.is_completed)
                        const allIds = eligibleItems.map(i => i.id)
                        return eligibleItems.map((entry, index) => (
                        <label key={entry.id} className="flex items-center gap-3 p-3 border-b border-lsc-border dark:border-earth-600 last:border-b-0 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedMendingItems.includes(entry.id)}
                            onChange={(e) => {
                              const shiftKey = e.nativeEvent instanceof MouseEvent && e.nativeEvent.shiftKey
                              if (shiftKey && lastSelectedMendingIndex !== null && lastSelectedMendingIndex !== index) {
                                const start = Math.min(lastSelectedMendingIndex, index)
                                const end = Math.max(lastSelectedMendingIndex, index)
                                const rangeIds = allIds.slice(start, end + 1)
                                setSelectedMendingItems(prev => Array.from(new Set([...prev, ...rangeIds])))
                              } else if (e.target.checked) {
                                setSelectedMendingItems([...selectedMendingItems, entry.id])
                              } else {
                                setSelectedMendingItems(selectedMendingItems.filter(id => id !== entry.id))
                              }
                              setLastSelectedMendingIndex(index)
                            }}
                            className="rounded text-lsc-orange"
                            title="Hold Shift to select range"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{entry.item_title || `Item #${entry.item_copy_id}`}</p>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Priority: P{entry.priority}</p>
                          </div>
                        </label>
                      ))})()}
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Assign to Staff ID</label>
                        <input
                          type="number"
                          value={bulkAssignStaffId}
                          onChange={(e) => setBulkAssignStaffId(e.target.value)}
                          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                          placeholder="Enter staff member ID"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Priority Override (optional)</label>
                        <select
                          value={bulkPriority}
                          onChange={(e) => setBulkPriority(parseInt(e.target.value))}
                          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                        >
                          <option value={0}>Keep current</option>
                          <option value={1}>1 - Low</option>
                          <option value={2}>2 - Below Normal</option>
                          <option value={3}>3 - Normal</option>
                          <option value={4}>4 - High</option>
                          <option value={5}>5 - Urgent</option>
                        </select>
                      </div>
                    </div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
                      {selectedMendingItems.length} items selected
                    </p>
                  </>
                ) : (
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No pending items in mending queue.</p>
                )}
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => { setShowBulkAssignModal(false); setSelectedMendingItems([]); setLastSelectedMendingIndex(null) }}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => bulkAssignMutation.mutate({
                      mending_entry_ids: selectedMendingItems,
                      assigned_to_id: parseInt(bulkAssignStaffId),
                      ...(bulkPriority > 0 && { priority: bulkPriority }),
                    })}
                    disabled={bulkAssignMutation.isPending || selectedMendingItems.length === 0 || !bulkAssignStaffId}
                    className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-50"
                  >
                    {bulkAssignMutation.isPending ? "Processing..." : `Assign ${selectedMendingItems.length} Items`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
