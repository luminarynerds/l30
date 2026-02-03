import { useState, useEffect, useCallback } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  Laptop, Loader2, Search, Plus, Clock, Calendar, Users,
  AlertTriangle, Wrench, Package, BarChart3, FileCheck,
  Play, CheckCircle, XCircle, RefreshCw, Eye, Edit2, Trash2,
  QrCode, ArrowLeftRight, ChevronRight, DollarSign, X, Bell,
  AlertCircle, CheckCircle2, Wifi, Camera, Tablet, Gamepad2,
  Telescope, Microscope, Hammer, Box
} from "lucide-react"
import toast from "react-hot-toast"
import {
  listEquipment,
  getEquipment,
  createEquipment,
  updateEquipment,
  retireEquipment,
  checkoutEquipment,
  returnEquipment,
  getPatronEquipmentCheckouts,
  getEquipmentReservations,
  cancelReservation,
  scheduleMaintenance,
  startMaintenance,
  completeMaintenance,
  getMaintenanceHistory,
  getEquipmentDueForMaintenance,
  getActiveAlerts,
  acknowledgeAlert,
  resolveAlert,
  processOverdueAlerts,
  getEquipmentSummary,
  formatEquipmentType,
  formatCondition,
  formatStatus,
  getStatusColor,
  getConditionColor,
  type Equipment,
  type EquipmentType,
  type EquipmentStatus,
  type EquipmentCondition,
  type EquipmentCheckout,
  type EquipmentReservation,
  type MaintenanceRecord,
  type EquipmentAlert,
  type EquipmentReportSummary,
  type EquipmentCreate,
  type EquipmentUpdate,
  type CheckoutReturn,
  type MaintenanceType,
  type MaintenanceComplete,
} from "../services/equipment-api"

type TabId = "equipment" | "checkouts" | "reservations" | "maintenance" | "alerts" | "reports"

const EQUIPMENT_TYPES: EquipmentType[] = [
  'laptop', 'hotspot', 'projector', 'tablet', 'e_reader', 'camera',
  'audio_recorder', 'gaming_console', 'vr_headset', 'telescope', 'microscope', 'tools', 'other'
]

const EQUIPMENT_STATUSES: EquipmentStatus[] = [
  'available', 'checked_out', 'reserved', 'maintenance', 'retired', 'lost'
]

const EQUIPMENT_CONDITIONS: EquipmentCondition[] = [
  'excellent', 'good', 'fair', 'poor', 'needs_repair', 'non_functional'
]

const MAINTENANCE_TYPES: MaintenanceType[] = [
  'routine', 'repair', 'cleaning', 'inspection', 'upgrade', 'emergency'
]

function getEquipmentIcon(type: EquipmentType | null) {
  const iconClass = "w-5 h-5"
  switch (type) {
    case 'laptop': return <Laptop className={iconClass} />
    case 'hotspot': return <Wifi className={iconClass} />
    case 'camera': return <Camera className={iconClass} />
    case 'tablet': return <Tablet className={iconClass} />
    case 'gaming_console': return <Gamepad2 className={iconClass} />
    case 'telescope': return <Telescope className={iconClass} />
    case 'microscope': return <Microscope className={iconClass} />
    case 'tools': return <Hammer className={iconClass} />
    default: return <Box className={iconClass} />
  }
}

