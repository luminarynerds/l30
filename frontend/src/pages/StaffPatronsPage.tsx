import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { useVirtualizer } from '@tanstack/react-virtual'
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import { PrintableBarcode } from "../components/print"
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
} from "../services/api"
import {
  BulkOperationsPanel,
  useBulkSelection,
  type BulkAction,
  type BulkOperationResult,
} from "../components/staff"
import {
  getPatronFineHistory,
  makePartialPayment,
  createPaymentPlan,
  getPaymentPlan,
  getReceipt,
  getPatronFineAnalytics,
  Fine,
  PaymentPlan,
  FineHistoryResponse,
  FineAnalyticsResponse,
  ReceiptData,
  PaymentMethod,
  PaymentPlanFrequency,
  FineType,
  // Patron merge functions
  findDuplicatePatrons,
  previewPatronMerge,
  mergePatronRecords,
  getPatronMergeHistory,
  getMergeAuditDetails,
  DuplicatePatron,
  MergePreview,
  MergeHistoryResponse,
  MergeAuditDetails,
  // Library card functions
  getLibraryCardData,
  logCardPrinted,
  LibraryCardData,
  // Account settings functions
  getPatronAccountSettings,
  updatePatronAccountSettings,
  AccountSettings,
  AccountSettingsUpdate,
  // Estate/Deceased management functions
  markPatronDeceased,
  getEstateOutstanding,
  updateEstateContact,
  markEstateResolved,
  MarkDeceasedRequest,
  EstateOutstandingResponse,
  // Bulk operations
  bulkBlockPatrons,
  bulkWaiveFines,
  exportPatrons,
  // Patron activity timeline
  getPatronActivity,
  PatronActivity,
  PatronActivityType,
  PatronActivityListResponse,
  // Patron photo functions
  uploadPatronPhoto,
  deletePatronPhoto,
  // Family / Linked accounts
  getPatronFamily,
  LinkedAccountInfo,
  PatronFamilyResponse,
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
  GitMerge,
  Copy,
  UserMinus,
  Heart,
  Settings,
  Shield,
  AlertOctagon,
  Archive,
  ArrowRight,
  Check,
  Link,
  Unlink,
  CheckSquare,
  Square,
  Download,
  Camera,
  RefreshCcw,
  Undo2,
  PauseCircle,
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

// ==================== Patron Status Helpers ====================

/**
 * Get the effective patron status. Falls back to deriving from is_active if patron_status is not set.
 */
function getEffectivePatronStatus(patron: Patron): PatronStatus {
  if (patron.patron_status) {
    return patron.patron_status
  }
  // Fallback: derive from is_active for backwards compatibility
  return patron.is_active ? 'active' : 'blocked'
}

/**
 * Get status badge styling classes
 */
function getStatusBadgeClasses(status: PatronStatus): string {
  switch (status) {
    case 'active':
      return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
    case 'suspended':
      return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
    case 'blocked':
      return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
    case 'deceased':
      return 'bg-gray-100 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400'
    default:
      return 'bg-gray-100 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400'
  }
}

/**
 * Get status display label
 */
function getStatusLabel(status: PatronStatus): string {
  switch (status) {
    case 'active':
      return 'Active'
    case 'suspended':
      return 'Suspended'
    case 'blocked':
      return 'Blocked'
    case 'deceased':
      return 'Deceased'
    default:
      return 'Unknown'
  }
}

/**
 * Get status description for the detail view
 */
function getStatusDescription(status: PatronStatus): string {
  switch (status) {
    case 'active':
      return 'Patron can check out items and place holds'
    case 'suspended':
      return 'Temporarily restricted - may auto-lift when conditions are met'
    case 'blocked':
      return 'Administratively blocked - requires staff action to unblock'
    case 'deceased':
      return 'Account restricted - estate follow-up may be required'
    default:
      return 'Status unknown'
  }
}

/**
 * Get the icon background color for the patron avatar based on status
 */
function getStatusAvatarClasses(status: PatronStatus): { bg: string; icon: string } {
  switch (status) {
    case 'active':
      return {
        bg: 'bg-lsc-cream dark:bg-lsc-brown/30',
        icon: 'text-lsc-orange dark:text-lsc-orange-light'
      }
    case 'suspended':
      return {
        bg: 'bg-amber-100 dark:bg-amber-900/30',
        icon: 'text-amber-600 dark:text-amber-400'
      }
    case 'blocked':
      return {
        bg: 'bg-red-100 dark:bg-red-900/30',
        icon: 'text-red-600 dark:text-red-400'
      }
    case 'deceased':
      return {
        bg: 'bg-gray-100 dark:bg-gray-700/50',
        icon: 'text-gray-500 dark:text-gray-400'
      }
    default:
      return {
        bg: 'bg-lsc-cream dark:bg-lsc-brown/30',
        icon: 'text-lsc-orange dark:text-lsc-orange-light'
      }
  }
}

export default function StaffPatronsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // Search state
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [isSearching, setIsSearching] = useState(false)

  // Bulk operations state
  const [isBulkMode, setIsBulkMode] = useState(false)
  const {
    selectedIds: bulkSelectedIds,
    setSelectedIds: setBulkSelectedIds,
    toggleSelection: toggleBulkSelection,
    toggleSelectionWithRange: toggleBulkSelectionWithRange,
    isSelected: isBulkSelected,
    clearSelection: clearBulkSelection,
  } = useBulkSelection()
  const [bulkOperationResult, setBulkOperationResult] = useState<BulkOperationResult | null>(null)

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
  const patronListRef = useRef<HTMLDivElement>(null)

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

  // Patron Merging state
  const [showDuplicatesModal, setShowDuplicatesModal] = useState(false)
  const [duplicates, setDuplicates] = useState<DuplicatePatron[]>([])
  const [isLoadingDuplicates, setIsLoadingDuplicates] = useState(false)
  const [selectedDuplicate, setSelectedDuplicate] = useState<DuplicatePatron | null>(null)
  const [showMergePreviewModal, setShowMergePreviewModal] = useState(false)
  const [mergePreview, setMergePreview] = useState<MergePreview | null>(null)
  const [isLoadingMergePreview, setIsLoadingMergePreview] = useState(false)
  const [isMerging, setIsMerging] = useState(false)
  const [mergeOptions, setMergeOptions] = useState({
    merge_checkouts: true,
    merge_holds: true,
    merge_fines: true,
    merge_history: true,
  })
  const [showMergeHistoryModal, setShowMergeHistoryModal] = useState(false)
  const [mergeHistory, setMergeHistory] = useState<MergeHistoryResponse | null>(null)
  const [isLoadingMergeHistory, setIsLoadingMergeHistory] = useState(false)
  const [selectedMergeAudit, setSelectedMergeAudit] = useState<MergeAuditDetails | null>(null)
  const [isLoadingAuditDetails, setIsLoadingAuditDetails] = useState(false)

  // Library Card Printing state
  const [showCardPreviewModal, setShowCardPreviewModal] = useState(false)
  const [libraryCardData, setLibraryCardData] = useState<LibraryCardData | null>(null)
  const [isLoadingCardData, setIsLoadingCardData] = useState(false)
  const [selectedCardType, setSelectedCardType] = useState<"standard" | "youth" | "senior">("standard")
  const [isPrintingCard, setIsPrintingCard] = useState(false)
  const [cardPrintReason, setCardPrintReason] = useState("")
  const [isReplacementCard, setIsReplacementCard] = useState(false)
  const cardPreviewRef = useRef<HTMLDivElement>(null)

  // Estate/Deceased Management state
  const [showDeceasedModal, setShowDeceasedModal] = useState(false)
  const [isMarkingDeceased, setIsMarkingDeceased] = useState(false)
  const [deceasedForm, setDeceasedForm] = useState<MarkDeceasedRequest>({})
  const [showEstatePanel, setShowEstatePanel] = useState(false)
  const [estateData, setEstateData] = useState<EstateOutstandingResponse | null>(null)
  const [isLoadingEstateData, setIsLoadingEstateData] = useState(false)
  const [estateContactForm, setEstateContactForm] = useState({
    estate_contact_name: "",
    estate_contact_email: "",
    estate_contact_phone: "",
    notes: "",
  })
  const [isUpdatingEstateContact, setIsUpdatingEstateContact] = useState(false)
  const [estateResolutionNotes, setEstateResolutionNotes] = useState("")
  const [isResolvingEstate, setIsResolvingEstate] = useState(false)

  // Account Settings state
  const [showSettingsPanel, setShowSettingsPanel] = useState(false)
  const [accountSettings, setAccountSettings] = useState<AccountSettings | null>(null)
  const [isLoadingSettings, setIsLoadingSettings] = useState(false)
  const [isSavingSettings, setIsSavingSettings] = useState(false)
  const [settingsForm, setSettingsForm] = useState<AccountSettingsUpdate>({})

  // Deletion management state
  const [showDeletionSection, setShowDeletionSection] = useState(false)
  const [deletionEligibility, setDeletionEligibility] = useState<StaffDeletionEligibility | null>(null)
  const [deletionEligibilityLoading, setDeletionEligibilityLoading] = useState(false)
  const [identityVerified, setIdentityVerified] = useState(false)
  const [deletionNotes, setDeletionNotes] = useState("")
  const [isInitiatingDeletion, setIsInitiatingDeletion] = useState(false)
  const [isCancellingDeletion, setIsCancellingDeletion] = useState(false)

  // Photo upload state
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)

  // Activity history state
  const [activityData, setActivityData] = useState<PatronActivityListResponse | null>(null)
  const [isLoadingActivity, setIsLoadingActivity] = useState(false)
  const [activityPage, setActivityPage] = useState(1)
  const [activityPerPage] = useState(15)
  const [activityTypeFilter, setActivityTypeFilter] = useState<PatronActivityType | "">("")

  // Family / Linked Accounts state
  const [familyData, setFamilyData] = useState<PatronFamilyResponse | null>(null)
  const [isLoadingFamily, setIsLoadingFamily] = useState(false)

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
    setFamilyData(null)

    try {
      const [patronData, checkouts, holds, family] = await Promise.all([
        getPatron(token, patron.id),
        getPatronCheckouts(token, patron.id),
        getPatronHolds(token, patron.id),
        getPatronFamily(token, patron.id),
      ])

      setSelectedPatron({
        ...patronData,
        checkouts,
        holds,
        fines: [],
        reading_history: [],
      })
      setFamilyData(family)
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
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to update")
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
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Action failed")
    } finally {
      setIsTogglingBlock(false)
    }
  }

  // Photo upload handler
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !token || !selectedPatron) return

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setPhotoUploadError("Please select an image file")
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setPhotoUploadError("Image must be less than 5MB")
      return
    }

    setIsUploadingPhoto(true)
    setPhotoUploadError(null)

    try {
      // Convert file to base64
      const reader = new FileReader()
      reader.onload = async () => {
        try {
          const base64Data = (reader.result as string).split(",")[1]
          const response = await uploadPatronPhoto(token, selectedPatron.id, base64Data, file.type)
          setSelectedPatron((prev) => prev ? { ...prev, photo_url: response.photo_url } : null)
          toast.success("Photo uploaded successfully")
        } catch (_err) {
          setPhotoUploadError(_err instanceof Error ? _err.message : "Failed to upload photo")
          toast.error("Failed to upload photo")
        } finally {
          setIsUploadingPhoto(false)
        }
      }
      reader.onerror = () => {
        setPhotoUploadError("Failed to read file")
        setIsUploadingPhoto(false)
      }
      reader.readAsDataURL(file)
    } catch {
      setPhotoUploadError("Failed to process image")
      setIsUploadingPhoto(false)
    }

    // Reset the input
    if (photoInputRef.current) {
      photoInputRef.current.value = ""
    }
  }

  // Photo delete handler
  const handlePhotoDelete = async () => {
    if (!token || !selectedPatron) return

    setIsUploadingPhoto(true)
    setPhotoUploadError(null)

    try {
      await deletePatronPhoto(token, selectedPatron.id)
      setSelectedPatron((prev) => prev ? { ...prev, photo_url: undefined } : null)
      toast.success("Photo deleted successfully")
    } catch (_err) {
      setPhotoUploadError(_err instanceof Error ? _err.message : "Failed to delete photo")
      toast.error("Failed to delete photo")
    } finally {
      setIsUploadingPhoto(false)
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
    } catch (_err) {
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
    } catch (_err) {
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

  // Load activity history data
  const loadActivityData = useCallback(async () => {
    if (!token || !selectedPatron) return
    setIsLoadingActivity(true)
    try {
      const options: {
        activityType?: PatronActivityType
        page?: number
        perPage?: number
      } = {
        page: activityPage,
        perPage: activityPerPage,
      }
      if (activityTypeFilter) {
        options.activityType = activityTypeFilter
      }
      const data = await getPatronActivity(token, selectedPatron.id, options)
      setActivityData(data)
    } catch (_err) {
      toast.error("Failed to load activity history")
    } finally {
      setIsLoadingActivity(false)
    }
  }, [token, selectedPatron, activityTypeFilter, activityPage, activityPerPage])

  // Load activity when tab changes to history
  useEffect(() => {
    if (activeTab === "history" && selectedPatron) {
      loadActivityData()
    }
  }, [activeTab, selectedPatron, loadActivityData])

  // Reset activity pagination when filter changes
  useEffect(() => {
    setActivityPage(1)
  }, [activityTypeFilter])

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
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to save note")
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
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to delete note")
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
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to send message")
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
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Payment failed")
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
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to create payment plan")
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
    } catch (_err) {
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

  // ==================== Patron Merging Handlers ====================

  const handleFindDuplicates = async () => {
    if (!token || !selectedPatron) return
    setIsLoadingDuplicates(true)
    setShowDuplicatesModal(true)
    try {
      const result = await findDuplicatePatrons(token, selectedPatron.id)
      setDuplicates(result.duplicates)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to find duplicates")
      setShowDuplicatesModal(false)
    } finally {
      setIsLoadingDuplicates(false)
    }
  }

  const handleSelectDuplicateForMerge = async (duplicate: DuplicatePatron) => {
    if (!token || !selectedPatron) return
    setSelectedDuplicate(duplicate)
    setIsLoadingMergePreview(true)
    setShowMergePreviewModal(true)
    try {
      const preview = await previewPatronMerge(token, {
        primary_patron_id: selectedPatron.id,
        secondary_patron_id: duplicate.id,
        ...mergeOptions,
      })
      setMergePreview(preview)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to preview merge")
      setShowMergePreviewModal(false)
    } finally {
      setIsLoadingMergePreview(false)
    }
  }

  const handleExecuteMerge = async () => {
    if (!token || !selectedPatron || !selectedDuplicate) return
    if (!window.confirm("Are you sure you want to merge these patron records? This action cannot be undone.")) return
    setIsMerging(true)
    try {
      const result = await mergePatronRecords(token, {
        primary_patron_id: selectedPatron.id,
        secondary_patron_id: selectedDuplicate.id,
        ...mergeOptions,
      })
      toast.success(result.message)
      setShowMergePreviewModal(false)
      setShowDuplicatesModal(false)
      setSelectedDuplicate(null)
      setMergePreview(null)
      // Refresh patron data
      await selectPatron(selectedPatron)
      fetchPatrons()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to merge patrons")
    } finally {
      setIsMerging(false)
    }
  }

  const handleLoadMergeHistory = async () => {
    if (!token || !selectedPatron) return
    setIsLoadingMergeHistory(true)
    setShowMergeHistoryModal(true)
    try {
      const history = await getPatronMergeHistory(token, selectedPatron.id)
      setMergeHistory(history)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load merge history")
      setShowMergeHistoryModal(false)
    } finally {
      setIsLoadingMergeHistory(false)
    }
  }

  const handleViewMergeAuditDetails = async (auditId: number) => {
    if (!token) return
    setIsLoadingAuditDetails(true)
    try {
      const details = await getMergeAuditDetails(token, auditId)
      setSelectedMergeAudit(details)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load audit details")
    } finally {
      setIsLoadingAuditDetails(false)
    }
  }

  // ==================== Library Card Printing Handlers ====================

  const handleShowCardPreview = async () => {
    if (!token || !selectedPatron) return
    setIsLoadingCardData(true)
    setShowCardPreviewModal(true)
    try {
      const cardData = await getLibraryCardData(token, selectedPatron.id, selectedCardType)
      setLibraryCardData(cardData)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load card data")
      setShowCardPreviewModal(false)
    } finally {
      setIsLoadingCardData(false)
    }
  }

  const handlePrintCard = async () => {
    if (!token || !selectedPatron || !libraryCardData) return
    setIsPrintingCard(true)
    try {
      // Log the card print
      await logCardPrinted(token, selectedPatron.id, {
        card_type: selectedCardType,
        is_replacement: isReplacementCard,
        reason: cardPrintReason || undefined,
      })

      // Print the card preview
      if (cardPreviewRef.current) {
        const printContents = cardPreviewRef.current.innerHTML
        const printWindow = window.open("", "_blank")
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>Library Card - ${libraryCardData.patron_name}</title>
                <link rel="preconnect" href="https://fonts.googleapis.com">
                <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
                <link href="https://fonts.googleapis.com/css2?family=Libre+Barcode+39&family=Libre+Barcode+39+Extended+Text&display=swap" rel="stylesheet">
                <style>
                  @page {
                    size: auto;
                    margin: 0.5in;
                  }
                  body {
                    font-family: Arial, sans-serif;
                    margin: 0;
                    padding: 20px;
                    background: white;
                    color: black;
                  }
                  /* Library card - standard credit card size */
                  .library-card {
                    width: 3.375in;
                    height: 2.125in;
                    border: 2px solid black;
                    border-radius: 8px;
                    padding: 12px;
                    box-sizing: border-box;
                    background: white;
                    color: black;
                    position: relative;
                    page-break-inside: avoid;
                  }
                  .card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    border-bottom: 1px solid #333;
                    padding-bottom: 6px;
                    margin-bottom: 8px;
                  }
                  .library-name {
                    font-size: 12pt;
                    font-weight: bold;
                  }
                  .card-type-badge {
                    font-size: 8pt;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                    padding: 2px 6px;
                    border: 1px solid black;
                    border-radius: 4px;
                  }
                  .patron-name {
                    font-size: 14pt;
                    font-weight: bold;
                    margin-bottom: 4px;
                  }
                  .card-number {
                    font-family: 'Courier New', monospace;
                    font-size: 11pt;
                    letter-spacing: 2px;
                    margin-bottom: 8px;
                  }
                  .barcode-container {
                    text-align: center;
                    background: white;
                    padding: 4px;
                    margin: 8px 0;
                  }
                  .barcode-svg {
                    max-width: 100%;
                    height: auto;
                  }
                  .card-footer {
                    display: flex;
                    justify-content: space-between;
                    font-size: 8pt;
                    color: #333;
                    margin-top: auto;
                    position: absolute;
                    bottom: 12px;
                    left: 12px;
                    right: 12px;
                  }
                  /* Override any colored backgrounds for print */
                  * {
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                  }
                  /* Hide screen-only elements */
                  .no-print { display: none !important; }
                </style>
              </head>
              <body>${printContents}</body>
            </html>
          `)
          printWindow.document.close()
          // Wait for fonts to load before printing
          setTimeout(() => {
            printWindow.print()
          }, 500)
        }
      }

      toast.success("Card printed successfully")
      setCardPrintReason("")
      setIsReplacementCard(false)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to print card")
    } finally {
      setIsPrintingCard(false)
    }
  }

  // ==================== Estate/Deceased Management Handlers ====================

  const handleMarkDeceased = async () => {
    if (!token || !selectedPatron) return
    setIsMarkingDeceased(true)
    try {
      const result = await markPatronDeceased(token, selectedPatron.id, deceasedForm)
      toast.success(result.message)
      setShowDeceasedModal(false)
      setDeceasedForm({})
      // Refresh patron data
      await selectPatron(selectedPatron)
      fetchPatrons()
      // Show estate panel if follow-up required
      if (result.estate_followup_required) {
        setShowEstatePanel(true)
        handleLoadEstateData()
      }
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to mark patron as deceased")
    } finally {
      setIsMarkingDeceased(false)
    }
  }

  const handleLoadEstateData = async () => {
    if (!token || !selectedPatron) return
    setIsLoadingEstateData(true)
    try {
      const data = await getEstateOutstanding(token, selectedPatron.id)
      setEstateData(data)
      setEstateContactForm({
        estate_contact_name: data.estate_contact_name || "",
        estate_contact_email: data.estate_contact_email || "",
        estate_contact_phone: data.estate_contact_phone || "",
        notes: data.notes || "",
      })
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load estate data")
    } finally {
      setIsLoadingEstateData(false)
    }
  }

  const handleUpdateEstateContact = async () => {
    if (!token || !selectedPatron) return
    setIsUpdatingEstateContact(true)
    try {
      await updateEstateContact(token, selectedPatron.id, estateContactForm)
      toast.success("Estate contact updated")
      await handleLoadEstateData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to update estate contact")
    } finally {
      setIsUpdatingEstateContact(false)
    }
  }

  const handleResolveEstate = async () => {
    if (!token || !selectedPatron) return
    if (!window.confirm("Are you sure you want to mark this estate as resolved? All outstanding items and fines must be cleared first.")) return
    setIsResolvingEstate(true)
    try {
      const result = await markEstateResolved(token, selectedPatron.id, estateResolutionNotes || undefined)
      toast.success(result.message)
      setEstateResolutionNotes("")
      await handleLoadEstateData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to resolve estate")
    } finally {
      setIsResolvingEstate(false)
    }
  }

  // ==================== Account Settings Handlers ====================

  const handleLoadAccountSettings = async () => {
    if (!token || !selectedPatron) return
    setIsLoadingSettings(true)
    setShowSettingsPanel(true)
    try {
      const settings = await getPatronAccountSettings(token, selectedPatron.id)
      setAccountSettings(settings)
      setSettingsForm({
        notification_email: settings.notification_email,
        notification_sms: settings.notification_sms,
        notification_hold_ready: settings.notification_hold_ready,
        notification_due_reminder: settings.notification_due_reminder,
        notification_overdue: settings.notification_overdue,
        checkout_limit: settings.checkout_limit,
        hold_limit: settings.hold_limit,
      })
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load account settings")
      setShowSettingsPanel(false)
    } finally {
      setIsLoadingSettings(false)
    }
  }

  const handleSaveAccountSettings = async () => {
    if (!token || !selectedPatron) return
    setIsSavingSettings(true)
    try {
      const updated = await updatePatronAccountSettings(token, selectedPatron.id, settingsForm)
      setAccountSettings(updated)
      toast.success("Account settings saved")
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to save account settings")
    } finally {
      setIsSavingSettings(false)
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

  // Virtualization for patron list when more than 20 items
  const PATRON_ROW_HEIGHT = 72 // Height of patron row in pixels
  const shouldVirtualizePatrons = filteredPatrons.length > 20

  const patronVirtualizer = useVirtualizer({
    count: filteredPatrons.length,
    getScrollElement: () => patronListRef.current,
    estimateSize: useCallback(() => PATRON_ROW_HEIGHT, []),
    overscan: 5,
  })

  // All patron IDs for bulk operations
  const allPatronIds = useMemo(() => filteredPatrons.map(p => p.id), [filteredPatrons])
  const pagePatronIds = useMemo(() => filteredPatrons.map(p => p.id), [filteredPatrons])

  // Bulk operation handlers
  const handleBulkBlock = useCallback(async (ids: number[]): Promise<BulkOperationResult> => {
    if (!token) throw new Error("Not authenticated")
    const result = await bulkBlockPatrons(token, {
      patron_ids: ids,
      blocked: true,
      reason: "Bulk operation by staff",
    })
    if (result.success) {
      toast.success(result.message)
      performSearch() // Refresh patron list
    }
    return {
      success: result.success,
      successCount: result.processed_count,
      failureCount: result.failed_ids.length,
      message: result.message,
      failedIds: result.failed_ids,
    }
  }, [token])

  const handleBulkUnblock = useCallback(async (ids: number[]): Promise<BulkOperationResult> => {
    if (!token) throw new Error("Not authenticated")
    const result = await bulkBlockPatrons(token, {
      patron_ids: ids,
      blocked: false,
    })
    if (result.success) {
      toast.success(result.message)
      performSearch()
    }
    return {
      success: result.success,
      successCount: result.processed_count,
      failureCount: result.failed_ids.length,
      message: result.message,
      failedIds: result.failed_ids,
    }
  }, [token])

  const handleBulkWaiveFines = useCallback(async (ids: number[]): Promise<BulkOperationResult> => {
    if (!token) throw new Error("Not authenticated")
    const result = await bulkWaiveFines(token, {
      patron_ids: ids,
      reason: "Bulk waiver by staff",
    })
    if (result.success) {
      toast.success(`Waived ${result.fines_waived} fines totaling $${result.total_amount_waived.toFixed(2)}`)
      performSearch()
    }
    return {
      success: result.success,
      successCount: result.patrons_processed,
      failureCount: result.failed_ids.length,
      message: result.message,
      failedIds: result.failed_ids,
    }
  }, [token])

  const handleBulkExport = useCallback(async (ids: number[]): Promise<BulkOperationResult> => {
    if (!token) throw new Error("Not authenticated")
    const blob = await exportPatrons(token, { patronIds: ids, format: "csv" })
    if (blob instanceof Blob) {
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `patrons-export-${new Date().toISOString().split("T")[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    }
    toast.success(`Exported ${ids.length} patrons`)
    return {
      success: true,
      successCount: ids.length,
      failureCount: 0,
      message: `Exported ${ids.length} patrons to CSV`,
    }
  }, [token])

  // Bulk actions for the panel
  const bulkActions: BulkAction[] = useMemo(() => {
    const activeCount = filteredPatrons.filter(p => bulkSelectedIds.includes(p.id) && p.is_active).length
    const blockedCount = filteredPatrons.filter(p => bulkSelectedIds.includes(p.id) && !p.is_active).length
    return [
      {
        id: "block",
        label: "Block Patrons",
        icon: <Ban className="w-4 h-4" />,
        description: "Block selected patron accounts",
        variant: "danger" as const,
        confirmMessage: (count: number) => `Are you sure you want to block ${count} patron accounts?`,
        onExecute: handleBulkBlock,
        disabled: activeCount === 0,
        disabledReason: "No active patrons selected",
      },
      {
        id: "unblock",
        label: "Unblock Patrons",
        icon: <CheckCircle className="w-4 h-4" />,
        description: "Unblock selected patron accounts",
        confirmMessage: (count: number) => `Unblock ${count} patron accounts?`,
        onExecute: handleBulkUnblock,
        disabled: blockedCount === 0,
        disabledReason: "No blocked patrons selected",
      },
      {
        id: "waive-fines",
        label: "Waive All Fines",
        icon: <DollarSign className="w-4 h-4" />,
        description: "Waive all outstanding fines",
        variant: "warning" as const,
        confirmMessage: (count: number) => `Waive all fines for ${count} patrons? This cannot be undone.`,
        onExecute: handleBulkWaiveFines,
      },
      {
        id: "export",
        label: "Export to CSV",
        icon: <Download className="w-4 h-4" />,
        description: "Export selected patron data",
        onExecute: handleBulkExport,
      },
    ]
  }, [filteredPatrons, bulkSelectedIds, handleBulkBlock, handleBulkUnblock, handleBulkWaiveFines, handleBulkExport])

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
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Overview of patron activity and at-risk alerts
                  </p>
                </div>
              </div>
              {isDashboardExpanded ? (
                <ChevronUp className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              ) : (
                <ChevronDown className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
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
                          <Users className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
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
                          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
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
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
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
                          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 ml-2">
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
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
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
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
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
                          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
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
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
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
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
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
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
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
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                              Click to filter list
                            </p>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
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
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setIsBulkMode(!isBulkMode)
                          if (isBulkMode) {
                            clearBulkSelection()
                            setBulkOperationResult(null)
                          }
                        }}
                        className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                          isBulkMode
                            ? "bg-lsc-orange text-white"
                            : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-brown/80"
                        }`}
                      >
                        {isBulkMode ? "Exit Bulk" : "Bulk Mode"}
                      </button>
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

                  {/* Bulk Operations Panel */}
                  {isBulkMode && (
                    <div className="mt-4">
                      <BulkOperationsPanel
                        selectedIds={bulkSelectedIds}
                        totalItems={filteredPatrons.length}
                        actions={bulkActions}
                        onSelectionChange={setBulkSelectedIds}
                        allItemIds={allPatronIds}
                        pageItemIds={pagePatronIds}
                        itemLabel="patrons"
                        lastResult={bulkOperationResult}
                        onResultDismiss={() => setBulkOperationResult(null)}
                        compact
                      />
                    </div>
                  )}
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
                ) : shouldVirtualizePatrons ? (
                  /* Virtualized patron list for large datasets */
                  <div
                    ref={patronListRef}
                    className="h-[400px] overflow-auto"
                    role="list"
                    aria-label="Patron list"
                  >
                    <div
                      style={{
                        height: `${patronVirtualizer.getTotalSize()}px`,
                        width: '100%',
                        position: 'relative',
                      }}
                    >
                      {patronVirtualizer.getVirtualItems().map((virtualRow) => {
                        const patron = filteredPatrons[virtualRow.index]
                        const index = virtualRow.index
                        return (
                          <div
                            key={patron.id}
                            role="listitem"
                            style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: `${virtualRow.size}px`,
                              transform: `translateY(${virtualRow.start}px)`,
                            }}
                            className={`w-full flex items-center gap-3 p-4 text-left transition-colors border-b border-lsc-border dark:border-earth-700 ${
                              selectedPatron?.id === patron.id
                                ? "bg-lsc-cream dark:bg-lsc-brown/30"
                                : isBulkSelected(patron.id)
                                ? "bg-lsc-orange/10 dark:bg-lsc-orange/20"
                                : "hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
                            }`}
                          >
                            {isBulkMode && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  const allIds = filteredPatrons.map(p => p.id)
                                  toggleBulkSelectionWithRange(patron.id, index, allIds, e.shiftKey)
                                }}
                                className="flex-shrink-0 p-1 rounded hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
                                aria-label={isBulkSelected(patron.id) ? "Deselect patron" : "Select patron. Hold Shift to select range"}
                              >
                                {isBulkSelected(patron.id) ? (
                                  <CheckSquare className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                                ) : (
                                  <Square className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" aria-hidden="true" />
                                )}
                              </button>
                            )}
                            <button
                              onClick={() => !isBulkMode && selectPatron(patron)}
                              className="flex-1 flex items-center gap-3 min-w-0"
                              disabled={isBulkMode}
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
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 truncate">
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
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  /* Standard patron list for small datasets */
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {filteredPatrons.map((patron, index) => (
                      <div
                        key={patron.id}
                        className={`w-full flex items-center gap-3 p-4 text-left transition-colors ${
                          selectedPatron?.id === patron.id
                            ? "bg-lsc-cream dark:bg-lsc-brown/30"
                            : isBulkSelected(patron.id)
                            ? "bg-lsc-orange/10 dark:bg-lsc-orange/20"
                            : "hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
                        }`}
                      >
                        {/* Bulk Selection Checkbox - supports shift-click for range selection */}
                        {isBulkMode && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              const allIds = filteredPatrons.map(p => p.id)
                              toggleBulkSelectionWithRange(patron.id, index, allIds, e.shiftKey)
                            }}
                            className="flex-shrink-0 p-1 rounded hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
                            aria-label={isBulkSelected(patron.id) ? "Deselect patron" : "Select patron. Hold Shift to select range"}
                          >
                            {isBulkSelected(patron.id) ? (
                              <CheckSquare className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                            ) : (
                              <Square className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" aria-hidden="true" />
                            )}
                          </button>
                        )}

                        <button
                          onClick={() => !isBulkMode && selectPatron(patron)}
                          className="flex-1 flex items-center gap-3 min-w-0"
                          disabled={isBulkMode}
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
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 truncate">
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
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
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
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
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
                  {/* Hidden file input for photo upload */}
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    aria-label="Upload patron photo"
                  />

                  {/* Patron Header */}
                  <div className="p-6 bg-gradient-to-r from-lsc-orange to-lsc-orange dark:from-earth-700 dark:to-earth-800">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        {/* Patron Photo Avatar */}
                        <div className="relative group">
                          <div
                            className={`w-16 h-16 rounded-full flex items-center justify-center overflow-hidden ${
                              selectedPatron.is_active
                                ? "bg-white/20"
                                : "bg-red-500/30"
                            }`}
                          >
                            {isUploadingPhoto ? (
                              <Loader2 className="w-8 h-8 text-white motion-safe:animate-spin" />
                            ) : selectedPatron.photo_url ? (
                              <img
                                src={selectedPatron.photo_url}
                                alt={`${selectedPatron.first_name} ${selectedPatron.last_name}`}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User aria-hidden="true" className="w-8 h-8 text-white" />
                            )}
                          </div>
                          {/* Camera button overlay */}
                          <button
                            onClick={() => photoInputRef.current?.click()}
                            disabled={isUploadingPhoto}
                            className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-white dark:bg-earth-600 shadow-md flex items-center justify-center hover:bg-lsc-cream dark:hover:bg-earth-500 transition-colors disabled:opacity-50"
                            aria-label="Upload photo"
                            title="Upload photo"
                          >
                            <Camera className="w-3.5 h-3.5 text-lsc-dark dark:text-lsc-cream" />
                          </button>
                          {/* Delete button (visible on hover when photo exists) */}
                          {selectedPatron.photo_url && !isUploadingPhoto && (
                            <button
                              onClick={handlePhotoDelete}
                              className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-all"
                              aria-label="Delete photo"
                              title="Delete photo"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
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
                            : "text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border"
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
                                className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl transition-colors"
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

                        {/* Account Status */}
                        <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
                          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                            Account Status
                          </h4>
                          {(() => {
                            const effectiveStatus = getEffectivePatronStatus(selectedPatron)
                            return (
                              <div className="space-y-4">
                                {/* Status Badge and Description */}
                                <div className="flex items-start justify-between p-4 bg-lsc-cream dark:bg-lsc-brown/50 rounded-2xl">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                      {/* Status Icon */}
                                      {effectiveStatus === 'active' && (
                                        <CheckCircle aria-hidden="true" className="w-5 h-5 text-green-600 dark:text-green-400" />
                                      )}
                                      {effectiveStatus === 'suspended' && (
                                        <PauseCircle aria-hidden="true" className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                                      )}
                                      {effectiveStatus === 'blocked' && (
                                        <Ban aria-hidden="true" className="w-5 h-5 text-red-600 dark:text-red-400" />
                                      )}
                                      {effectiveStatus === 'deceased' && (
                                        <UserX aria-hidden="true" className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                      )}
                                      {/* Status Badge */}
                                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeClasses(effectiveStatus)}`}>
                                        {getStatusLabel(effectiveStatus)}
                                      </span>
                                    </div>
                                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                      {getStatusDescription(effectiveStatus)}
                                    </p>

                                    {/* Status-specific details */}
                                    {effectiveStatus === 'suspended' && (
                                      <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl space-y-2">
                                        {selectedPatron.suspension_reason && (
                                          <div className="flex items-start gap-2 text-sm">
                                            <AlertTriangle aria-hidden="true" className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                                            <div>
                                              <span className="font-medium text-amber-800 dark:text-amber-300">Reason: </span>
                                              <span className="text-amber-700 dark:text-amber-400">{selectedPatron.suspension_reason}</span>
                                            </div>
                                          </div>
                                        )}
                                        {selectedPatron.suspended_until && (
                                          <div className="flex items-center gap-2 text-sm">
                                            <Calendar aria-hidden="true" className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                                            <span className="text-amber-700 dark:text-amber-400">
                                              <span className="font-medium text-amber-800 dark:text-amber-300">Until: </span>
                                              {formatDate(selectedPatron.suspended_until)}
                                            </span>
                                          </div>
                                        )}
                                        {selectedPatron.suspended_at && (
                                          <div className="flex items-center gap-2 text-sm">
                                            <Clock aria-hidden="true" className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                                            <span className="text-amber-700 dark:text-amber-400">
                                              <span className="font-medium text-amber-800 dark:text-amber-300">Suspended: </span>
                                              {formatDate(selectedPatron.suspended_at)}
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {effectiveStatus === 'blocked' && (
                                      <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-xl space-y-2">
                                        {selectedPatron.block_reason && (
                                          <div className="flex items-start gap-2 text-sm">
                                            <AlertTriangle aria-hidden="true" className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                                            <div>
                                              <span className="font-medium text-red-800 dark:text-red-300">Reason: </span>
                                              <span className="text-red-700 dark:text-red-400">{selectedPatron.block_reason}</span>
                                            </div>
                                          </div>
                                        )}
                                        {selectedPatron.blocked_at && (
                                          <div className="flex items-center gap-2 text-sm">
                                            <Clock aria-hidden="true" className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />
                                            <span className="text-red-700 dark:text-red-400">
                                              <span className="font-medium text-red-800 dark:text-red-300">Blocked: </span>
                                              {formatDate(selectedPatron.blocked_at)}
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {effectiveStatus === 'deceased' && (
                                      <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl space-y-2">
                                        {selectedPatron.date_of_death && (
                                          <div className="flex items-center gap-2 text-sm">
                                            <Calendar aria-hidden="true" className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                            <span className="text-gray-600 dark:text-gray-400">
                                              <span className="font-medium text-gray-700 dark:text-gray-300">Date of Death: </span>
                                              {formatDate(selectedPatron.date_of_death)}
                                            </span>
                                          </div>
                                        )}
                                        {selectedPatron.estate_contact_name && (
                                          <div className="flex items-center gap-2 text-sm">
                                            <User aria-hidden="true" className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                            <span className="text-gray-600 dark:text-gray-400">
                                              <span className="font-medium text-gray-700 dark:text-gray-300">Estate Contact: </span>
                                              {selectedPatron.estate_contact_name}
                                            </span>
                                          </div>
                                        )}
                                        {selectedPatron.estate_followup_required && (
                                          <div className="flex items-center gap-2 text-sm">
                                            <AlertOctagon aria-hidden="true" className="w-4 h-4 text-amber-500 dark:text-amber-400 flex-shrink-0" />
                                            <span className="font-medium text-amber-600 dark:text-amber-400">
                                              Estate follow-up required
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Status Action Buttons */}
                                <div className="flex flex-wrap gap-2">
                                  {/* Active patrons can be blocked */}
                                  {effectiveStatus === 'active' && (
                                    <button
                                      onClick={handleToggleBlock}
                                      disabled={isTogglingBlock}
                                      className="px-4 py-2 rounded-2xl font-medium flex items-center gap-2 transition-colors bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50"
                                    >
                                      {isTogglingBlock ? (
                                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                      ) : (
                                        <>
                                          <Ban aria-hidden="true" className="w-4 h-4" />
                                          Block Patron
                                        </>
                                      )}
                                    </button>
                                  )}

                                  {/* Suspended patrons can be activated */}
                                  {effectiveStatus === 'suspended' && (
                                    <button
                                      onClick={handleToggleBlock}
                                      disabled={isTogglingBlock}
                                      className="px-4 py-2 rounded-2xl font-medium flex items-center gap-2 transition-colors bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50"
                                    >
                                      {isTogglingBlock ? (
                                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                      ) : (
                                        <>
                                          <CheckCircle aria-hidden="true" className="w-4 h-4" />
                                          Lift Suspension
                                        </>
                                      )}
                                    </button>
                                  )}

                                  {/* Blocked patrons can be unblocked */}
                                  {effectiveStatus === 'blocked' && (
                                    <button
                                      onClick={handleToggleBlock}
                                      disabled={isTogglingBlock}
                                      className="px-4 py-2 rounded-2xl font-medium flex items-center gap-2 transition-colors bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50"
                                    >
                                      {isTogglingBlock ? (
                                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                      ) : (
                                        <>
                                          <CheckCircle aria-hidden="true" className="w-4 h-4" />
                                          Unblock Patron
                                        </>
                                      )}
                                    </button>
                                  )}

                                  {/* Deceased patrons - no status change actions */}
                                  {effectiveStatus === 'deceased' && (
                                    <p className="text-sm text-gray-500 dark:text-gray-400 italic px-2">
                                      Status cannot be changed for deceased patrons. Use Estate Management for follow-up actions.
                                    </p>
                                  )}
                                </div>
                              </div>
                            )
                          })()}
                        </div>

                        {/* Account Actions */}
                        <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
                          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                            Account Actions
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {/* Print Library Card */}
                            <button
                              onClick={handleShowCardPreview}
                              className="flex flex-col items-center gap-2 p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl hover:bg-lsc-border dark:hover:bg-lsc-brown/50 transition-colors"
                            >
                              <CreditCard className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
                              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Print Card</span>
                            </button>

                            {/* Find Duplicates */}
                            <button
                              onClick={handleFindDuplicates}
                              className="flex flex-col items-center gap-2 p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl hover:bg-lsc-border dark:hover:bg-lsc-brown/50 transition-colors"
                            >
                              <Copy className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Find Duplicates</span>
                            </button>

                            {/* Account Settings */}
                            <button
                              onClick={handleLoadAccountSettings}
                              className="flex flex-col items-center gap-2 p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl hover:bg-lsc-border dark:hover:bg-lsc-brown/50 transition-colors"
                            >
                              <Settings className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Settings</span>
                            </button>

                            {/* Merge History */}
                            <button
                              onClick={handleLoadMergeHistory}
                              className="flex flex-col items-center gap-2 p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl hover:bg-lsc-border dark:hover:bg-lsc-brown/50 transition-colors"
                            >
                              <GitMerge className="w-6 h-6 text-green-600 dark:text-green-400" />
                              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Merge History</span>
                            </button>
                          </div>
                        </div>

                        {/* Family / Linked Accounts */}
                        {(familyData?.parent_guardian || (familyData?.children && familyData.children.length > 0)) && (
                          <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
                            <div className="flex items-center gap-2 mb-3">
                              <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                              <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
                                Family / Linked Accounts
                              </h4>
                            </div>
                            <div className="space-y-3">
                              {/* Parent/Guardian */}
                              {familyData?.parent_guardian && (
                                <div
                                  onClick={() => selectPatron({ id: familyData.parent_guardian!.id } as Patron)}
                                  className="p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl hover:bg-lsc-border dark:hover:bg-lsc-brown/50 transition-colors cursor-pointer"
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                                      <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-medium text-purple-600 dark:text-purple-400 uppercase tracking-wide">
                                          Parent / Guardian
                                        </span>
                                        {!familyData.parent_guardian.is_active && (
                                          <span className="text-xs px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full">
                                            Blocked
                                          </span>
                                        )}
                                      </div>
                                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                        {familyData.parent_guardian.first_name} {familyData.parent_guardian.last_name}
                                      </p>
                                      <div className="flex items-center gap-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                                        <span className="flex items-center gap-1">
                                          <Mail className="w-3.5 h-3.5" />
                                          {familyData.parent_guardian.email}
                                        </span>
                                        {familyData.parent_guardian.library_card && (
                                          <span className="flex items-center gap-1">
                                            <CreditCard className="w-3.5 h-3.5" />
                                            {familyData.parent_guardian.library_card}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <ChevronRight className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" />
                                  </div>
                                </div>
                              )}

                              {/* Children */}
                              {familyData?.children && familyData.children.length > 0 && (
                                <div className="space-y-2">
                                  {familyData.children.map((child) => (
                                    <div
                                      key={child.id}
                                      onClick={() => selectPatron({ id: child.id } as Patron)}
                                      className="p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl hover:bg-lsc-border dark:hover:bg-lsc-brown/50 transition-colors cursor-pointer"
                                    >
                                      <div className="flex items-center gap-3">
                                        <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                                          <UserMinus className="w-5 h-5 text-green-600 dark:text-green-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2">
                                            <span className="text-xs font-medium text-green-600 dark:text-green-400 uppercase tracking-wide">
                                              Child Account
                                            </span>
                                            {!child.is_active && (
                                              <span className="text-xs px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full">
                                                Blocked
                                              </span>
                                            )}
                                          </div>
                                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                            {child.first_name} {child.last_name}
                                          </p>
                                          <div className="flex items-center gap-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                                            <span className="flex items-center gap-1">
                                              <Mail className="w-3.5 h-3.5" />
                                              {child.email}
                                            </span>
                                            {child.library_card && (
                                              <span className="flex items-center gap-1">
                                                <CreditCard className="w-3.5 h-3.5" />
                                                {child.library_card}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                        <ChevronRight className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" />
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Estate/Deceased Management (shown if applicable) */}
                        <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <Heart className="w-5 h-5 text-gray-500" />
                              <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
                                Deceased / Estate Management
                              </h4>
                            </div>
                          </div>
                          <div className="p-4 bg-gray-50 dark:bg-earth-700/50 rounded-xl">
                            {showEstatePanel && estateData ? (
                              <div className="space-y-4">
                                {/* Estate Status */}
                                <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                                  <AlertOctagon className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                  <div className="flex-1">
                                    <p className="font-medium text-amber-800 dark:text-amber-200">
                                      Estate Follow-up Required
                                    </p>
                                    <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                                      {estateData.checkouts.length} items outstanding, ${estateData.total_fines_amount.toFixed(2)} in fines
                                    </p>
                                  </div>
                                </div>

                                {/* Estate Contact Info */}
                                <div className="space-y-2">
                                  <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Estate Contact</label>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                    <input
                                      type="text"
                                      placeholder="Contact Name"
                                      value={estateContactForm.estate_contact_name}
                                      onChange={(e) => setEstateContactForm(f => ({ ...f, estate_contact_name: e.target.value }))}
                                      className="px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                                    />
                                    <input
                                      type="email"
                                      placeholder="Contact Email"
                                      value={estateContactForm.estate_contact_email}
                                      onChange={(e) => setEstateContactForm(f => ({ ...f, estate_contact_email: e.target.value }))}
                                      className="px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                                    />
                                    <input
                                      type="tel"
                                      placeholder="Contact Phone"
                                      value={estateContactForm.estate_contact_phone}
                                      onChange={(e) => setEstateContactForm(f => ({ ...f, estate_contact_phone: e.target.value }))}
                                      className="px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                                    />
                                  </div>
                                  <button
                                    onClick={handleUpdateEstateContact}
                                    disabled={isUpdatingEstateContact}
                                    className="mt-2 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
                                  >
                                    {isUpdatingEstateContact ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                                    Update Contact
                                  </button>
                                </div>

                                {/* Outstanding Items */}
                                {estateData.checkouts.length > 0 && (
                                  <div className="space-y-2">
                                    <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Outstanding Items</label>
                                    <div className="space-y-1">
                                      {estateData.checkouts.map((item) => (
                                        <div key={item.checkout_id} className="flex items-center justify-between p-2 bg-white dark:bg-earth-800 rounded-lg text-sm">
                                          <span className="text-lsc-dark dark:text-lsc-cream">{item.title}</span>
                                          <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{item.author}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Estate Resolution */}
                                <div className="pt-3 border-t border-lsc-border dark:border-earth-600">
                                  <textarea
                                    placeholder="Resolution notes..."
                                    value={estateResolutionNotes}
                                    onChange={(e) => setEstateResolutionNotes(e.target.value)}
                                    rows={2}
                                    className="w-full px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream mb-2"
                                  />
                                  <button
                                    onClick={handleResolveEstate}
                                    disabled={isResolvingEstate || estateData.checkouts.length > 0 || estateData.total_fines_amount > 0}
                                    className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                                  >
                                    {isResolvingEstate ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                                    Mark Estate Resolved
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                  Manage patron records in case of death. This will lock the account and initiate estate follow-up procedures.
                                </p>
                                <button
                                  onClick={() => setShowDeceasedModal(true)}
                                  className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors whitespace-nowrap"
                                >
                                  <UserMinus className="w-4 h-4" />
                                  Mark Deceased
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Delete Account Section */}
                        <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
                          <div className="flex items-center gap-2 mb-3">
                            <Shield className="w-5 h-5 text-red-600" />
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
                                        <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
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
                            <DollarSign aria-hidden="true" className="w-12 h-12 text-lsc-dark/70 dark:text-lsc-orange-light mx-auto mb-3" />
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
                                  <button className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl transition-colors">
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
                        {/* Header with filter */}
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                            Activity History
                            {activityData && (
                              <span className="ml-2 text-sm font-normal text-lsc-dark/70 dark:text-lsc-cream/70">
                                ({activityData.total} total)
                              </span>
                            )}
                          </h3>
                          <div className="flex items-center gap-2">
                            <Filter aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                            <select
                              value={activityTypeFilter}
                              onChange={(e) => setActivityTypeFilter(e.target.value as PatronActivityType | "")}
                              className="text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-2 py-1 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange/50"
                            >
                              <option value="">All Activities</option>
                              <option value="checkout">Checkouts</option>
                              <option value="return">Returns</option>
                              <option value="renewal">Renewals</option>
                              <option value="fine_created">Fines Created</option>
                              <option value="fine_paid">Fines Paid</option>
                              <option value="fine_waived">Fines Waived</option>
                              <option value="hold_placed">Holds Placed</option>
                              <option value="hold_fulfilled">Holds Fulfilled</option>
                              <option value="hold_cancelled">Holds Cancelled</option>
                              <option value="hold_expired">Holds Expired</option>
                              <option value="account_blocked">Account Blocked</option>
                              <option value="account_unblocked">Account Unblocked</option>
                              <option value="account_created">Account Created</option>
                              <option value="profile_updated">Profile Updated</option>
                            </select>
                          </div>
                        </div>

                        {/* Loading state */}
                        {isLoadingActivity ? (
                          <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                          </div>
                        ) : !activityData || activityData.activities.length === 0 ? (
                          /* Empty state */
                          <div className="text-center py-8">
                            <History aria-hidden="true" className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
                            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                              No activity found
                            </p>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                              {activityTypeFilter ? "Try changing the filter" : "This patron has no recorded activity"}
                            </p>
                          </div>
                        ) : (
                          <>
                            {/* Activity timeline */}
                            <div className="space-y-3">
                              {activityData.activities.map((activity) => {
                                // Determine icon and color based on activity type
                                const getActivityIcon = () => {
                                  switch (activity.activity_type) {
                                    case "checkout":
                                      return <BookOpen aria-hidden="true" className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                    case "return":
                                      return <Undo2 aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400" />
                                    case "renewal":
                                      return <RefreshCcw aria-hidden="true" className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                                    case "fine_created":
                                      return <DollarSign aria-hidden="true" className="w-4 h-4 text-red-600 dark:text-red-400" />
                                    case "fine_paid":
                                      return <CheckCircle aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400" />
                                    case "fine_waived":
                                      return <XCircle aria-hidden="true" className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                                    case "hold_placed":
                                      return <Bookmark aria-hidden="true" className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                    case "hold_fulfilled":
                                      return <CheckCircle aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400" />
                                    case "hold_cancelled":
                                      return <XCircle aria-hidden="true" className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                                    case "hold_expired":
                                      return <Clock aria-hidden="true" className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
                                    case "account_blocked":
                                      return <Ban aria-hidden="true" className="w-4 h-4 text-red-600 dark:text-red-400" />
                                    case "account_unblocked":
                                      return <CheckCircle aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400" />
                                    case "account_created":
                                      return <UserPlus aria-hidden="true" className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                    case "profile_updated":
                                      return <Edit3 aria-hidden="true" className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                                    default:
                                      return <Activity aria-hidden="true" className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                                  }
                                }

                                const getBgColor = () => {
                                  switch (activity.activity_type) {
                                    case "checkout":
                                    case "hold_placed":
                                    case "account_created":
                                      return "bg-blue-100 dark:bg-blue-900/30"
                                    case "return":
                                    case "fine_paid":
                                    case "hold_fulfilled":
                                    case "account_unblocked":
                                      return "bg-green-100 dark:bg-green-900/30"
                                    case "fine_created":
                                    case "account_blocked":
                                      return "bg-red-100 dark:bg-red-900/30"
                                    case "fine_waived":
                                      return "bg-orange-100 dark:bg-orange-900/30"
                                    case "renewal":
                                      return "bg-purple-100 dark:bg-purple-900/30"
                                    case "hold_expired":
                                      return "bg-yellow-100 dark:bg-yellow-900/30"
                                    default:
                                      return "bg-gray-100 dark:bg-gray-800"
                                  }
                                }

                                return (
                                  <div
                                    key={activity.id}
                                    className="flex items-start gap-3 p-3 rounded-lg border border-lsc-border/50 dark:border-earth-600/50 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                                  >
                                    {/* Icon */}
                                    <div className={`p-2 rounded-full ${getBgColor()}`}>
                                      {getActivityIcon()}
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                                        {activity.description}
                                      </p>
                                      {(activity.item_title || activity.item_author) && (
                                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                                          {activity.item_title}
                                          {activity.item_author && (
                                            <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                                              {" "}by {activity.item_author}
                                            </span>
                                          )}
                                        </p>
                                      )}
                                      {activity.fine_amount && (
                                        <p className="text-sm font-medium text-lsc-orange dark:text-lsc-orange-light mt-0.5">
                                          ${activity.fine_amount}
                                        </p>
                                      )}
                                      <div className="flex items-center gap-2 mt-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                        <Clock aria-hidden="true" className="w-3 h-3" />
                                        <span>
                                          {new Date(activity.created_at).toLocaleDateString("en-US", {
                                            year: "numeric",
                                            month: "short",
                                            day: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          })}
                                        </span>
                                        {activity.staff_name && (
                                          <>
                                            <span className="text-lsc-dark/30 dark:text-lsc-cream/30">|</span>
                                            <User aria-hidden="true" className="w-3 h-3" />
                                            <span>{activity.staff_name}</span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>

                            {/* Pagination */}
                            {activityData.total > activityPerPage && (
                              <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between">
                                <button
                                  onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                                  disabled={activityPage === 1}
                                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <ChevronLeft aria-hidden="true" className="w-4 h-4" />
                                  Prev
                                </button>
                                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                  Page {activityPage} of {Math.ceil(activityData.total / activityPerPage)}
                                </span>
                                <button
                                  onClick={() => setActivityPage((p) => p + 1)}
                                  disabled={!activityData.has_more}
                                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  Next
                                  <ChevronRight aria-hidden="true" className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </>
                        )}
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
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 text-center max-w-sm">
                    Search for a patron and click on their name to view their profile, checkouts, holds, and fines.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* ==================== MODALS ==================== */}

      {/* Find Duplicates Modal */}
      {showDuplicatesModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Copy className="w-5 h-5 text-purple-600" />
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  Find Duplicate Patrons
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowDuplicatesModal(false)
                  setDuplicates([])
                }}
                className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[60vh]">
              {isLoadingDuplicates ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                </div>
              ) : duplicates.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                  <p className="text-lsc-dark dark:text-lsc-cream font-medium">No duplicates found</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    This patron does not appear to have any duplicate records
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                    Found {duplicates.length} potential duplicate(s). Select one to merge.
                  </p>
                  {duplicates.map((dup) => (
                    <div
                      key={dup.id}
                      className="p-4 border border-lsc-border dark:border-earth-600 rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {dup.first_name} {dup.last_name}
                            </p>
                            <span className={`px-2 py-0.5 text-xs rounded ${
                              dup.match_type === 'email' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' :
                              dup.match_type === 'name' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' :
                              'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                            }`}>
                              {dup.match_type} match ({Math.round(dup.match_score * 100)}%)
                            </span>
                          </div>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{dup.email}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                            {dup.library_card && <span>Card: {dup.library_card}</span>}
                            <span>{dup.total_checkouts} checkouts</span>
                            <span>{dup.total_holds} holds</span>
                            {dup.fines_balance > 0 && <span className="text-orange-600">${Number(dup.fines_balance).toFixed(2)} fines</span>}
                          </div>
                        </div>
                        <button
                          onClick={() => handleSelectDuplicateForMerge(dup)}
                          className="px-3 py-1.5 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-1"
                        >
                          <GitMerge className="w-4 h-4" />
                          Merge
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Merge Preview Modal */}
      {showMergePreviewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-xl max-w-3xl w-full max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitMerge className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  Merge Preview
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowMergePreviewModal(false)
                  setMergePreview(null)
                  setSelectedDuplicate(null)
                }}
                className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[60vh]">
              {isLoadingMergePreview ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin text-green-600" />
                </div>
              ) : mergePreview ? (
                <div className="space-y-4">
                  {/* Comparison View */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border-2 border-green-500">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="text-xs font-medium text-green-700 dark:text-green-300">KEEP (Primary)</span>
                      </div>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">{mergePreview.primary_patron.name}</p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{mergePreview.primary_patron.email}</p>
                      {mergePreview.primary_patron.library_card && (
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">Card: {mergePreview.primary_patron.library_card}</p>
                      )}
                    </div>
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border-2 border-red-500">
                      <div className="flex items-center gap-2 mb-2">
                        <XCircle className="w-4 h-4 text-red-600" />
                        <span className="text-xs font-medium text-red-700 dark:text-red-300">DELETE (Secondary)</span>
                      </div>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">{mergePreview.secondary_patron.name}</p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{mergePreview.secondary_patron.email}</p>
                      {mergePreview.secondary_patron.library_card && (
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">Card: {mergePreview.secondary_patron.library_card}</p>
                      )}
                    </div>
                  </div>

                  {/* Transfer Summary */}
                  <div className="p-4 bg-lsc-cream dark:bg-earth-700 rounded-lg">
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Data to Transfer</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{mergePreview.checkouts_to_transfer}</p>
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Checkouts</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{mergePreview.holds_to_transfer}</p>
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Holds</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{mergePreview.fines_to_transfer}</p>
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Fines</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{mergePreview.reading_lists_to_transfer || 0}</p>
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Reading Lists</p>
                      </div>
                    </div>
                  </div>

                  {/* Warning */}
                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-amber-800 dark:text-amber-200">This action cannot be undone</p>
                        <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                          The secondary patron account will be permanently deleted. All data will be transferred to the primary account. An audit record will be created for recovery purposes.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      onClick={() => {
                        setShowMergePreviewModal(false)
                        setMergePreview(null)
                        setSelectedDuplicate(null)
                      }}
                      className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleExecuteMerge}
                      disabled={isMerging}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                    >
                      {isMerging ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <GitMerge className="w-4 h-4" />
                      )}
                      Confirm Merge
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Merge History Modal */}
      {showMergeHistoryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  Merge History
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowMergeHistoryModal(false)
                  setMergeHistory(null)
                  setSelectedMergeAudit(null)
                }}
                className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[60vh]">
              {isLoadingMergeHistory ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin text-green-600" />
                </div>
              ) : mergeHistory && mergeHistory.total_merges === 0 ? (
                <div className="text-center py-8">
                  <Archive className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-lsc-dark dark:text-lsc-cream">No merge history</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    This patron has not been involved in any merges
                  </p>
                </div>
              ) : mergeHistory ? (
                <div className="space-y-4">
                  {mergeHistory.as_primary.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                        <ArrowRight className="w-4 h-4 text-green-500" />
                        Merged INTO this account ({mergeHistory.as_primary.length})
                      </h4>
                      <div className="space-y-2">
                        {mergeHistory.as_primary.map((audit) => (
                          <div
                            key={audit.id}
                            className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                                  Merged <strong>{audit.deleted_patron_name || `Patron #${audit.secondary_patron_id}`}</strong>
                                </p>
                                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                  {formatDateTime(audit.merged_at)} by {audit.merged_by_name || 'Unknown'}
                                </p>
                              </div>
                              <span className="text-xs bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 px-2 py-1 rounded">
                                +{audit.total_items_transferred} items
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {mergeHistory.as_secondary.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                        <Unlink className="w-4 h-4 text-red-500" />
                        Previous merges of this ID (deleted)
                      </h4>
                      <div className="space-y-2">
                        {mergeHistory.as_secondary.map((audit) => (
                          <div
                            key={audit.id}
                            className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                                  Merged into Patron #{audit.primary_patron_id}
                                </p>
                                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                  {formatDateTime(audit.merged_at)} by {audit.merged_by_name || 'Unknown'}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Library Card Preview Modal */}
      {showCardPreviewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-lsc-orange" />
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  Library Card Preview
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowCardPreviewModal(false)
                  setLibraryCardData(null)
                  setCardPrintReason("")
                  setIsReplacementCard(false)
                }}
                className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              {isLoadingCardData ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
                </div>
              ) : libraryCardData ? (
                <div className="space-y-4">
                  {/* Card Preview - Screen Version (colored) */}
                  <div className="p-6 bg-gradient-to-br from-lsc-orange to-lsc-brown rounded-xl text-white no-print">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-lg font-bold">{libraryCardData.library_name}</span>
                      <span className="text-xs uppercase tracking-wider opacity-80">{selectedCardType}</span>
                    </div>
                    <div className="mb-4">
                      <p className="text-xl font-semibold">{libraryCardData.patron_name}</p>
                      <p className="font-mono text-lg tracking-wider mt-1">{libraryCardData.library_card_number}</p>
                    </div>
                    <div className="flex items-center justify-between text-xs opacity-80">
                      <span>Issued: {formatDate(libraryCardData.issue_date)}</span>
                      {libraryCardData.expiration_date && (
                        <span>Expires: {formatDate(libraryCardData.expiration_date)}</span>
                      )}
                    </div>
                  </div>

                  {/* Card Preview - Print Version (B&W with barcode) */}
                  <div ref={cardPreviewRef} className="library-card hidden">
                    <div className="card-header">
                      <span className="library-name">{libraryCardData.library_name}</span>
                      <span className="card-type-badge">{selectedCardType}</span>
                    </div>
                    <div>
                      <p className="patron-name">{libraryCardData.patron_name}</p>
                      <p className="card-number">{libraryCardData.library_card_number}</p>
                    </div>
                    {/* Scannable SVG Barcode */}
                    <div className="barcode-container">
                      <PrintableBarcode
                        value={libraryCardData.barcode_value || libraryCardData.library_card_number}
                        format="code39"
                        width={180}
                        height={40}
                        showText={false}
                      />
                    </div>
                    <div className="card-footer">
                      <span>Issued: {formatDate(libraryCardData.issue_date)}</span>
                      {libraryCardData.expiration_date && (
                        <span>Expires: {formatDate(libraryCardData.expiration_date)}</span>
                      )}
                    </div>
                  </div>

                  {/* Card Type Selection */}
                  <div>
                    <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2 block">Card Type</label>
                    <select
                      value={selectedCardType}
                      onChange={(e) => setSelectedCardType(e.target.value as "standard" | "youth" | "senior")}
                      className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                    >
                      <option value="standard">Standard</option>
                      <option value="youth">Youth</option>
                      <option value="senior">Senior</option>
                    </select>
                  </div>

                  {/* Replacement Card Checkbox */}
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isReplacementCard}
                      onChange={(e) => setIsReplacementCard(e.target.checked)}
                      className="w-4 h-4 text-lsc-orange rounded"
                    />
                    <span className="text-sm text-lsc-dark dark:text-lsc-cream">This is a replacement card</span>
                  </label>

                  {/* Reason for Replacement */}
                  {isReplacementCard && (
                    <div>
                      <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2 block">Reason</label>
                      <input
                        type="text"
                        value={cardPrintReason}
                        onChange={(e) => setCardPrintReason(e.target.value)}
                        placeholder="Lost, damaged, name change..."
                        className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                      />
                    </div>
                  )}

                  {/* Print Button */}
                  <button
                    onClick={handlePrintCard}
                    disabled={isPrintingCard}
                    className="w-full py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isPrintingCard ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Printer className="w-5 h-5" />
                    )}
                    Print Library Card
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Mark Deceased Modal */}
      {showDeceasedModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-gray-500" />
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  Mark Patron as Deceased
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowDeceasedModal(false)
                  setDeceasedForm({})
                }}
                className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              {/* Warning */}
              <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-amber-800 dark:text-amber-200">Sensitive Action</p>
                    <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                      This will lock the patron account and initiate estate follow-up procedures for any outstanding items or fines.
                    </p>
                  </div>
                </div>
              </div>

              {/* Date of Death */}
              <div>
                <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2 block">
                  Date of Death (if known)
                </label>
                <input
                  type="date"
                  value={deceasedForm.date_of_death || ""}
                  onChange={(e) => setDeceasedForm(f => ({ ...f, date_of_death: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                />
              </div>

              {/* Estate Contact */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Estate Contact Information</label>
                <input
                  type="text"
                  placeholder="Contact Name"
                  value={deceasedForm.estate_contact_name || ""}
                  onChange={(e) => setDeceasedForm(f => ({ ...f, estate_contact_name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                />
                <input
                  type="email"
                  placeholder="Contact Email"
                  value={deceasedForm.estate_contact_email || ""}
                  onChange={(e) => setDeceasedForm(f => ({ ...f, estate_contact_email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                />
                <input
                  type="tel"
                  placeholder="Contact Phone"
                  value={deceasedForm.estate_contact_phone || ""}
                  onChange={(e) => setDeceasedForm(f => ({ ...f, estate_contact_phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2 block">Notes</label>
                <textarea
                  value={deceasedForm.notes || ""}
                  onChange={(e) => setDeceasedForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Any additional information..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowDeceasedModal(false)
                    setDeceasedForm({})
                  }}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  Cancel
                </button>
                <button
                  onClick={handleMarkDeceased}
                  disabled={isMarkingDeceased}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {isMarkingDeceased ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UserMinus className="w-4 h-4" />
                  )}
                  Mark as Deceased
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Account Settings Modal */}
      {showSettingsPanel && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  Account Settings
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowSettingsPanel(false)
                  setAccountSettings(null)
                }}
                className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[60vh]">
              {isLoadingSettings ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                </div>
              ) : accountSettings ? (
                <div className="space-y-6">
                  {/* Notification Preferences */}
                  <div>
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                      <Bell className="w-4 h-4" />
                      Notification Preferences
                    </h4>
                    <div className="space-y-3">
                      <label className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700 rounded-lg cursor-pointer">
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Email Notifications</span>
                        <input
                          type="checkbox"
                          checked={settingsForm.notification_email ?? accountSettings.notification_email}
                          onChange={(e) => setSettingsForm(f => ({ ...f, notification_email: e.target.checked }))}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                      </label>
                      <label className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700 rounded-lg cursor-pointer">
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">SMS Notifications</span>
                        <input
                          type="checkbox"
                          checked={settingsForm.notification_sms ?? accountSettings.notification_sms}
                          onChange={(e) => setSettingsForm(f => ({ ...f, notification_sms: e.target.checked }))}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                      </label>
                      <label className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700 rounded-lg cursor-pointer">
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Hold Ready Alerts</span>
                        <input
                          type="checkbox"
                          checked={settingsForm.notification_hold_ready ?? accountSettings.notification_hold_ready}
                          onChange={(e) => setSettingsForm(f => ({ ...f, notification_hold_ready: e.target.checked }))}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                      </label>
                      <label className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700 rounded-lg cursor-pointer">
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Due Date Reminders</span>
                        <input
                          type="checkbox"
                          checked={settingsForm.notification_due_reminder ?? accountSettings.notification_due_reminder}
                          onChange={(e) => setSettingsForm(f => ({ ...f, notification_due_reminder: e.target.checked }))}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                      </label>
                      <label className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700 rounded-lg cursor-pointer">
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">Overdue Notifications</span>
                        <input
                          type="checkbox"
                          checked={settingsForm.notification_overdue ?? accountSettings.notification_overdue}
                          onChange={(e) => setSettingsForm(f => ({ ...f, notification_overdue: e.target.checked }))}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Account Limits */}
                  <div>
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      Account Limits
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1 block">Checkout Limit</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={settingsForm.checkout_limit ?? accountSettings.checkout_limit}
                          onChange={(e) => setSettingsForm(f => ({ ...f, checkout_limit: parseInt(e.target.value) || 0 }))}
                          className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                        />
                      </div>
                      <div>
                        <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1 block">Hold Limit</label>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={settingsForm.hold_limit ?? accountSettings.hold_limit}
                          onChange={(e) => setSettingsForm(f => ({ ...f, hold_limit: parseInt(e.target.value) || 0 }))}
                          className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Account Statistics */}
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">Account Statistics</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-blue-600 dark:text-blue-300">Saved Searches:</span>
                        <span className="ml-2 font-medium text-blue-800 dark:text-blue-200">{accountSettings.saved_searches_count}</span>
                      </div>
                      <div>
                        <span className="text-blue-600 dark:text-blue-300">Reading Lists:</span>
                        <span className="ml-2 font-medium text-blue-800 dark:text-blue-200">{accountSettings.reading_lists_count}</span>
                      </div>
                    </div>
                  </div>

                  {/* Save Button */}
                  <button
                    onClick={handleSaveAccountSettings}
                    disabled={isSavingSettings}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSavingSettings ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Save className="w-5 h-5" />
                    )}
                    Save Settings
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
