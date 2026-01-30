import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  searchPatrons,
  getPatron,
  getPatronCheckouts,
  getPatronHolds,
  updatePatron,
  togglePatronBlock,
  getPatronStatistics,
  Patron,
  PatronCheckout,
  Hold,
  PatronStatistics,
  AtRiskPatron,
} from "../services/api"
import {
  getPatronFineHistory,
  makePartialPayment,
  createPaymentPlan,
  getPaymentPlan,
  updatePaymentPlan,
  recordPaymentPlanPayment,
  getReceipt,
  getPatronFineAnalytics,
  Fine,
  PaymentHistory,
  PaymentPlan,
  FineHistoryResponse,
  FineAnalyticsResponse,
  ReceiptData,
  PaymentMethod,
  PaymentPlanFrequency,
  FineType,
} from "../services/staff-api"
import {
  getPatronNotes,
  createPatronNote,
  updatePatronNote,
  deletePatronNote,
  getPatronMessages,
  sendPatronMessage,
  getMessageTemplates,
  PatronNote,
  PatronMessage,
  MessageTemplate,
  NoteCategory,
  MessageType,
  MessageChannel,
  getNoteCategoryLabel,
  getNoteCategoryColor,
  getMessageTypeLabel,
  getMessageTypeColor,
  getMessageChannelLabel,
  getNoteCategories,
  getMessageChannels,
} from "../services/patron-communication-api"
import {
  listTags,
  createTag,
  updateTag,
  deleteTag,
  getPatronTags,
  assignTagToPatron,
  removeTagFromPatron,
  bulkAssignTag,
  listGroups,
  createGroup,
  updateGroup,
  deleteGroup,
  getGroupDetail,
  addGroupMember,
  removeGroupMember,
  getGroupStats,
  exportGroupMembers,
  sendGroupMessage,
  getTagColorClasses,
  TAG_COLORS,
  Tag,
  PatronTag,
  PatronGroup,
  GroupDetail,
  GroupStats,
} from "../services/patron-segmentation-api"
import {
  Search,
  User,
  Mail,
  Phone,
  CreditCard,
  MapPin,
  Calendar,
  Book,
  Clock,
  DollarSign,
  AlertTriangle,
  Ban,
  CheckCircle,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Save,
  XCircle,
  Filter,
  Users,
  BookOpen,
  Bookmark,
  TrendingUp,
  UserPlus,
  ChevronDown,
  ChevronUp,
  Activity,
  UserX,
  Receipt,
  Printer,
  Banknote,
  CalendarClock,
  PieChart,
  BarChart3,
  Bell,
  FileText,
  Wallet,
  History,
  MessageSquare,
  Send,
  Trash2,
  Plus,
  StickyNote,
  Eye,
} from "lucide-react"
import toast from "react-hot-toast"
import {
  checkPatronDeletionEligibility,
  initiatePatronDeletion,
  cancelPatronDeletion,
  StaffDeletionEligibility,
} from "../services/privacy-api"

type StatusFilter = "all" | "active" | "blocked"
type FinesSubTab = "unpaid" | "history" | "payments" | "plan" | "analytics"
type CommunicationSubTab = "notes" | "messages" | "compose"

interface PatronDetail extends Patron {
  checkouts?: PatronCheckout[]
  holds?: Hold[]
  fines?: Fine[]
  reading_history?: ReadingHistoryItem[]
}

interface ReadingHistoryItem {
  id: number
  item_id: number
  item_title: string
  item_author: string | null
  checked_out_at: string
  returned_at: string
}