export default function StaffEquipmentPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [activeTab, setActiveTab] = useState<TabId>((searchParams.get("tab") as TabId) || "equipment")

  // Filters
  const [searchQuery, setSearchQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState<EquipmentType | "">("")
  const [statusFilter, setStatusFilter] = useState<EquipmentStatus | "">("")
  const [conditionFilter, setConditionFilter] = useState<EquipmentCondition | "">("")

  // Modals
  const [showEquipmentForm, setShowEquipmentForm] = useState(false)
  const [editingEquipment, setEditingEquipment] = useState<Equipment | null>(null)
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null)
  const [showCheckoutModal, setShowCheckoutModal] = useState(false)
  const [showReturnModal, setShowReturnModal] = useState(false)
  const [selectedCheckout, setSelectedCheckout] = useState<EquipmentCheckout | null>(null)
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false)
  const [showMaintenanceCompleteForm, setShowMaintenanceCompleteForm] = useState(false)
  const [selectedMaintenance, setSelectedMaintenance] = useState<MaintenanceRecord | null>(null)

  // Form state
  const [equipmentForm, setEquipmentForm] = useState<EquipmentCreate>({
    name: "",
    equipment_type: "laptop",
    description: "",
    barcode: "",
    serial_number: "",
    manufacturer: "",
    model: "",
    condition: "good",
    location: "",
    loan_period_days: 14,
    max_renewals: 2,
    deposit_required: "",
    included_accessories: "",
    return_instructions: "",
    notes: "",
  })
  const [returnForm, setReturnForm] = useState<CheckoutReturn>({
    condition_at_return: "good",
    return_notes: "",
    refund_deposit: true,
    deposit_deduction_amount: "",
    deposit_deduction_reason: "",
  })
  const [maintenanceForm, setMaintenanceForm] = useState({
    equipment_id: 0,
    maintenance_type: "routine" as MaintenanceType,
    scheduled_date: "",
    description: "",
  })
  const [maintenanceCompleteForm, setMaintenanceCompleteForm] = useState<MaintenanceComplete>({
    work_performed: "",
    condition_after: "good",
    issues_found: "",
    parts_cost: "",
    labor_cost: "",
    external_vendor: "",
    vendor_invoice: "",
    requires_followup: false,
    followup_notes: "",
    followup_date: "",
  })
  const [checkoutPatronId, setCheckoutPatronId] = useState("")
  const [checkoutNotes, setCheckoutNotes] = useState("")
  const [depositCollected, setDepositCollected] = useState(false)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  useEffect(() => {
    const tab = searchParams.get("tab") as TabId
    if (tab && ["equipment", "checkouts", "reservations", "maintenance", "alerts", "reports"].includes(tab)) {
      setActiveTab(tab)
    }
  }, [searchParams])

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab)
    setSearchParams({ tab })
  }

  // Equipment list query
  const { data: equipmentData, isLoading: equipmentLoading, refetch: refetchEquipment } = useQuery({
    queryKey: ["staff-equipment", typeFilter, statusFilter, conditionFilter, searchQuery],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, page: 1, per_page: 50, pages: 0 }
      return await listEquipment(token, {
        per_page: 50,
        equipment_type: typeFilter || undefined,
        status: statusFilter || undefined,
        condition: conditionFilter || undefined,
        search: searchQuery || undefined,
      })
    },
    enabled: !!token && activeTab === "equipment",
  })

  // Summary report for dashboard
  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ["staff-equipment-summary"],
    queryFn: async () => {
      if (!token) return null
      return await getEquipmentSummary(token)
    },
    enabled: !!token && (activeTab === "equipment" || activeTab === "reports"),
  })

  // Equipment due for maintenance
  const { data: maintenanceDueData } = useQuery({
    queryKey: ["equipment-maintenance-due"],
    queryFn: async () => {
      if (!token) return []
      return await getEquipmentDueForMaintenance(token)
    },
    enabled: !!token && (activeTab === "maintenance" || activeTab === "equipment"),
  })

  // Alerts query
  const { data: alertsData, isLoading: alertsLoading, refetch: refetchAlerts } = useQuery({
    queryKey: ["equipment-alerts"],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, page: 1, per_page: 50, pages: 0 }
      return await getActiveAlerts(token, { per_page: 50 })
    },
    enabled: !!token && activeTab === "alerts",
  })

  // Create equipment mutation
  const createEquipmentMutation = useMutation({
    mutationFn: async (data: EquipmentCreate) => {
      if (!token) throw new Error("Not authenticated")
      return await createEquipment(token, data)
    },
    onSuccess: () => {
      toast.success("Equipment created successfully")
      setShowEquipmentForm(false)
      resetEquipmentForm()
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
      queryClient.invalidateQueries({ queryKey: ["staff-equipment-summary"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Update equipment mutation
  const updateEquipmentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: EquipmentUpdate }) => {
      if (!token) throw new Error("Not authenticated")
      return await updateEquipment(token, id, data)
    },
    onSuccess: () => {
      toast.success("Equipment updated successfully")
      setShowEquipmentForm(false)
      setEditingEquipment(null)
      resetEquipmentForm()
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Retire equipment mutation
  const retireEquipmentMutation = useMutation({
    mutationFn: async ({ id, notes }: { id: number; notes?: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await retireEquipment(token, id, notes)
    },
    onSuccess: () => {
      toast.success("Equipment retired")
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
      queryClient.invalidateQueries({ queryKey: ["staff-equipment-summary"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Checkout equipment mutation
  const checkoutMutation = useMutation({
    mutationFn: async ({ equipmentId, patronId, notes, deposit }: { equipmentId: number; patronId: number; notes?: string; deposit?: boolean }) => {
      if (!token) throw new Error("Not authenticated")
      return await checkoutEquipment(token, {
        equipment_id: equipmentId,
        patron_id: patronId,
        checkout_notes: notes,
        deposit_collected: deposit,
      })
    },
    onSuccess: () => {
      toast.success("Equipment checked out")
      setShowCheckoutModal(false)
      setSelectedEquipment(null)
      setCheckoutPatronId("")
      setCheckoutNotes("")
      setDepositCollected(false)
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
      queryClient.invalidateQueries({ queryKey: ["staff-equipment-summary"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Return equipment mutation
  const returnMutation = useMutation({
    mutationFn: async ({ checkoutId, data }: { checkoutId: number; data: CheckoutReturn }) => {
      if (!token) throw new Error("Not authenticated")
      return await returnEquipment(token, checkoutId, data)
    },
    onSuccess: () => {
      toast.success("Equipment returned")
      setShowReturnModal(false)
      setSelectedCheckout(null)
      setReturnForm({
        condition_at_return: "good",
        return_notes: "",
        refund_deposit: true,
        deposit_deduction_amount: "",
        deposit_deduction_reason: "",
      })
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
      queryClient.invalidateQueries({ queryKey: ["staff-equipment-summary"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Schedule maintenance mutation
  const scheduleMaintenanceMutation = useMutation({
    mutationFn: async (data: typeof maintenanceForm) => {
      if (!token) throw new Error("Not authenticated")
      return await scheduleMaintenance(token, data)
    },
    onSuccess: () => {
      toast.success("Maintenance scheduled")
      setShowMaintenanceForm(false)
      setMaintenanceForm({
        equipment_id: 0,
        maintenance_type: "routine",
        scheduled_date: "",
        description: "",
      })
      queryClient.invalidateQueries({ queryKey: ["equipment-maintenance-due"] })
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Start maintenance mutation
  const startMaintenanceMutation = useMutation({
    mutationFn: async (maintenanceId: number) => {
      if (!token) throw new Error("Not authenticated")
      return await startMaintenance(token, maintenanceId)
    },
    onSuccess: () => {
      toast.success("Maintenance started")
      queryClient.invalidateQueries({ queryKey: ["equipment-maintenance-due"] })
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Complete maintenance mutation
  const completeMaintenanceMutation = useMutation({
    mutationFn: async ({ maintenanceId, data }: { maintenanceId: number; data: MaintenanceComplete }) => {
      if (!token) throw new Error("Not authenticated")
      return await completeMaintenance(token, maintenanceId, data)
    },
    onSuccess: () => {
      toast.success("Maintenance completed")
      setShowMaintenanceCompleteForm(false)
      setSelectedMaintenance(null)
      queryClient.invalidateQueries({ queryKey: ["equipment-maintenance-due"] })
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Acknowledge alert mutation
  const acknowledgeAlertMutation = useMutation({
    mutationFn: async ({ alertId, notes }: { alertId: number; notes?: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await acknowledgeAlert(token, alertId, notes)
    },
    onSuccess: () => {
      toast.success("Alert acknowledged")
      queryClient.invalidateQueries({ queryKey: ["equipment-alerts"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Resolve alert mutation
  const resolveAlertMutation = useMutation({
    mutationFn: async ({ alertId, notes }: { alertId: number; notes?: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await resolveAlert(token, alertId, notes)
    },
    onSuccess: () => {
      toast.success("Alert resolved")
      queryClient.invalidateQueries({ queryKey: ["equipment-alerts"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Process overdue alerts mutation
  const processOverdueMutation = useMutation({
    mutationFn: async () => {
      if (!token) throw new Error("Not authenticated")
      return await processOverdueAlerts(token)
    },
    onSuccess: (data) => {
      toast.success(`${data.alerts_created} overdue alert(s) created`)
      queryClient.invalidateQueries({ queryKey: ["equipment-alerts"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const resetEquipmentForm = () => {
    setEquipmentForm({
      name: "",
      equipment_type: "laptop",
      description: "",
      barcode: "",
      serial_number: "",
      manufacturer: "",
      model: "",
      condition: "good",
      location: "",
      loan_period_days: 14,
      max_renewals: 2,
      deposit_required: "",
      included_accessories: "",
      return_instructions: "",
      notes: "",
    })
  }

  const handleEditEquipment = (equipment: Equipment) => {
    setEditingEquipment(equipment)
    setEquipmentForm({
      name: equipment.name,
      equipment_type: equipment.equipment_type,
      description: equipment.description || "",
      barcode: equipment.barcode,
      serial_number: equipment.serial_number || "",
      manufacturer: equipment.manufacturer || "",
      model: equipment.model || "",
      condition: equipment.condition,
      location: equipment.location || "",
      loan_period_days: equipment.loan_period_days,
      max_renewals: equipment.max_renewals,
      deposit_required: equipment.deposit_required || "",
      included_accessories: equipment.included_accessories || "",
      return_instructions: equipment.return_instructions || "",
      notes: equipment.notes || "",
    })
    setShowEquipmentForm(true)
  }

  const handleSubmitEquipmentForm = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingEquipment) {
      updateEquipmentMutation.mutate({ id: editingEquipment.id, data: equipmentForm })
    } else {
      createEquipmentMutation.mutate(equipmentForm)
    }
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "equipment", label: "Equipment", icon: <Laptop className="w-4 h-4" /> },
    { id: "checkouts", label: "Checkouts", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { id: "reservations", label: "Reservations", icon: <Calendar className="w-4 h-4" /> },
    { id: "maintenance", label: "Maintenance", icon: <Wrench className="w-4 h-4" /> },
    { id: "alerts", label: "Alerts", icon: <Bell className="w-4 h-4" /> },
    { id: "reports", label: "Reports", icon: <BarChart3 className="w-4 h-4" /> },
  ]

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
        <StaffSidebar activeTab="equipment" />
        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
                <Laptop className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Equipment Management
                </h1>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Manage equipment lending, maintenance, and reservations
                </p>
              </div>
            </div>
            <button
              onClick={() => refetchEquipment()}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {/* Summary Stats */}
          {summaryData && activeTab === "equipment" && (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{summaryData.total_equipment}</p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Equipment</p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{summaryData.available_count}</p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Available</p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{summaryData.checked_out_count}</p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Checked Out</p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{summaryData.maintenance_count}</p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">In Maintenance</p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{summaryData.overdue_checkouts}</p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Overdue</p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{summaryData.active_reservations}</p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Reservations</p>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="border-b border-lsc-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
                      : "border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream"
                  }`}
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                  {tab.id === "alerts" && alertsData && alertsData.total > 0 && (
                    <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">{alertsData.total}</span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          {activeTab === "equipment" && (
            <div className="space-y-4">
              {/* Filters and Actions */}
              <div className="flex flex-wrap gap-4 items-center justify-between">
                <div className="flex flex-wrap gap-2 items-center">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search equipment..."
                      className="pl-10 pr-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-sm w-64"
                    />
                  </div>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as EquipmentType | "")}
                    className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-sm"
                  >
                    <option value="">All Types</option>
                    {EQUIPMENT_TYPES.map((type) => (
                      <option key={type} value={type}>{formatEquipmentType(type)}</option>
                    ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as EquipmentStatus | "")}
                    className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-sm"
                  >
                    <option value="">All Statuses</option>
                    {EQUIPMENT_STATUSES.map((status) => (
                      <option key={status} value={status}>{formatStatus(status)}</option>
                    ))}
                  </select>
                  <select
                    value={conditionFilter}
                    onChange={(e) => setConditionFilter(e.target.value as EquipmentCondition | "")}
                    className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-sm"
                  >
                    <option value="">All Conditions</option>
                    {EQUIPMENT_CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>{formatCondition(cond)}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => {
                    setEditingEquipment(null)
                    resetEquipmentForm()
                    setShowEquipmentForm(true)
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm font-medium"
                >
                  <Plus className="w-4 h-4" /> Add Equipment
                </button>
              </div>

              {/* Equipment due for maintenance warning */}
              {maintenanceDueData && maintenanceDueData.length > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-400 mb-2">
                    <AlertTriangle className="w-5 h-5" />
                    <span className="font-medium">Equipment Due for Maintenance ({maintenanceDueData.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {maintenanceDueData.slice(0, 5).map((eq) => (
                      <span key={eq.id} className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 rounded text-sm text-yellow-800 dark:text-yellow-400">
                        {eq.name}
                      </span>
                    ))}
                    {maintenanceDueData.length > 5 && (
                      <span className="text-sm text-yellow-700 dark:text-yellow-500">+{maintenanceDueData.length - 5} more</span>
                    )}
                  </div>
                </div>
              )}

              {/* Equipment List */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {equipmentLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : equipmentData?.items && equipmentData.items.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream/50 dark:bg-earth-900/50">
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          <th className="px-4 py-3 font-medium">Equipment</th>
                          <th className="px-4 py-3 font-medium">Type</th>
                          <th className="px-4 py-3 font-medium">Barcode</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Condition</th>
                          <th className="px-4 py-3 font-medium">Location</th>
                          <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {equipmentData.items.map((equipment) => (
                          <tr key={equipment.id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-700 rounded-lg flex items-center justify-center text-lsc-orange dark:text-lsc-orange-light">
                                  {getEquipmentIcon(equipment.equipment_type)}
                                </div>
                                <div>
                                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">{equipment.name}</p>
                                  {equipment.manufacturer && (
                                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                                      {equipment.manufacturer} {equipment.model}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatEquipmentType(equipment.equipment_type)}
                            </td>
                            <td className="px-4 py-3 font-mono text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {equipment.barcode}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(equipment.status)}`}>
                                {formatStatus(equipment.status)}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getConditionColor(equipment.condition)}`}>
                                {formatCondition(equipment.condition)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {equipment.location || "-"}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-2">
                                {equipment.status === "available" && (
                                  <button
                                    onClick={() => {
                                      setSelectedEquipment(equipment)
                                      setShowCheckoutModal(true)
                                    }}
                                    className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded"
                                    title="Checkout"
                                  >
                                    <ArrowLeftRight className="w-4 h-4" />
                                  </button>
                                )}
                                <button
                                  onClick={() => handleEditEquipment(equipment)}
                                  className="p-1.5 text-lsc-dark/70 hover:bg-lsc-cream dark:text-lsc-cream/70 dark:hover:bg-earth-700 rounded"
                                  title="Edit"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedEquipment(equipment)
                                    setMaintenanceForm({ ...maintenanceForm, equipment_id: equipment.id })
                                    setShowMaintenanceForm(true)
                                  }}
                                  className="p-1.5 text-yellow-600 hover:bg-yellow-100 dark:hover:bg-yellow-900/30 rounded"
                                  title="Schedule Maintenance"
                                >
                                  <Wrench className="w-4 h-4" />
                                </button>
                                {equipment.status !== "retired" && (
                                  <button
                                    onClick={() => {
                                      if (confirm("Are you sure you want to retire this equipment?")) {
                                        const notes = prompt("Retirement notes (optional):")
                                        retireEquipmentMutation.mutate({ id: equipment.id, notes: notes || undefined })
                                      }
                                    }}
                                    className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                                    title="Retire"
                                  >
                                    <Trash2 className="w-4 h-4" />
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
                    <Laptop className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No equipment found</p>
                    <button
                      onClick={() => setShowEquipmentForm(true)}
                      className="mt-4 text-lsc-orange hover:underline"
                    >
                      Add your first equipment item
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "checkouts" && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Active Checkouts</h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                View and manage equipment checkouts. Use the Circulation page to process returns.
              </p>
              <div className="mt-4 text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                <ArrowLeftRight className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Search for a patron to view their equipment checkouts</p>
              </div>
            </div>
          )}

          {activeTab === "reservations" && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Equipment Reservations</h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                View and manage equipment reservations from patrons.
              </p>
              <div className="mt-4 text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Select an equipment item to view its reservations</p>
              </div>
            </div>
          )}

          {activeTab === "maintenance" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Maintenance Schedule</h3>
                <button
                  onClick={() => {
                    setMaintenanceForm({
                      equipment_id: 0,
                      maintenance_type: "routine",
                      scheduled_date: "",
                      description: "",
                    })
                    setShowMaintenanceForm(true)
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm font-medium"
                >
                  <Plus className="w-4 h-4" /> Schedule Maintenance
                </button>
              </div>

              {maintenanceDueData && maintenanceDueData.length > 0 ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-lsc-cream/50 dark:bg-earth-900/50">
                      <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                        <th className="px-4 py-3 font-medium">Equipment</th>
                        <th className="px-4 py-3 font-medium">Type</th>
                        <th className="px-4 py-3 font-medium">Barcode</th>
                        <th className="px-4 py-3 font-medium">Condition</th>
                        <th className="px-4 py-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                      {maintenanceDueData.map((eq) => (
                        <tr key={eq.id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30">
                          <td className="px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">{eq.name}</td>
                          <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{formatEquipmentType(eq.equipment_type)}</td>
                          <td className="px-4 py-3 font-mono text-sm">{eq.barcode}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getConditionColor(eq.condition)}`}>
                              {formatCondition(eq.condition)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => {
                                setMaintenanceForm({ ...maintenanceForm, equipment_id: eq.id })
                                setShowMaintenanceForm(true)
                              }}
                              className="px-3 py-1.5 bg-yellow-500 hover:bg-yellow-600 text-white text-sm rounded-lg"
                            >
                              Schedule
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 text-center">
                  <Wrench className="w-12 h-12 mx-auto mb-3 opacity-50 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No equipment currently due for maintenance</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "alerts" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Equipment Alerts</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => processOverdueMutation.mutate()}
                    disabled={processOverdueMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg text-sm"
                  >
                    <RefreshCw className={`w-4 h-4 ${processOverdueMutation.isPending ? "motion-safe:animate-spin" : ""}`} />
                    Process Overdues
                  </button>
                  <button
                    onClick={() => refetchAlerts()}
                    className="flex items-center gap-2 px-4 py-2 bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg text-sm"
                  >
                    <RefreshCw className="w-4 h-4" /> Refresh
                  </button>
                </div>
              </div>

              {alertsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
                </div>
              ) : alertsData?.items && alertsData.items.length > 0 ? (
                <div className="space-y-3">
                  {alertsData.items.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-4 rounded-xl border ${
                        alert.priority === "high"
                          ? "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800"
                          : alert.priority === "medium"
                          ? "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800"
                          : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg ${
                            alert.priority === "high" ? "bg-red-100 dark:bg-red-900/40" :
                            alert.priority === "medium" ? "bg-yellow-100 dark:bg-yellow-900/40" :
                            "bg-blue-100 dark:bg-blue-900/40"
                          }`}>
                            <AlertCircle className={`w-5 h-5 ${
                              alert.priority === "high" ? "text-red-600 dark:text-red-400" :
                              alert.priority === "medium" ? "text-yellow-600 dark:text-yellow-400" :
                              "text-blue-600 dark:text-blue-400"
                            }`} />
                          </div>
                          <div>
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream">{alert.title}</p>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">{alert.message}</p>
                            <div className="flex flex-wrap gap-2 mt-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                              {alert.equipment_name && <span>Equipment: {alert.equipment_name}</span>}
                              {alert.patron_name && <span>Patron: {alert.patron_name}</span>}
                              {alert.days_overdue && <span>Days overdue: {alert.days_overdue}</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {!alert.acknowledged_at && (
                            <button
                              onClick={() => acknowledgeAlertMutation.mutate({ alertId: alert.id })}
                              disabled={acknowledgeAlertMutation.isPending}
                              className="px-3 py-1.5 bg-yellow-500 hover:bg-yellow-600 text-white text-sm rounded-lg"
                            >
                              Acknowledge
                            </button>
                          )}
                          {!alert.resolved_at && (
                            <button
                              onClick={() => {
                                const notes = prompt("Resolution notes (optional):")
                                resolveAlertMutation.mutate({ alertId: alert.id, notes: notes || undefined })
                              }}
                              disabled={resolveAlertMutation.isPending}
                              className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-sm rounded-lg"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 text-center">
                  <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-green-500 opacity-70" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No active alerts</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "reports" && (
            <div className="space-y-4">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Equipment Reports</h3>

              {summaryData && (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">Equipment by Type</h4>
                    <div className="space-y-2">
                      {summaryData.types_breakdown && Object.entries(summaryData.types_breakdown).map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between">
                          <span className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{formatEquipmentType(type as EquipmentType)}</span>
                          <span className="font-medium text-lsc-dark dark:text-lsc-cream">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">Quick Stats</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">Total Value</span>
                        <span className="font-medium text-lsc-dark dark:text-lsc-cream">${Number(summaryData.total_value || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">Pending Maintenance</span>
                        <span className="font-medium text-yellow-600 dark:text-yellow-400">{summaryData.pending_maintenance}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">Retired Items</span>
                        <span className="font-medium text-lsc-dark/60 dark:text-lsc-cream/60">{summaryData.retired_count}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">Generate Reports</h4>
                    <div className="space-y-2">
                      <button className="w-full flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg hover:bg-lsc-border dark:hover:bg-earth-700 transition-colors text-left">
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Utilization Report</span>
                        <ChevronRight className="w-4 h-4 text-lsc-dark/40" />
                      </button>
                      <button className="w-full flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg hover:bg-lsc-border dark:hover:bg-earth-700 transition-colors text-left">
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Popular Equipment</span>
                        <ChevronRight className="w-4 h-4 text-lsc-dark/40" />
                      </button>
                      <button className="w-full flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg hover:bg-lsc-border dark:hover:bg-earth-700 transition-colors text-left">
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Maintenance History</span>
                        <ChevronRight className="w-4 h-4 text-lsc-dark/40" />
                      </button>
                      <button className="w-full flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg hover:bg-lsc-border dark:hover:bg-earth-700 transition-colors text-left">
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Overdue Report</span>
                        <ChevronRight className="w-4 h-4 text-lsc-dark/40" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Equipment Form Modal */}
      {showEquipmentForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl w-full max-w-2xl my-8">
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                {editingEquipment ? "Edit Equipment" : "Add New Equipment"}
              </h2>
              <button
                onClick={() => {
                  setShowEquipmentForm(false)
                  setEditingEquipment(null)
                }}
                className="p-2 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitEquipmentForm} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Name *</label>
                  <input
                    type="text"
                    value={equipmentForm.name}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, name: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Type *</label>
                  <select
                    value={equipmentForm.equipment_type}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, equipment_type: e.target.value as EquipmentType })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    required
                  >
                    {EQUIPMENT_TYPES.map((type) => (
                      <option key={type} value={type}>{formatEquipmentType(type)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Condition</label>
                  <select
                    value={equipmentForm.condition}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, condition: e.target.value as EquipmentCondition })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  >
                    {EQUIPMENT_CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>{formatCondition(cond)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Barcode</label>
                  <input
                    type="text"
                    value={equipmentForm.barcode}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, barcode: e.target.value })}
                    placeholder="Auto-generated if empty"
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream font-mono"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Serial Number</label>
                  <input
                    type="text"
                    value={equipmentForm.serial_number}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, serial_number: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Manufacturer</label>
                  <input
                    type="text"
                    value={equipmentForm.manufacturer}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, manufacturer: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Model</label>
                  <input
                    type="text"
                    value={equipmentForm.model}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, model: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Location</label>
                  <input
                    type="text"
                    value={equipmentForm.location}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, location: e.target.value })}
                    placeholder="e.g., Tech Desk"
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Loan Period (days)</label>
                  <input
                    type="number"
                    value={equipmentForm.loan_period_days}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, loan_period_days: parseInt(e.target.value) || 14 })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    min={1}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Max Renewals</label>
                  <input
                    type="number"
                    value={equipmentForm.max_renewals}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, max_renewals: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    min={0}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Deposit Required ($)</label>
                  <input
                    type="text"
                    value={equipmentForm.deposit_required}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, deposit_required: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Description</label>
                  <textarea
                    value={equipmentForm.description}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, description: e.target.value })}
                    rows={2}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream resize-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Included Accessories</label>
                  <input
                    type="text"
                    value={equipmentForm.included_accessories}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, included_accessories: e.target.value })}
                    placeholder="e.g., Charger, case, mouse"
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Return Instructions</label>
                  <textarea
                    value={equipmentForm.return_instructions}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, return_instructions: e.target.value })}
                    rows={2}
                    placeholder="Special instructions for returning this equipment"
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream resize-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Notes</label>
                  <textarea
                    value={equipmentForm.notes}
                    onChange={(e) => setEquipmentForm({ ...equipmentForm, notes: e.target.value })}
                    rows={2}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream resize-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowEquipmentForm(false)
                    setEditingEquipment(null)
                  }}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createEquipmentMutation.isPending || updateEquipmentMutation.isPending}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium flex items-center gap-2"
                >
                  {(createEquipmentMutation.isPending || updateEquipmentMutation.isPending) && (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  )}
                  {editingEquipment ? "Update Equipment" : "Create Equipment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckoutModal && selectedEquipment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                Checkout Equipment
              </h2>
              <button
                onClick={() => {
                  setShowCheckoutModal(false)
                  setSelectedEquipment(null)
                }}
                className="p-2 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!checkoutPatronId) {
                  toast.error("Please enter a patron ID")
                  return
                }
                checkoutMutation.mutate({
                  equipmentId: selectedEquipment.id,
                  patronId: parseInt(checkoutPatronId),
                  notes: checkoutNotes || undefined,
                  deposit: depositCollected,
                })
              }}
              className="p-6 space-y-4"
            >
              <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  {getEquipmentIcon(selectedEquipment.equipment_type)}
                  <div>
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">{selectedEquipment.name}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{selectedEquipment.barcode}</p>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Patron ID *</label>
                <input
                  type="number"
                  value={checkoutPatronId}
                  onChange={(e) => setCheckoutPatronId(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Notes</label>
                <textarea
                  value={checkoutNotes}
                  onChange={(e) => setCheckoutNotes(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream resize-none"
                />
              </div>
              {selectedEquipment.deposit_required && Number(selectedEquipment.deposit_required) > 0 && (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={depositCollected}
                    onChange={(e) => setDepositCollected(e.target.checked)}
                    className="rounded border-lsc-border"
                  />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                    Deposit collected (${selectedEquipment.deposit_required})
                  </span>
                </label>
              )}
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowCheckoutModal(false)
                    setSelectedEquipment(null)
                  }}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={checkoutMutation.isPending}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center gap-2"
                >
                  {checkoutMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                  Checkout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Maintenance Form Modal */}
      {showMaintenanceForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                Schedule Maintenance
              </h2>
              <button
                onClick={() => setShowMaintenanceForm(false)}
                className="p-2 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                scheduleMaintenanceMutation.mutate(maintenanceForm)
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Equipment *</label>
                <select
                  value={maintenanceForm.equipment_id}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, equipment_id: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  required
                >
                  <option value={0}>Select equipment...</option>
                  {equipmentData?.items.map((eq) => (
                    <option key={eq.id} value={eq.id}>{eq.name} ({eq.barcode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Maintenance Type *</label>
                <select
                  value={maintenanceForm.maintenance_type}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, maintenance_type: e.target.value as MaintenanceType })}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  required
                >
                  {MAINTENANCE_TYPES.map((type) => (
                    <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Scheduled Date</label>
                <input
                  type="date"
                  value={maintenanceForm.scheduled_date}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, scheduled_date: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Description</label>
                <textarea
                  value={maintenanceForm.description}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream resize-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={() => setShowMaintenanceForm(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduleMaintenanceMutation.isPending}
                  className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg font-medium flex items-center gap-2"
                >
                  {scheduleMaintenanceMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                  Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