export default function StaffPatronsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // Search state
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [isSearching, setIsSearching] = useState(false)

  // Patron list state
  const [patrons, setPatrons] = useState<Patron[]>([])
  const [totalPatrons, setTotalPatrons] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage] = useState(10)

  // Selected patron state
  const [selectedPatron, setSelectedPatron] = useState<PatronDetail | null>(null)
  const [isLoadingPatron, setIsLoadingPatron] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState<Partial<Patron>>({})
  const [isSaving, setIsSaving] = useState(false)
  const [isTogglingBlock, setIsTogglingBlock] = useState(false)

  // Detail tabs
  const [activeTab, setActiveTab] = useState<"profile" | "checkouts" | "holds" | "fines" | "history" | "communication">("profile")

  // Statistics dashboard state
  const [statistics, setStatistics] = useState<PatronStatistics | null>(null)
  const [isLoadingStats, setIsLoadingStats] = useState(false)
  const [isDashboardExpanded, setIsDashboardExpanded] = useState(true)
  const [activeAlertFilter, setActiveAlertFilter] = useState<"none" | "overdue" | "fines" | "inactive">("none")

  // Fines management state
  const [finesSubTab, setFinesSubTab] = useState<FinesSubTab>("unpaid")
  const [fineHistory, setFineHistory] = useState<FineHistoryResponse | null>(null)
  const [fineAnalytics, setFineAnalytics] = useState<FineAnalyticsResponse | null>(null)
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan | null>(null)
  const [isLoadingFines, setIsLoadingFines] = useState(false)
  const [selectedFineForPayment, setSelectedFineForPayment] = useState<Fine | null>(null)
  const [paymentAmount, setPaymentAmount] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash")
  const [paymentNotes, setPaymentNotes] = useState("")
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [lastReceipt, setLastReceipt] = useState<ReceiptData | null>(null)
  const [showReceiptModal, setShowReceiptModal] = useState(false)
  const [showPaymentPlanModal, setShowPaymentPlanModal] = useState(false)
  const [planAmount, setPlanAmount] = useState("")
  const [planInstallment, setPlanInstallment] = useState("")
  const [planFrequency, setPlanFrequency] = useState<PaymentPlanFrequency>("monthly")
  const [planReminders, setPlanReminders] = useState(true)
  const [planNotes, setPlanNotes] = useState("")
  const [isCreatingPlan, setIsCreatingPlan] = useState(false)
  const receiptRef = useRef<HTMLDivElement>(null)

  // Communication state
  const [communicationSubTab, setCommunicationSubTab] = useState<CommunicationSubTab>("notes")
  const [patronNotes, setPatronNotes] = useState<PatronNote[]>([])
  const [patronMessages, setPatronMessages] = useState<PatronMessage[]>([])
  const [messageTemplates, setMessageTemplates] = useState<MessageTemplate[]>([])
  const [isLoadingCommunication, setIsLoadingCommunication] = useState(false)
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const [isSavingNote, setIsSavingNote] = useState(false)
  // Note form state
  const [showNoteForm, setShowNoteForm] = useState(false)
  const [editingNote, setEditingNote] = useState<PatronNote | null>(null)
  const [noteContent, setNoteContent] = useState("")
  const [noteCategory, setNoteCategory] = useState<NoteCategory>("general")
  // Message form state
  const [selectedTemplate, setSelectedTemplate] = useState<MessageTemplate | null>(null)
  const [messageSubject, setMessageSubject] = useState("")
  const [messageBody, setMessageBody] = useState("")
  const [messageChannel, setMessageChannel] = useState<MessageChannel>("email")
  const [messageType, setMessageType] = useState<MessageType>("custom")
  // Message viewer state
  const [viewingMessage, setViewingMessage] = useState<PatronMessage | null>(null)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Load statistics
  useEffect(() => {
    if (token && isAuthenticated) {
      fetchStatistics()
    }
  }, [token, isAuthenticated])

  const fetchStatistics = useCallback(async () => {
    if (!token) return
    setIsLoadingStats(true)
    try {
      const stats = await getPatronStatistics(token)
      setStatistics(stats)
    } catch {
      // Silently fail - stats are not critical
    } finally {
      setIsLoadingStats(false)
    }
  }, [token])

  // Load initial patrons
  useEffect(() => {
    if (token && isAuthenticated) {
      fetchPatrons()
    }
  }, [token, isAuthenticated, currentPage, statusFilter])

  const fetchPatrons = useCallback(async () => {
    if (!token) return
    setIsSearching(true)
    try {
      const result = await searchPatrons(token, searchQuery, currentPage)
      let filteredPatrons = result.patrons
      if (statusFilter === "active") {
        filteredPatrons = filteredPatrons.filter((p) => p.is_active)
      } else if (statusFilter === "blocked") {
        filteredPatrons = filteredPatrons.filter((p) => !p.is_active)
      }
      setPatrons(filteredPatrons)
      setTotalPatrons(result.total)
    } catch {
      toast.error("Failed to load patrons")
    } finally {
      setIsSearching(false)
    }
  }, [token, searchQuery, currentPage, statusFilter])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setCurrentPage(1)
    fetchPatrons()
  }

  const selectPatron = async (patron: Patron) => {
    if (!token) return
    setIsLoadingPatron(true)
    setSelectedPatron(null)
    setActiveTab("profile")
    setIsEditing(false)

    try {
      const [patronData, checkouts, holds] = await Promise.all([
        getPatron(token, patron.id),
        getPatronCheckouts(token, patron.id),
        getPatronHolds(token, patron.id),
      ])

      setSelectedPatron({
        ...patronData,
        checkouts,
        holds,
        fines: [],
        reading_history: [],
      })
      setEditForm({
        first_name: patronData.first_name,
        last_name: patronData.last_name,
        phone: patronData.phone,
        address: patronData.address,
      })
    } catch {
      toast.error("Failed to load patron details")
    } finally {
      setIsLoadingPatron(false)
    }
  }

  const handleSaveProfile = async () => {
    if (!token || !selectedPatron) return
    setIsSaving(true)
    try {
      const updated = await updatePatron(token, selectedPatron.id, editForm)
      setSelectedPatron((prev) => (prev ? { ...prev, ...updated } : null))
      setIsEditing(false)
      toast.success("Profile updated")
      fetchPatrons()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update")
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleBlock = async () => {
    if (!token || !selectedPatron) return
    setIsTogglingBlock(true)
    try {
      const updated = await togglePatronBlock(token, selectedPatron.id, selectedPatron.is_active)
      setSelectedPatron((prev) => (prev ? { ...prev, is_active: updated.is_active } : null))
      toast.success(updated.is_active ? "Patron unblocked" : "Patron blocked")
      fetchPatrons()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed")
    } finally {
      setIsTogglingBlock(false)
    }
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

  const formatDateTime = (d: string) =>
    new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })

  const isOverdue = (d: string) => new Date(d) < new Date()

  const totalPages = Math.ceil(totalPatrons / perPage)

  // Load fines data when fines tab is selected
  const loadFinesData = useCallback(async () => {
    if (!token || !selectedPatron) return
    setIsLoadingFines(true)
    try {
      const [historyData, planData, analyticsData] = await Promise.all([
        getPatronFineHistory(token, selectedPatron.id),
        getPaymentPlan(token, selectedPatron.id),
        getPatronFineAnalytics(token, selectedPatron.id),
      ])
      setFineHistory(historyData)
      setPaymentPlan(planData)
      setFineAnalytics(analyticsData)
    } catch (err) {
      toast.error("Failed to load fines data")
    } finally {
      setIsLoadingFines(false)
    }
  }, [token, selectedPatron])

  // Load fines when tab changes to fines
  useEffect(() => {
    if (activeTab === "fines" && selectedPatron) {
      loadFinesData()
    }
  }, [activeTab, selectedPatron, loadFinesData])

  // Load communication data
  const loadCommunicationData = useCallback(async () => {
    if (!token || !selectedPatron) return
    setIsLoadingCommunication(true)
    try {
      const [notesData, messagesData, templatesData] = await Promise.all([
        getPatronNotes(token, selectedPatron.id),
        getPatronMessages(token, selectedPatron.id),
        getMessageTemplates(token),
      ])
      setPatronNotes(notesData.notes)
      setPatronMessages(messagesData.messages)
      setMessageTemplates(templatesData)
    } catch (err) {
      toast.error("Failed to load communication data")
    } finally {
      setIsLoadingCommunication(false)
    }
  }, [token, selectedPatron])

  // Load communication when tab changes to communication
  useEffect(() => {
    if (activeTab === "communication" && selectedPatron) {
      loadCommunicationData()
    }
  }, [activeTab, selectedPatron, loadCommunicationData])

  // Handle create/update note
  const handleSaveNote = async () => {
    if (!token || !selectedPatron || !noteContent.trim()) return
    setIsSavingNote(true)
    try {
      if (editingNote) {
        await updatePatronNote(token, selectedPatron.id, editingNote.id, {
          content: noteContent,
          category: noteCategory,
        })
        toast.success("Note updated")
      } else {
        await createPatronNote(token, selectedPatron.id, {
          content: noteContent,
          category: noteCategory,
        })
        toast.success("Note added")
      }
      setShowNoteForm(false)
      setEditingNote(null)
      setNoteContent("")
      setNoteCategory("general")
      loadCommunicationData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save note")
    } finally {
      setIsSavingNote(false)
    }
  }

  // Handle delete note
  const handleDeleteNote = async (noteId: number) => {
    if (!token || !selectedPatron) return
    if (!window.confirm("Are you sure you want to delete this note?")) return
    try {
      await deletePatronNote(token, selectedPatron.id, noteId)
      toast.success("Note deleted")
      loadCommunicationData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete note")
    }
  }

  // Handle edit note
  const handleEditNote = (note: PatronNote) => {
    setEditingNote(note)
    setNoteContent(note.content)
    setNoteCategory(note.category)
    setShowNoteForm(true)
  }

  // Handle template selection
  const handleTemplateSelect = (template: MessageTemplate | null) => {
    setSelectedTemplate(template)
    if (template) {
      setMessageSubject(template.subject)
      setMessageBody(template.body)
      setMessageType(template.id as MessageType)
    } else {
      setMessageSubject("")
      setMessageBody("")
      setMessageType("custom")
    }
  }

  // Handle send message
  const handleSendMessage = async () => {
    if (!token || !selectedPatron || !messageSubject.trim() || !messageBody.trim()) {
      toast.error("Please fill in subject and message body")
      return
    }
    setIsSendingMessage(true)
    try {
      await sendPatronMessage(token, selectedPatron.id, {
        message_type: messageType,
        channel: messageChannel,
        subject: messageSubject,
        body: messageBody,
      })
      toast.success(`Message sent via ${getMessageChannelLabel(messageChannel)}`)
      setMessageSubject("")
      setMessageBody("")
      setSelectedTemplate(null)
      setMessageType("custom")
      setCommunicationSubTab("messages")
      loadCommunicationData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send message")
    } finally {
      setIsSendingMessage(false)
    }
  }

  // Handle partial payment
  const handlePayment = async () => {
    if (!token || !selectedFineForPayment) return
    const amount = parseFloat(paymentAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid payment amount")
      return
    }
    if (amount > selectedFineForPayment.balance) {
      toast.error("Payment amount exceeds remaining balance")
      return
    }
    setIsProcessingPayment(true)
    try {
      const result = await makePartialPayment(token, selectedFineForPayment.id, {
        amount,
        payment_method: paymentMethod,
        notes: paymentNotes || undefined,
      })
      toast.success(`Payment of $${amount.toFixed(2)} processed successfully`)
      setSelectedFineForPayment(null)
      setPaymentAmount("")
      setPaymentNotes("")
      // Get receipt data
      const receiptData = await getReceipt(token, selectedFineForPayment.id, result.payment.id)
      setLastReceipt(receiptData)
      setShowReceiptModal(true)
      // Reload fines data
      loadFinesData()
      // Refresh patron data for updated balance
      if (selectedPatron) {
        const updatedPatron = await getPatron(token, selectedPatron.id)
        setSelectedPatron((prev) => prev ? { ...prev, ...updatedPatron } : null)
        fetchPatrons()
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment failed")
    } finally {
      setIsProcessingPayment(false)
    }
  }

  // Handle creating payment plan
  const handleCreatePaymentPlan = async () => {
    if (!token || !selectedPatron) return
    const totalAmt = parseFloat(planAmount)
    const installmentAmt = parseFloat(planInstallment)
    if (isNaN(totalAmt) || totalAmt <= 0) {
      toast.error("Please enter a valid total amount")
      return
    }
    if (isNaN(installmentAmt) || installmentAmt <= 0) {
      toast.error("Please enter a valid installment amount")
      return
    }
    if (installmentAmt > totalAmt) {
      toast.error("Installment amount cannot exceed total amount")
      return
    }
    setIsCreatingPlan(true)
    try {
      const plan = await createPaymentPlan(token, selectedPatron.id, {
        total_amount: totalAmt,
        installment_amount: installmentAmt,
        frequency: planFrequency,
        reminder_enabled: planReminders,
        notes: planNotes || undefined,
      })
      setPaymentPlan(plan)
      setShowPaymentPlanModal(false)
      setPlanAmount("")
      setPlanInstallment("")
      setPlanNotes("")
      toast.success("Payment plan created successfully")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create payment plan")
    } finally {
      setIsCreatingPlan(false)
    }
  }

  // Load patron deletion eligibility
  const loadDeletionEligibility = async () => {
    if (!selectedPatron) return
    setDeletionEligibilityLoading(true)
    try {
      const result = await checkPatronDeletionEligibility(selectedPatron.id)
      setDeletionEligibility(result)
    } catch (err) {
      toast.error("Failed to check deletion eligibility")
    } finally {
      setDeletionEligibilityLoading(false)
    }
  }

  // Handle initiating patron deletion
  const handleInitiateDeletion = async () => {
    if (!selectedPatron || !identityVerified) {
      toast.error("Please confirm identity verification")
      return
    }
    setIsInitiatingDeletion(true)
    try {
      const result = await initiatePatronDeletion(
        selectedPatron.id,
        identityVerified,
        deletionNotes || undefined
      )
      toast.success(result.message)
      setIdentityVerified(false)
      setDeletionNotes("")
      await loadDeletionEligibility()
    } catch (err: unknown) {
      const error = err as { message?: string }
      toast.error(error.message || "Failed to initiate deletion")
    } finally {
      setIsInitiatingDeletion(false)
    }
  }

  // Handle cancelling patron deletion
  const handleCancelPatronDeletion = async () => {
    if (!selectedPatron) return
    setIsCancellingDeletion(true)
    try {
      const result = await cancelPatronDeletion(selectedPatron.id)
      toast.success(result.message)
      await loadDeletionEligibility()
      // Refresh patron data
      selectPatron(selectedPatron)
    } catch (err: unknown) {
      const error = err as { message?: string }
      toast.error(error.message || "Failed to cancel deletion")
    } finally {
      setIsCancellingDeletion(false)
    }
  }

  // Load deletion eligibility when section is opened
  useEffect(() => {
    if (showDeletionSection && selectedPatron && !deletionEligibility) {
      loadDeletionEligibility()
    }
  }, [showDeletionSection, selectedPatron])

  // Reset deletion state when patron changes
  useEffect(() => {
    setShowDeletionSection(false)
    setDeletionEligibility(null)
    setIdentityVerified(false)
    setDeletionNotes("")
  }, [selectedPatron?.id])

  // Print receipt
  const handlePrintReceipt = () => {
    if (receiptRef.current) {
      const printContents = receiptRef.current.innerHTML
      const printWindow = window.open("", "_blank")
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Payment Receipt</title>
              <style>
                body { font-family: Arial, sans-serif; padding: 20px; max-width: 400px; margin: 0 auto; }
                h1 { font-size: 18px; text-align: center; }
                .divider { border-top: 1px dashed #ccc; margin: 12px 0; }
                .row { display: flex; justify-content: space-between; margin: 6px 0; }
                .label { color: #666; }
                .value { font-weight: bold; }
                .total { font-size: 18px; }
                .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
              </style>
            </head>
            <body>${printContents}</body>
          </html>
        `)
        printWindow.document.close()
        printWindow.print()
      }
    }
  }

  // Helper to get fine type display name
  const getFineTypeLabel = (type: FineType): string => {
    switch (type) {
      case "overdue": return "Overdue"
      case "lost_item": return "Lost Item"
      case "damaged_item": return "Damaged Item"
      case "other": return "Other"
      default: return type
    }
  }

  // Helper to get payment method display name
  const getPaymentMethodLabel = (method: PaymentMethod): string => {
    switch (method) {
      case "cash": return "Cash"
      case "card": return "Card"
      case "check": return "Check"
      case "online": return "Online"
      case "other": return "Other"
      default: return method
    }
  }

  // Get unpaid fines
  const unpaidFines = fineHistory?.fines.filter(f => f.status === "unpaid" || f.status === "partial") || []

  // Calculate breakdown by type for pie chart visualization
  const fineTypeBreakdown = fineAnalytics?.breakdown_by_type || []

  // Helper to get at-risk patrons based on active filter
  const getAtRiskPatronIds = (): number[] => {
    if (!statistics || activeAlertFilter === "none") return []
    switch (activeAlertFilter) {
      case "overdue":
        return statistics.patrons_with_many_overdue.map((p) => p.id)
      case "fines":
        return statistics.patrons_with_high_fines.map((p) => p.id)
      case "inactive":
        return statistics.inactive_patrons.map((p) => p.id)
      default:
        return []
    }
  }

  // Filter patrons by at-risk filter
  const filteredPatrons = activeAlertFilter !== "none"
    ? patrons.filter((p) => getAtRiskPatronIds().includes(p.id))
    : patrons

  // Handle clicking on an at-risk alert
  const handleAlertClick = (filterType: "overdue" | "fines" | "inactive") => {
    if (activeAlertFilter === filterType) {
      setActiveAlertFilter("none")
    } else {
      setActiveAlertFilter(filterType)
    }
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
        <StaffSidebar activeTab="patrons" />

        <section className="flex-1 min-w-0 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Patron Management
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Search and manage library patrons
              </p>
            </div>
          </div>

          {/* Statistics Dashboard */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
            {/* Dashboard Header */}
            <button
              onClick={() => setIsDashboardExpanded(!isDashboardExpanded)}
              className="w-full flex items-center justify-between p-4 hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                </div>
                <div className="text-left">
                  <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                    Patron Statistics Dashboard
                  </h2>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                    Overview of patron activity and at-risk alerts
                  </p>
                </div>
              </div>
              {isDashboardExpanded ? (
                <ChevronUp className="w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
              ) : (
                <ChevronDown className="w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
              )}
            </button>

            {isDashboardExpanded && (
              <div className="border-t border-lsc-border dark:border-earth-700">
                {isLoadingStats ? (
                  <div className="p-8 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                ) : statistics ? (
                  <div className="p-4 space-y-6">
                    {/* Stats Cards Row */}
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                      {/* Total Patrons */}
                      <div className="bg-gradient-to-br from-lsc-cream to-white dark:from-earth-700 dark:to-earth-800 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <Users className="w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
                          <span className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light">Total</span>
                        </div>
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {statistics.total_patrons.toLocaleString()}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          {/* Mini bar chart showing active vs blocked */}
                          <div className="flex-1 h-2 bg-lsc-border dark:bg-earth-600 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-green-500 dark:bg-green-400 rounded-full"
                              style={{
                                width: `${statistics.total_patrons > 0
                                  ? (statistics.active_patrons / statistics.total_patrons) * 100
                                  : 0}%`,
                              }}
                            />
                          </div>
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                            {statistics.active_patrons} active
                          </span>
                        </div>
                        {statistics.blocked_patrons > 0 && (
                          <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                            {statistics.blocked_patrons} blocked
                          </p>
                        )}
                      </div>

                      {/* New Patrons */}
                      <div className="bg-gradient-to-br from-green-50 to-white dark:from-green-900/20 dark:to-earth-800 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <UserPlus className="w-5 h-5 text-green-500 dark:text-green-400" />
                          <span className="text-xs font-medium text-green-600 dark:text-green-400">New</span>
                        </div>
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {statistics.new_this_week}
                        </p>
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                          This week
                        </p>
                        <div className="mt-2 flex items-center gap-1">
                          {/* Mini trend indicator */}
                          <div className="flex items-end gap-0.5 h-4">
                            {[0.4, 0.6, 0.3, 0.7, 0.5, 0.9, 1].map((h, i) => (
                              <div
                                key={i}
                                className="w-1 bg-green-400 dark:bg-green-500 rounded-t"
                                style={{ height: `${h * 100}%` }}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 ml-2">
                            {statistics.new_this_month} this month
                          </span>
                        </div>
                      </div>

                      {/* Outstanding Fines */}
                      <div className="bg-gradient-to-br from-amber-50 to-white dark:from-amber-900/20 dark:to-earth-800 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <DollarSign className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                          <span className="text-xs font-medium text-amber-600 dark:text-amber-400">Fines</span>
                        </div>
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                          ${Number(statistics.total_fines_outstanding).toFixed(2)}
                        </p>
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                          Outstanding balance
                        </p>
                        {/* Visual representation */}
                        <div className="mt-2 flex gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <div
                              key={i}
                              className={`h-1.5 flex-1 rounded ${
                                i < Math.min(5, Math.ceil(Number(statistics.total_fines_outstanding) / 50))
                                  ? "bg-amber-400 dark:bg-amber-500"
                                  : "bg-lsc-border dark:bg-earth-600"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Overdue Items */}
                      <div className="bg-gradient-to-br from-red-50 to-white dark:from-red-900/20 dark:to-earth-800 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400" />
                          <span className="text-xs font-medium text-red-600 dark:text-red-400">Overdue</span>
                        </div>
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {statistics.total_overdue_items}
                        </p>
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                          Items past due
                        </p>
                        {/* Progress ring indicator */}
                        <div className="mt-2 flex items-center gap-2">
                          <svg className="w-6 h-6" viewBox="0 0 24 24">
                            <circle
                              cx="12"
                              cy="12"
                              r="10"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              className="text-lsc-border dark:text-earth-600"
                            />
                            <circle
                              cx="12"
                              cy="12"
                              r="10"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeDasharray={`${Math.min(100, statistics.total_overdue_items * 2) * 0.628} 62.8`}
                              strokeLinecap="round"
                              className="text-red-500 dark:text-red-400"
                              transform="rotate(-90 12 12)"
                            />
                          </svg>
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                            Needs attention
                          </span>
                        </div>
                      </div>

                      {/* At-Risk Summary */}
                      <div className="bg-gradient-to-br from-purple-50 to-white dark:from-purple-900/20 dark:to-earth-800 rounded-xl p-4 col-span-2 md:col-span-1">
                        <div className="flex items-center justify-between mb-2">
                          <Activity className="w-5 h-5 text-purple-500 dark:text-purple-400" />
                          <span className="text-xs font-medium text-purple-600 dark:text-purple-400">At Risk</span>
                        </div>
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {statistics.at_risk_counts.patrons_with_many_overdue +
                            statistics.at_risk_counts.patrons_with_high_fines +
                            statistics.at_risk_counts.inactive_patrons}
                        </p>
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                          Patrons need attention
                        </p>
                        <div className="mt-2 flex items-center gap-2 flex-wrap">
                          <span className="text-xs px-1.5 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded">
                            {statistics.at_risk_counts.patrons_with_many_overdue} overdue
                          </span>
                          <span className="text-xs px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded">
                            {statistics.at_risk_counts.patrons_with_high_fines} fines
                          </span>
                          <span className="text-xs px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded">
                            {statistics.at_risk_counts.inactive_patrons} inactive
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* At-Risk Alerts Panel */}
                    {(statistics.at_risk_counts.patrons_with_many_overdue > 0 ||
                      statistics.at_risk_counts.patrons_with_high_fines > 0 ||
                      statistics.at_risk_counts.inactive_patrons > 0) && (
                      <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
                        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                          At-Risk Patron Alerts
                          {activeAlertFilter !== "none" && (
                            <button
                              onClick={() => setActiveAlertFilter("none")}
                              className="ml-2 text-xs px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 rounded hover:bg-lsc-border dark:hover:bg-earth-600"
                            >
                              Clear filter
                            </button>
                          )}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Patrons with Many Overdue Items */}
                          <button
                            onClick={() => handleAlertClick("overdue")}
                            className={`text-left p-4 rounded-xl border-2 transition-all ${
                              activeAlertFilter === "overdue"
                                ? "border-red-500 bg-red-50 dark:bg-red-900/20"
                                : "border-transparent bg-red-50/50 dark:bg-red-900/10 hover:border-red-300 dark:hover:border-red-700"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 text-red-500" />
                                <span className="font-medium text-red-700 dark:text-red-400">
                                  3+ Overdue Items
                                </span>
                              </div>
                              <span className="px-2 py-0.5 text-sm font-bold bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 rounded-full">
                                {statistics.at_risk_counts.patrons_with_many_overdue}
                              </span>
                            </div>
                            {statistics.patrons_with_many_overdue.length > 0 && (
                              <div className="space-y-1 mt-2">
                                {statistics.patrons_with_many_overdue.slice(0, 3).map((patron) => (
                                  <div key={patron.id} className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
                                    {patron.first_name} {patron.last_name} - {patron.overdue_count} items
                                  </div>
                                ))}
                                {statistics.patrons_with_many_overdue.length > 3 && (
                                  <div className="text-xs text-red-500 dark:text-red-400">
                                    +{statistics.patrons_with_many_overdue.length - 3} more
                                  </div>
                                )}
                              </div>
                            )}
                            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
                              Click to filter list
                            </p>
                          </button>

                          {/* Patrons with High Fines */}
                          <button
                            onClick={() => handleAlertClick("fines")}
                            className={`text-left p-4 rounded-xl border-2 transition-all ${
                              activeAlertFilter === "fines"
                                ? "border-amber-500 bg-amber-50 dark:bg-amber-900/20"
                                : "border-transparent bg-amber-50/50 dark:bg-amber-900/10 hover:border-amber-300 dark:hover:border-amber-700"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <DollarSign className="w-4 h-4 text-amber-500" />
                                <span className="font-medium text-amber-700 dark:text-amber-400">
                                  Fines Over $25
                                </span>
                              </div>
                              <span className="px-2 py-0.5 text-sm font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 rounded-full">
                                {statistics.at_risk_counts.patrons_with_high_fines}
                              </span>
                            </div>
                            {statistics.patrons_with_high_fines.length > 0 && (
                              <div className="space-y-1 mt-2">
                                {statistics.patrons_with_high_fines.slice(0, 3).map((patron) => (
                                  <div key={patron.id} className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
                                    {patron.first_name} {patron.last_name} - ${Number(patron.fines_balance).toFixed(2)}
                                  </div>
                                ))}
                                {statistics.patrons_with_high_fines.length > 3 && (
                                  <div className="text-xs text-amber-500 dark:text-amber-400">
                                    +{statistics.patrons_with_high_fines.length - 3} more
                                  </div>
                                )}
                              </div>
                            )}
                            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
                              Click to filter list
                            </p>
                          </button>

                          {/* Inactive Patrons */}
                          <button
                            onClick={() => handleAlertClick("inactive")}
                            className={`text-left p-4 rounded-xl border-2 transition-all ${
                              activeAlertFilter === "inactive"
                                ? "border-gray-500 bg-gray-50 dark:bg-gray-900/20"
                                : "border-transparent bg-gray-50/50 dark:bg-gray-900/10 hover:border-gray-300 dark:hover:border-gray-700"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <UserX className="w-4 h-4 text-gray-500" />
                                <span className="font-medium text-gray-700 dark:text-gray-400">
                                  Inactive 90+ Days
                                </span>
                              </div>
                              <span className="px-2 py-0.5 text-sm font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400 rounded-full">
                                {statistics.at_risk_counts.inactive_patrons}
                              </span>
                            </div>
                            {statistics.inactive_patrons.length > 0 && (
                              <div className="space-y-1 mt-2">
                                {statistics.inactive_patrons.slice(0, 3).map((patron) => (
                                  <div key={patron.id} className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
                                    {patron.first_name} {patron.last_name}
                                    {patron.last_activity_date && (
                                      <span className="ml-1 text-gray-400">
                                        - Last active {formatDate(patron.last_activity_date)}
                                      </span>
                                    )}
                                  </div>
                                ))}
                                {statistics.inactive_patrons.length > 3 && (
                                  <div className="text-xs text-gray-500 dark:text-gray-400">
                                    +{statistics.inactive_patrons.length - 3} more
                                  </div>
                                )}
                              </div>
                            )}
                            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
                              Click to filter list
                            </p>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-8 text-center text-lsc-dark/60 dark:text-lsc-cream/70">
                    Unable to load statistics
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Search and Filters */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, email, or library card number..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as StatusFilter)
                      setCurrentPage(1)
                    }}
                    className="pl-9 pr-8 py-2.5 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent appearance-none cursor-pointer"
                  >
                    <option value="all">All Patrons</option>
                    <option value="active">Active Only</option>
                    <option value="blocked">Blocked Only</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-6 py-2.5 bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white rounded-2xl font-medium flex items-center gap-2 transition-colors"
                >
                  {isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}
                  Search
                </button>
              </div>
            </form>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Patron List */}
            <div className="xl:col-span-1 space-y-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                      Patrons
                    </h2>
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {activeAlertFilter !== "none" ? (
                        <span className="flex items-center gap-1">
                          <span className={`w-2 h-2 rounded-full ${
                            activeAlertFilter === "overdue" ? "bg-red-500" :
                            activeAlertFilter === "fines" ? "bg-amber-500" : "bg-gray-500"
                          }`} />
                          {filteredPatrons.length} filtered
                        </span>
                      ) : (
                        <>{totalPatrons} total</>
                      )}
                    </span>
                  </div>
                </div>

                {isSearching && filteredPatrons.length === 0 ? (
                  <div className="p-8 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                ) : filteredPatrons.length === 0 ? (
                  <div className="p-8 text-center">
                    <Users aria-hidden="true" className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                      {activeAlertFilter !== "none" ? "No matching at-risk patrons in current view" : "No patrons found"}
                    </p>
                    {activeAlertFilter !== "none" && (
                      <button
                        onClick={() => setActiveAlertFilter("none")}
                        className="mt-2 text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline"
                      >
                        Clear filter
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {filteredPatrons.map((patron) => (
                      <button
                        key={patron.id}
                        onClick={() => selectPatron(patron)}
                        className={`w-full flex items-center gap-3 p-4 text-left transition-colors ${
                          selectedPatron?.id === patron.id
                            ? "bg-lsc-cream dark:bg-lsc-brown/30"
                            : "hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                            patron.is_active
                              ? "bg-lsc-cream dark:bg-lsc-brown/30"
                              : "bg-red-100 dark:bg-red-900/30"
                          }`}
                        >
                          <User
                            className={`w-5 h-5 ${
                              patron.is_active
                                ? "text-lsc-orange dark:text-lsc-orange-light"
                                : "text-red-600 dark:text-red-400"
                            }`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">
                              {patron.first_name} {patron.last_name}
                            </p>
                            {!patron.is_active && (
                              <Ban aria-hidden="true" className="w-4 h-4 text-red-500 dark:text-red-400 flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 truncate">
                            {patron.email}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="flex items-center gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                            <span className="flex items-center gap-1">
                              <BookOpen aria-hidden="true" className="w-3.5 h-3.5" />
                              {patron.current_checkouts || 0}
                            </span>
                            <span className="flex items-center gap-1">
                              <Bookmark aria-hidden="true" className="w-3.5 h-3.5" />
                              {patron.current_holds || 0}
                            </span>
                          </div>
                          {patron.fines_balance > 0 && (
                            <span className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light">
                              ${patron.fines_balance.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft aria-hidden="true" className="w-4 h-4" />
                      Prev
                    </button>
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                      <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Patron Detail Panel */}
            <div className="xl:col-span-2">
              {isLoadingPatron ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 shadow-sm flex items-center justify-center min-h-[400px]">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                </div>
              ) : selectedPatron ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                  {/* Patron Header */}
                  <div className="p-6 bg-gradient-to-r from-lsc-orange to-lsc-orange dark:from-earth-700 dark:to-earth-800">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-16 h-16 rounded-full flex items-center justify-center ${
                            selectedPatron.is_active
                              ? "bg-white/20"
                              : "bg-red-500/30"
                          }`}
                        >
                          <User aria-hidden="true" className="w-8 h-8 text-white" />
                        </div>
                        <div>
                          <h2 className="text-xl font-semibold text-white">
                            {selectedPatron.first_name} {selectedPatron.last_name}
                          </h2>
                          <div className="flex items-center gap-3 mt-1">
                            {selectedPatron.library_card && (
                              <span className="text-sm text-lsc-cream font-mono">
                                {selectedPatron.library_card}
                              </span>
                            )}
                            {!selectedPatron.is_active ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-red-500/30 text-white rounded">
                                <Ban aria-hidden="true" className="w-3 h-3" />
                                Blocked
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-lsc-cream0/30 text-white rounded">
                                <CheckCircle aria-hidden="true" className="w-3 h-3" />
                                Active
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedPatron(null)}
                        className="text-white/70 hover:text-white transition-colors"
                      >
                        <X aria-hidden="true" className="w-6 h-6" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-4 divide-x divide-lsc-border dark:divide-earth-700 border-b border-lsc-border dark:border-earth-700">
                    <div className="p-4 text-center">
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {selectedPatron.checkouts?.filter((c) => c.status === "active").length || 0}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Items Out</p>
                    </div>
                    <div className="p-4 text-center">
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {selectedPatron.holds?.length || 0}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Active Holds</p>
                    </div>
                    <div className="p-4 text-center">
                      <p
                        className={`text-2xl font-bold ${
                          selectedPatron.fines_balance > 0
                            ? "text-lsc-orange dark:text-lsc-orange-light"
                            : "text-lsc-dark dark:text-lsc-cream"
                        }`}
                      >
                        ${selectedPatron.fines_balance?.toFixed(2) || "0.00"}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Fines Balance</p>
                    </div>
                    <div className="p-4 text-center">
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {selectedPatron.total_checkouts || 0}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Total Checkouts</p>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex border-b border-lsc-border dark:border-earth-700 overflow-x-auto">
                    {(
                      [
                        { id: "profile", label: "Profile", icon: User },
                        { id: "checkouts", label: "Checkouts", icon: Book },
                        { id: "holds", label: "Holds", icon: Clock },
                        { id: "fines", label: "Fines", icon: DollarSign },
                        { id: "history", label: "History", icon: BookOpen },
                        { id: "communication", label: "Communication", icon: MessageSquare },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                          activeTab === tab.id
                            ? "text-lsc-orange dark:text-lsc-orange-light border-b-2 border-lsc-600 dark:border-lsc-400"
                            : "text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border"
                        }`}
                      >
                        <tab.icon className="w-4 h-4" />
                        <span className="hidden sm:inline">{tab.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Tab Content */}
                  <div className="p-6">
                    {activeTab === "profile" && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                            Profile Information
                          </h3>
                          {!isEditing ? (
                            <button
                              onClick={() => setIsEditing(true)}
                              className="flex items-center gap-2 px-3 py-1.5 text-sm text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-2xl transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                              Edit
                            </button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setIsEditing(false)}
                                className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/60 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl transition-colors"
                              >
                                <XCircle aria-hidden="true" className="w-4 h-4" />
                                Cancel
                              </button>
                              <button
                                onClick={handleSaveProfile}
                                disabled={isSaving}
                                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white rounded-2xl transition-colors"
                              >
                                {isSaving ? (
                                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                ) : (
                                  <Save aria-hidden="true" className="w-4 h-4" />
                                )}
                                Save
                              </button>
                            </div>
                          )}
                        </div>

                        {isEditing ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                                First Name
                              </label>
                              <input
                                type="text"
                                value={editForm.first_name || ""}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, first_name: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                                Last Name
                              </label>
                              <input
                                type="text"
                                value={editForm.last_name || ""}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, last_name: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                                Phone
                              </label>
                              <input
                                type="tel"
                                value={editForm.phone || ""}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, phone: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                                Address
                              </label>
                              <input
                                type="text"
                                value={editForm.address || ""}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, address: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                              <Mail aria-hidden="true" className="w-5 h-5" />
                              <span>{selectedPatron.email}</span>
                            </div>
                            {selectedPatron.phone && (
                              <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                                <Phone aria-hidden="true" className="w-5 h-5" />
                                <span>{selectedPatron.phone}</span>
                              </div>
                            )}
                            {selectedPatron.address && (
                              <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                                <MapPin aria-hidden="true" className="w-5 h-5" />
                                <span>{selectedPatron.address}</span>
                              </div>
                            )}
                            {selectedPatron.library_card && (
                              <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                                <CreditCard aria-hidden="true" className="w-5 h-5" />
                                <span className="font-mono">{selectedPatron.library_card}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                              <Calendar aria-hidden="true" className="w-5 h-5" />
                              <span>Member since {formatDate(selectedPatron.created_at)}</span>
                            </div>
                          </div>
                        )}

                        {/* Block/Unblock Toggle */}
                        <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
                          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                            Account Status
                          </h4>
                          <div className="flex items-center justify-between p-4 bg-lsc-cream dark:bg-lsc-brown/50 rounded-2xl">
                            <div>
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                {selectedPatron.is_active ? "Account is Active" : "Account is Blocked"}
                              </p>
                              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                {selectedPatron.is_active
                                  ? "Patron can check out items and place holds"
                                  : "Patron cannot check out items or place holds"}
                              </p>
                            </div>
                            <button
                              onClick={handleToggleBlock}
                              disabled={isTogglingBlock}
                              className={`px-4 py-2 rounded-2xl font-medium flex items-center gap-2 transition-colors ${
                                selectedPatron.is_active
                                  ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50"
                                  : "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-border dark:hover:bg-lsc-brown/50"
                              }`}
                            >
                              {isTogglingBlock ? (
                                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              ) : selectedPatron.is_active ? (
                                <>
                                  <Ban aria-hidden="true" className="w-4 h-4" />
                                  Block Patron
                                </>
                              ) : (
                                <>
                                  <CheckCircle aria-hidden="true" className="w-4 h-4" />
                                  Unblock Patron
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Delete Account Section */}
                        <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
                          <div className="flex items-center gap-2 mb-3">
                            <ShieldAlert className="w-5 h-5 text-red-600" />
                            <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
                              Delete Patron Account
                            </h4>
                          </div>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                            Permanently delete this patron's account and associated data. This action is irreversible.
                          </p>

                          {!showDeletionSection ? (
                            <button
                              onClick={() => setShowDeletionSection(true)}
                              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              Initiate Account Deletion
                            </button>
                          ) : (
                            <div className="p-4 bg-red-50 dark:bg-red-900/10 border-2 border-red-200 dark:border-red-900 rounded-2xl space-y-4">
                              {deletionEligibilityLoading ? (
                                <div className="flex justify-center py-8">
                                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-red-600" />
                                </div>
                              ) : deletionEligibility?.has_pending_deletion ? (
                                // Pending deletion status
                                <div className="space-y-4">
                                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
                                    <div className="flex items-start gap-3">
                                      <Clock className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
                                      <div>
                                        <p className="font-medium text-amber-800 dark:text-amber-200">
                                          Deletion Scheduled
                                        </p>
                                        <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                                          This account is scheduled for deletion on{" "}
                                          <strong>{formatDate(deletionEligibility.deletion_scheduled_for!)}</strong>.
                                        </p>
                                      </div>
                                    </div>
                                  </div>

                                  {deletionEligibility.can_cancel_deletion && (
                                    <div className="flex gap-3">
                                      <button
                                        onClick={handleCancelPatronDeletion}
                                        disabled={isCancellingDeletion}
                                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-2xl hover:bg-green-700 transition-colors disabled:opacity-50"
                                      >
                                        {isCancellingDeletion ? (
                                          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                        ) : (
                                          <CheckCircle className="w-4 h-4" />
                                        )}
                                        Cancel Deletion Request
                                      </button>
                                      <button
                                        onClick={() => setShowDeletionSection(false)}
                                        className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                                      >
                                        Close
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ) : !deletionEligibility?.eligible ? (
                                // Show blockers
                                <div className="space-y-4">
                                  <div className="p-4 bg-white dark:bg-earth-800 border border-red-200 dark:border-red-800 rounded-xl">
                                    <div className="flex items-start gap-3">
                                      <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                                      <div>
                                        <p className="font-medium text-red-800 dark:text-red-200">
                                          Cannot Delete Account
                                        </p>
                                        <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                                          The following must be resolved before deletion:
                                        </p>
                                        <ul className="mt-2 space-y-1 text-sm text-red-700 dark:text-red-300">
                                          {deletionEligibility?.blockers.map((blocker, i) => (
                                            <li key={i} className="flex items-center gap-2">
                                              <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                                              {blocker.description}
                                              {blocker.count && ` (${blocker.count})`}
                                              {blocker.total_amount && ` ($${blocker.total_amount.toFixed(2)})`}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => setShowDeletionSection(false)}
                                    className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                                  >
                                    Close
                                  </button>
                                </div>
                              ) : (
                                // Show deletion form
                                <div className="space-y-4">
                                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
                                    <div className="flex items-start gap-3">
                                      <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
                                      <div>
                                        <p className="font-medium text-amber-800 dark:text-amber-200">
                                          Important: This action has consequences
                                        </p>
                                        <ul className="mt-2 text-sm text-amber-700 dark:text-amber-300 space-y-1">
                                          <li>- Account will be scheduled for deletion in 30 days</li>
                                          <li>- All personal data, favorites, and reading lists will be deleted</li>
                                          <li>- Checkout history will be anonymized (kept for library statistics)</li>
                                          <li>- Patron cannot re-register with this email for 90 days</li>
                                        </ul>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-3">
                                    <label className="flex items-start space-x-3 cursor-pointer p-3 bg-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
                                      <input
                                        type="checkbox"
                                        checked={identityVerified}
                                        onChange={(e) => setIdentityVerified(e.target.checked)}
                                        className="w-5 h-5 mt-0.5 text-red-600 border-gray-300 rounded focus:ring-red-500"
                                      />
                                      <div>
                                        <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                          I have verified this patron's identity
                                        </div>
                                        <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                          Required for in-person deletion requests (e.g., checked ID, verified account details)
                                        </div>
                                      </div>
                                    </label>

                                    <div>
                                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                                        Notes (optional)
                                      </label>
                                      <textarea
                                        value={deletionNotes}
                                        onChange={(e) => setDeletionNotes(e.target.value)}
                                        placeholder="Reason for deletion request, method of identity verification, etc."
                                        rows={2}
                                        className="w-full px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex gap-3">
                                    <button
                                      onClick={handleInitiateDeletion}
                                      disabled={isInitiatingDeletion || !identityVerified}
                                      className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50"
                                    >
                                      {isInitiatingDeletion ? (
                                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                      ) : (
                                        <Trash2 className="w-4 h-4" />
                                      )}
                                      Schedule Account Deletion
                                    </button>
                                    <button
                                      onClick={() => {
                                        setShowDeletionSection(false)
                                        setIdentityVerified(false)
                                        setDeletionNotes("")
                                      }}
                                      className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {activeTab === "checkouts" && (
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                          Current Checkouts ({selectedPatron.checkouts?.filter((c) => c.status === "active").length || 0})
                        </h3>
                        {!selectedPatron.checkouts || selectedPatron.checkouts.filter((c) => c.status === "active").length === 0 ? (
                          <div className="text-center py-8">
                            <Book aria-hidden="true" className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
                            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No items checked out</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {selectedPatron.checkouts
                              .filter((c) => c.status === "active")
                              .map((checkout) => (
                                <div
                                  key={checkout.id}
                                  className={`flex items-start gap-3 p-4 rounded-2xl ${
                                    isOverdue(checkout.due_date)
                                      ? "bg-lsc-cream dark:bg-lsc-dark/20"
                                      : "bg-lsc-cream dark:bg-lsc-brown/50"
                                  }`}
                                >
                                  <Book
                                    className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                                      isOverdue(checkout.due_date)
                                        ? "text-lsc-orange"
                                        : "text-lsc-dark/70 dark:text-lsc-cream/70"
                                    }`}
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                      {checkout.item_title || "Unknown Item"}
                                    </p>
                                    {checkout.item_author && (
                                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                        by {checkout.item_author}
                                      </p>
                                    )}
                                    <div className="flex items-center gap-2 mt-2">
                                      {isOverdue(checkout.due_date) ? (
                                        <span className="flex items-center gap-1 text-xs font-medium text-lsc-orange dark:text-lsc-orange-light">
                                          <AlertTriangle aria-hidden="true" className="w-3 h-3" />
                                          Overdue - was due {formatDate(checkout.due_date)}
                                        </span>
                                      ) : (
                                        <span className="flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                          <Calendar aria-hidden="true" className="w-3 h-3" />
                                          Due {formatDate(checkout.due_date)}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === "holds" && (
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                          Active Holds ({selectedPatron.holds?.length || 0})
                        </h3>
                        {!selectedPatron.holds || selectedPatron.holds.length === 0 ? (
                          <div className="text-center py-8">
                            <Clock aria-hidden="true" className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
                            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No active holds</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {selectedPatron.holds.map((hold) => (
                              <div
                                key={hold.id}
                                className={`flex items-start gap-3 p-4 rounded-2xl ${
                                  hold.status === "ready"
                                    ? "bg-lsc-cream dark:bg-lsc-brown/20"
                                    : "bg-lsc-cream dark:bg-lsc-brown/50"
                                }`}
                              >
                                <Clock
                                  className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                                    hold.status === "ready"
                                      ? "text-lsc-orange dark:text-lsc-orange-light"
                                      : "text-lsc-dark/70 dark:text-lsc-cream/70"
                                  }`}
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                    {hold.item_title || "Unknown Item"}
                                  </p>
                                  {hold.item_author && (
                                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                      by {hold.item_author}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-3 mt-2">
                                    <span
                                      className={`text-xs font-medium px-2 py-0.5 rounded ${
                                        hold.status === "ready"
                                          ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light"
                                          : hold.status === "pending"
                                          ? "bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light"
                                          : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"
                                      }`}
                                    >
                                      {hold.status === "ready"
                                        ? "Ready for Pickup"
                                        : hold.status === "pending"
                                        ? `Position ${hold.position} in queue`
                                        : hold.status}
                                    </span>
                                    {hold.expires_at && (
                                      <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                        Expires {formatDate(hold.expires_at)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === "fines" && (
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                            Fines & Fees
                          </h3>
                          <div className="text-right">
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Balance</p>
                            <p
                              className={`text-xl font-bold ${
                                selectedPatron.fines_balance > 0
                                  ? "text-lsc-orange dark:text-lsc-orange-light"
                                  : "text-lsc-orange dark:text-lsc-orange-light"
                              }`}
                            >
                              ${selectedPatron.fines_balance?.toFixed(2) || "0.00"}
                            </p>
                          </div>
                        </div>
                        {selectedPatron.fines_balance === 0 ? (
                          <div className="text-center py-8">
                            <DollarSign aria-hidden="true" className="w-12 h-12 text-lsc-dark/50 dark:text-lsc-orange-light mx-auto mb-3" />
                            <p className="text-lsc-orange dark:text-lsc-orange-light">No outstanding fines</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="p-4 bg-lsc-cream dark:bg-lsc-dark/20 rounded-2xl">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                    Outstanding Balance
                                  </p>
                                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                    Overdue fines
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-lsc-orange dark:text-lsc-orange-light">
                                    ${selectedPatron.fines_balance?.toFixed(2)}
                                  </span>
                                  <button className="px-3 py-1.5 text-sm bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl transition-colors">
                                    Pay
                                  </button>
                                  <button className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-700 text-lsc-dark/60 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl transition-colors">
                                    Waive
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === "history" && (
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                          Reading History
                        </h3>
                        <div className="text-center py-8">
                          <BookOpen aria-hidden="true" className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
                          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                            Reading history not available
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                            Privacy settings may limit history visibility
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 shadow-sm flex flex-col items-center justify-center min-h-[400px]">
                  <Users aria-hidden="true" className="w-16 h-16 text-lsc-border dark:text-lsc-cream/70 mb-4" />
                  <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Select a Patron
                  </h3>
                  <p className="text-lsc-dark/60 dark:text-lsc-cream/80 text-center max-w-sm">
                    Search for a patron and click on their name to view their profile, checkouts, holds, and fines.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
