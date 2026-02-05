/**
 * Book Drop Management Page
 *
 * Comprehensive UI for managing book drop operations including:
 * - Book drop locations configuration
 * - Batch check-in sessions
 * - Real-time check-in processing
 * - Exception handling
 * - Statistics and analytics
 */

import { useState, useEffect, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  // Book Drop API
  listBookDrops,
  createBookDrop,
  updateBookDrop,
  deleteBookDrop,
  // Sessions
  listSessions,
  listActiveSessions,
  startCheckInSession,
  endSession,
  getSession,
  getSessionResults,
  // Check-in Operations
  checkInItem,
  processBookDrop,
  // Exceptions
  listExceptions,
  resolveException,
  // Statistics
  getStatisticsSummary,
  // Utilities
  getResultStatusLabel,
  getResultStatusColor,
  getExceptionTypeLabel,
  getBookDropStatusLabel,
  getBackdateModeLabel,
  formatCurrency,
  EXCEPTION_TYPES,
  BOOK_DROP_STATUSES,
  BACKDATE_MODES,
  // Types
  BookDrop,
  BookDropCreate,
  BookDropStatus,
  BackdateMode,
  CheckInSession,
  CheckInSessionSummary,
  CheckInResult,
  CheckInException,
  StatisticsSummary,
  ExceptionType,
} from "../services/book-drop-api"
import {
  Package,
  Plus,
  Loader2,
  Search,
  Edit3,
  Trash2,
  X,
  Save,
  RefreshCw,
  Play,
  Square,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Settings,
  Activity,
  ArrowRight,
  History,
  AlertCircle,
  Inbox,
  Calendar,
  TrendingUp,
  DollarSign,
  Users,
  FileText,
  Send,
  Zap,
} from "lucide-react"
import toast from "react-hot-toast"

type ViewMode = "locations" | "sessions" | "process" | "exceptions" | "statistics"
type ModalType = "bookdrop" | "session" | "resolve" | null

export default function BookDropManagementPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>("locations")
  const [isLoading, setIsLoading] = useState(true)

  // Book drops state
  const [bookDrops, setBookDrops] = useState<BookDrop[]>([])
  const [bookDropFilter, setBookDropFilter] = useState<"all" | BookDropStatus>("all")

  // Sessions state
  const [sessions, setSessions] = useState<CheckInSessionSummary[]>([])
  const [activeSessions, setActiveSessions] = useState<CheckInSession[]>([])
  const [currentSession, setCurrentSession] = useState<CheckInSession | null>(null)
  const [sessionResults, setSessionResults] = useState<CheckInResult[]>([])

  // Processing state
  const [selectedBookDrop, setSelectedBookDrop] = useState<BookDrop | null>(null)
  const [barcodeInput, setBarcodeInput] = useState("")
  const [recentResults, setRecentResults] = useState<CheckInResult[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  // Exceptions state
  const [exceptions, setExceptions] = useState<CheckInException[]>([])
  const [exceptionFilter, setExceptionFilter] = useState<ExceptionType | "all">("all")
  const [exceptionPage, setExceptionPage] = useState(1)

  // Statistics state
  const [statisticsSummary, setStatisticsSummary] = useState<StatisticsSummary | null>(null)
  const [statsDateRange, setStatsDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    end: new Date().toISOString().split("T")[0],
  })

  // Modal state
  const [modalType, setModalType] = useState<ModalType>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [selectedItem, setSelectedItem] = useState<BookDrop | CheckInException | null>(null)

  // Book drop form
  const [bookDropForm, setBookDropForm] = useState<BookDropCreate & { status?: BookDropStatus }>({
    name: "",
    code: "",
    branch_location: "",
    description: "",
    physical_location: "",
    backdate_mode: "none",
    backdate_fixed_time: "",
    backdate_hours: undefined,
    backdate_days: undefined,
    processing_start_time: "",
    processing_end_time: "",
    exempt_overnight_fines: false,
    max_backdate_hours: undefined,
  })

  // Session form
  const [sessionForm, setSessionForm] = useState({
    branch_location: "",
    book_drop_id: undefined as number | undefined,
    workstation_id: "",
    backdate_to: "",
  })

  // Resolve exception form
  const [resolveAction, setResolveAction] = useState("")

  // Delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingItem, setDeletingItem] = useState<BookDrop | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const pageSize = 20

  // Auth check
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Fetch book drops
  const fetchBookDrops = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const status = bookDropFilter === "all" ? undefined : bookDropFilter
      const drops = await listBookDrops(token, { status })
      setBookDrops(drops)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load book drops")
    } finally {
      setIsLoading(false)
    }
  }, [token, bookDropFilter])

  // Fetch sessions
  const fetchSessions = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const [sessionList, active] = await Promise.all([
        listSessions(token, { limit: 50 }),
        listActiveSessions(token),
      ])
      setSessions(sessionList)
      setActiveSessions(active)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load sessions")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  // Fetch exceptions
  const fetchExceptions = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const exceptionType = exceptionFilter === "all" ? undefined : exceptionFilter
      const exceptionsList = await listExceptions(token, {
        exception_type: exceptionType,
        resolved: false,
        limit: pageSize,
        offset: (exceptionPage - 1) * pageSize,
      })
      setExceptions(exceptionsList)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load exceptions")
    } finally {
      setIsLoading(false)
    }
  }, [token, exceptionFilter, exceptionPage])

  // Fetch statistics
  const fetchStatistics = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const summary = await getStatisticsSummary(token, statsDateRange.start, statsDateRange.end)
      setStatisticsSummary(summary)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load statistics")
    } finally {
      setIsLoading(false)
    }
  }, [token, statsDateRange])

  // Load data based on view
  useEffect(() => {
    if (!token || !isAuthenticated) return

    switch (viewMode) {
      case "locations":
        fetchBookDrops()
        break
      case "sessions":
      case "process":
        fetchSessions()
        fetchBookDrops() // Also need book drops for process view
        break
      case "exceptions":
        fetchExceptions()
        break
      case "statistics":
        fetchStatistics()
        break
    }
  }, [token, isAuthenticated, viewMode, fetchBookDrops, fetchSessions, fetchExceptions, fetchStatistics])

  // Book drop handlers
  const handleSaveBookDrop = async () => {
    if (!token || !bookDropForm.name.trim() || !bookDropForm.code.trim()) {
      toast.error("Name and code are required")
      return
    }
    setIsSaving(true)
    try {
      if (isEditing && selectedItem && "code" in selectedItem) {
        await updateBookDrop(token, selectedItem.id, {
          ...bookDropForm,
          status: bookDropForm.status,
        })
        toast.success("Book drop updated successfully")
      } else {
        await createBookDrop(token, bookDropForm)
        toast.success("Book drop created successfully")
      }
      setModalType(null)
      resetBookDropForm()
      fetchBookDrops()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save book drop")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteBookDrop = async () => {
    if (!token || !deletingItem) return
    setIsDeleting(true)
    try {
      await deleteBookDrop(token, deletingItem.id)
      toast.success("Book drop deleted successfully")
      setShowDeleteConfirm(false)
      setDeletingItem(null)
      fetchBookDrops()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete book drop")
    } finally {
      setIsDeleting(false)
    }
  }

  const resetBookDropForm = () => {
    setBookDropForm({
      name: "",
      code: "",
      branch_location: "",
      description: "",
      physical_location: "",
      backdate_mode: "none",
      backdate_fixed_time: "",
      backdate_hours: undefined,
      backdate_days: undefined,
      processing_start_time: "",
      processing_end_time: "",
      exempt_overnight_fines: false,
      max_backdate_hours: undefined,
    })
    setIsEditing(false)
    setSelectedItem(null)
  }

  const openEditBookDrop = (bookDrop: BookDrop) => {
    setBookDropForm({
      name: bookDrop.name,
      code: bookDrop.code,
      branch_location: bookDrop.branch_location,
      description: bookDrop.description || "",
      physical_location: bookDrop.physical_location || "",
      backdate_mode: bookDrop.backdate_mode,
      backdate_fixed_time: bookDrop.backdate_fixed_time || "",
      backdate_hours: bookDrop.backdate_hours || undefined,
      backdate_days: bookDrop.backdate_days || undefined,
      processing_start_time: bookDrop.processing_start_time || "",
      processing_end_time: bookDrop.processing_end_time || "",
      exempt_overnight_fines: bookDrop.exempt_overnight_fines,
      max_backdate_hours: bookDrop.max_backdate_hours || undefined,
      status: bookDrop.status,
    })
    setSelectedItem(bookDrop)
    setIsEditing(true)
    setModalType("bookdrop")
  }

  // Session handlers
  const handleStartSession = async () => {
    if (!token || !sessionForm.branch_location.trim()) {
      toast.error("Branch location is required")
      return
    }
    setIsSaving(true)
    try {
      const session = await startCheckInSession(token, {
        branch_location: sessionForm.branch_location,
        book_drop_id: sessionForm.book_drop_id,
        workstation_id: sessionForm.workstation_id || undefined,
        backdate_to: sessionForm.backdate_to || undefined,
      })
      toast.success(`Session ${session.session_code} started`)
      setCurrentSession(session)
      setModalType(null)
      setSessionForm({ branch_location: "", book_drop_id: undefined, workstation_id: "", backdate_to: "" })
      setViewMode("process")
      fetchSessions()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to start session")
    } finally {
      setIsSaving(false)
    }
  }

  const handleEndSession = async (sessionId: number) => {
    if (!token) return
    try {
      await endSession(token, sessionId)
      toast.success("Session ended")
      if (currentSession?.id === sessionId) {
        setCurrentSession(null)
        setRecentResults([])
      }
      fetchSessions()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to end session")
    }
  }

  const handleSelectSession = async (session: CheckInSession) => {
    if (!token) return
    setCurrentSession(session)
    try {
      const results = await getSessionResults(token, session.id, { limit: 50 })
      setSessionResults(results)
      setRecentResults(results.slice(0, 10))
    } catch (error) {
      console.error("Failed to load session results:", error)
    }
  }

  // Check-in handlers
  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !currentSession || !barcodeInput.trim()) return

    setIsProcessing(true)
    try {
      const result = await checkInItem(token, currentSession.id, {
        barcode: barcodeInput.trim(),
      })

      // Update recent results
      setRecentResults((prev) => [result, ...prev.slice(0, 9)])

      // Show appropriate toast
      if (result.status === "success") {
        toast.success(`Checked in: ${result.item_title || result.barcode}`)
      } else if (result.status === "hold_triggered") {
        toast.success(`Hold triggered for ${result.hold_patron_name}`, { icon: "📚" })
      } else if (result.status === "transit") {
        toast.success(`Transit to ${result.destination_branch}`, { icon: "🚚" })
      } else if (result.status === "exception") {
        toast.error(`Exception: ${result.exception_message}`)
      } else {
        toast.error(`Item not found: ${barcodeInput}`)
      }

      setBarcodeInput("")

      // Refresh session data
      const updatedSession = await getSession(token, currentSession.id)
      setCurrentSession(updatedSession)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Check-in failed")
    } finally {
      setIsProcessing(false)
    }
  }

  // Exception handlers
  const handleResolveException = async () => {
    if (!token || !selectedItem || !("exception_type" in selectedItem) || !resolveAction.trim()) {
      toast.error("Please enter the action taken")
      return
    }
    setIsSaving(true)
    try {
      await resolveException(token, selectedItem.id, { action_taken: resolveAction })
      toast.success("Exception resolved")
      setModalType(null)
      setSelectedItem(null)
      setResolveAction("")
      fetchExceptions()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to resolve exception")
    } finally {
      setIsSaving(false)
    }
  }

  // Format date
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "N/A"
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
  }

  // Get status badge color
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
      case "inactive":
        return "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
      case "maintenance":
        return "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"
      case "completed":
        return "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
      default:
        return "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
    }
  }

  // Pending exceptions count
  const pendingExceptionsCount = useMemo(() => exceptions.length, [exceptions])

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
        <StaffSidebar activeTab="book-drop" />

        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Book Drop Operations
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Manage book drops, process returns, and handle exceptions
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  switch (viewMode) {
                    case "locations":
                      fetchBookDrops()
                      break
                    case "sessions":
                    case "process":
                      fetchSessions()
                      break
                    case "exceptions":
                      fetchExceptions()
                      break
                    case "statistics":
                      fetchStatistics()
                      break
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              {viewMode === "locations" && (
                <button
                  onClick={() => {
                    resetBookDropForm()
                    setModalType("bookdrop")
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  New Book Drop
                </button>
              )}
              {(viewMode === "sessions" || viewMode === "process") && (
                <button
                  onClick={() => setModalType("session")}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Start Session
                </button>
              )}
              <button
                onClick={() => navigate("/staff/book-drop/fast-process")}
                className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition-colors"
                title="Fast continuous scanning - 100 items in under 10 minutes"
              >
                <Zap className="w-4 h-4" />
                Fast Process
              </button>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <Inbox className="w-4 h-4" />
                <span className="text-xs uppercase">Book Drops</span>
              </div>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {bookDrops.filter((d) => d.status === "active").length}
              </p>
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Active locations</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <Activity className="w-4 h-4" />
                <span className="text-xs uppercase">Active Sessions</span>
              </div>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {activeSessions.length}
              </p>
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Currently processing</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <AlertCircle className="w-4 h-4" />
                <span className="text-xs uppercase">Exceptions</span>
              </div>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {pendingExceptionsCount}
              </p>
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Pending resolution</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <CheckCircle className="w-4 h-4" />
                <span className="text-xs uppercase">Today's Check-ins</span>
              </div>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {currentSession?.total_items ?? "-"}
              </p>
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Current session</p>
            </div>
          </div>

          {/* View Toggle */}
          <div className="flex flex-wrap items-center gap-2 p-1 bg-lsc-cream dark:bg-earth-800 rounded-xl w-fit">
            {[
              { id: "locations" as ViewMode, label: "Locations", icon: MapPin },
              { id: "sessions" as ViewMode, label: "Sessions", icon: History },
              { id: "process" as ViewMode, label: "Process Returns", icon: Package },
              { id: "exceptions" as ViewMode, label: "Exceptions", icon: AlertTriangle },
              { id: "statistics" as ViewMode, label: "Statistics", icon: BarChart3 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setViewMode(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                  viewMode === id
                    ? "bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Content */}
          {viewMode === "locations" && (
            // Book Drop Locations View
            <>
              <div className="flex flex-wrap items-center gap-4">
                <select
                  value={bookDropFilter}
                  onChange={(e) => setBookDropFilter(e.target.value as "all" | BookDropStatus)}
                  className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                >
                  <option value="all">All Statuses</option>
                  {BOOK_DROP_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                ) : bookDrops.length === 0 ? (
                  <div className="p-8 text-center">
                    <Inbox className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                    <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                      No Book Drops Found
                    </h3>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                      Add your first book drop location
                    </p>
                    <button
                      onClick={() => {
                        resetBookDropForm()
                        setModalType("bookdrop")
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Add Book Drop
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {bookDrops.map((drop) => (
                      <div
                        key={drop.id}
                        className="p-4 flex items-center justify-between hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={`p-2 rounded-lg ${
                              drop.status === "active"
                                ? "bg-green-100 dark:bg-green-900/30"
                                : drop.status === "maintenance"
                                ? "bg-amber-100 dark:bg-amber-900/30"
                                : "bg-gray-100 dark:bg-gray-700"
                            }`}
                          >
                            <Inbox
                              className={`w-5 h-5 ${
                                drop.status === "active"
                                  ? "text-green-600 dark:text-green-400"
                                  : drop.status === "maintenance"
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-gray-500"
                              }`}
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                                {drop.name}
                              </h3>
                              <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusBadgeClass(drop.status)}`}>
                                {getBookDropStatusLabel(drop.status)}
                              </span>
                            </div>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              Code: {drop.code} | {drop.branch_location}
                              {drop.physical_location && ` - ${drop.physical_location}`}
                            </p>
                            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
                              Backdating: {getBackdateModeLabel(drop.backdate_mode)}
                              {drop.exempt_overnight_fines && " | Exempt overnight fines"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedBookDrop(drop)
                              setViewMode("process")
                            }}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-green-600 dark:hover:text-green-400 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="Process returns"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEditBookDrop(drop)}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setDeletingItem(drop)
                              setShowDeleteConfirm(true)
                            }}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-red-600 dark:hover:text-red-400 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {viewMode === "sessions" && (
            // Sessions View
            <>
              {/* Active Sessions */}
              {activeSessions.length > 0 && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
                  <h3 className="font-semibold text-green-700 dark:text-green-400 mb-3 flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    Active Sessions
                  </h3>
                  <div className="grid gap-3">
                    {activeSessions.map((session) => (
                      <div
                        key={session.id}
                        className="bg-white dark:bg-earth-800 rounded-lg p-3 flex items-center justify-between"
                      >
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {session.session_code}
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            {session.branch_location} | {session.total_items} items |{" "}
                            Started {formatDate(session.started_at)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              handleSelectSession(session)
                              setViewMode("process")
                            }}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                          >
                            <ArrowRight className="w-4 h-4" />
                            Continue
                          </button>
                          <button
                            onClick={() => handleEndSession(session.id)}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                          >
                            <Square className="w-4 h-4" />
                            End
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Sessions */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                    Recent Sessions
                  </h3>
                </div>
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                ) : sessions.length === 0 ? (
                  <div className="p-8 text-center">
                    <History className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                    <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                      No Sessions Found
                    </h3>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                      Start a new check-in session to begin processing returns
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream dark:bg-earth-700">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Session
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Branch
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Staff
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Items
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Started
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {sessions.map((session) => (
                          <tr
                            key={session.id}
                            className="hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20 transition-colors"
                          >
                            <td className="px-4 py-3 whitespace-nowrap font-medium text-lsc-dark dark:text-lsc-cream">
                              {session.session_code}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-lsc-dark dark:text-lsc-cream">
                              {session.branch_location}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {session.staff_name || "-"}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-lsc-dark dark:text-lsc-cream">
                              {session.total_items}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {formatDate(session.started_at)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(session.status)}`}>
                                {session.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {viewMode === "process" && (
            // Process Returns View
            <>
              {/* Current Session Info */}
              {currentSession ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                        <Activity className="w-5 h-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                          Session: {currentSession.session_code}
                        </h3>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          {currentSession.branch_location}
                          {currentSession.use_backdating && currentSession.backdate_to && (
                            <span className="ml-2 text-amber-600 dark:text-amber-400">
                              | Backdating to {formatDate(currentSession.backdate_to)}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {currentSession.total_items}
                        </p>
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Items Processed</p>
                      </div>
                      <button
                        onClick={() => handleEndSession(currentSession.id)}
                        className="flex items-center gap-2 px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-colors"
                      >
                        <Square className="w-4 h-4" />
                        End Session
                      </button>
                    </div>
                  </div>

                  {/* Session Stats */}
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 text-center">
                      <p className="text-xl font-bold text-green-600 dark:text-green-400">
                        {currentSession.successful_checkins}
                      </p>
                      <p className="text-xs text-green-700 dark:text-green-300">Successful</p>
                    </div>
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 text-center">
                      <p className="text-xl font-bold text-blue-600 dark:text-blue-400">
                        {currentSession.holds_trapped}
                      </p>
                      <p className="text-xs text-blue-700 dark:text-blue-300">Holds</p>
                    </div>
                    <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-3 text-center">
                      <p className="text-xl font-bold text-purple-600 dark:text-purple-400">
                        {currentSession.transits_created}
                      </p>
                      <p className="text-xs text-purple-700 dark:text-purple-300">Transits</p>
                    </div>
                    <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 text-center">
                      <p className="text-xl font-bold text-red-600 dark:text-red-400">
                        {currentSession.exceptions_count}
                      </p>
                      <p className="text-xs text-red-700 dark:text-red-300">Exceptions</p>
                    </div>
                  </div>

                  {/* Barcode Input */}
                  <form onSubmit={handleCheckIn} className="flex gap-3">
                    <input
                      type="text"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      placeholder="Scan or enter barcode..."
                      autoFocus
                      className="flex-1 px-4 py-3 text-lg border border-lsc-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    />
                    <button
                      type="submit"
                      disabled={isProcessing || !barcodeInput.trim()}
                      className="flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isProcessing ? (
                        <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                      Check In
                    </button>
                  </form>
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-8 text-center">
                  <Package className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                  <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                    No Active Session
                  </h3>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                    Start a new session or select an active session to process returns
                  </p>
                  <div className="flex justify-center gap-3">
                    <button
                      onClick={() => setModalType("session")}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      Start New Session
                    </button>
                    {activeSessions.length > 0 && (
                      <button
                        onClick={() => setViewMode("sessions")}
                        className="inline-flex items-center gap-2 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 transition-colors"
                      >
                        <History className="w-4 h-4" />
                        View Active Sessions ({activeSessions.length})
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Recent Results */}
              {recentResults.length > 0 && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="px-4 py-3 border-b border-lsc-border dark:border-earth-700">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                      Recent Check-ins
                    </h3>
                  </div>
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {recentResults.map((result, idx) => (
                      <div
                        key={result.id || idx}
                        className={`p-4 flex items-center justify-between ${
                          result.status === "exception" || result.status === "not_found"
                            ? "bg-red-50/50 dark:bg-red-900/10"
                            : result.status === "hold_triggered"
                            ? "bg-blue-50/50 dark:bg-blue-900/10"
                            : result.status === "transit"
                            ? "bg-purple-50/50 dark:bg-purple-900/10"
                            : ""
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`p-1.5 rounded-full ${
                              result.status === "success"
                                ? "bg-green-100 dark:bg-green-900/30"
                                : result.status === "hold_triggered"
                                ? "bg-blue-100 dark:bg-blue-900/30"
                                : result.status === "transit"
                                ? "bg-purple-100 dark:bg-purple-900/30"
                                : "bg-red-100 dark:bg-red-900/30"
                            }`}
                          >
                            {result.status === "success" ? (
                              <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                            ) : result.status === "hold_triggered" ? (
                              <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            ) : result.status === "transit" ? (
                              <ArrowRight className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {result.item_title || result.barcode}
                            </p>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {result.barcode}
                              {result.item_author && ` by ${result.item_author}`}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                              result.status === "success"
                                ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                                : result.status === "hold_triggered"
                                ? "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
                                : result.status === "transit"
                                ? "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400"
                                : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                            }`}
                          >
                            {getResultStatusLabel(result.status)}
                          </span>
                          {result.hold_patron_name && (
                            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                              Hold for: {result.hold_patron_name}
                            </p>
                          )}
                          {result.destination_branch && (
                            <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                              To: {result.destination_branch}
                            </p>
                          )}
                          {result.exception_message && (
                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                              {result.exception_message}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {viewMode === "exceptions" && (
            // Exceptions View
            <>
              <div className="flex flex-wrap items-center gap-4">
                <select
                  value={exceptionFilter}
                  onChange={(e) => setExceptionFilter(e.target.value as ExceptionType | "all")}
                  className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                >
                  <option value="all">All Exception Types</option>
                  {EXCEPTION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                ) : exceptions.length === 0 ? (
                  <div className="p-8 text-center">
                    <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
                    <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                      No Pending Exceptions
                    </h3>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                      All check-in exceptions have been resolved
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {exceptions.map((exception) => (
                      <div
                        key={exception.id}
                        className="p-4 flex items-center justify-between hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                          </div>
                          <div>
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {exception.barcode}
                            </p>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {getExceptionTypeLabel(exception.exception_type)}
                            </p>
                            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                              {exception.message} | {formatDate(exception.created_at)}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedItem(exception)
                            setModalType("resolve")
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Resolve
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {viewMode === "statistics" && (
            // Statistics View
            <>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">From:</label>
                  <input
                    type="date"
                    value={statsDateRange.start}
                    onChange={(e) => setStatsDateRange((prev) => ({ ...prev, start: e.target.value }))}
                    className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">To:</label>
                  <input
                    type="date"
                    value={statsDateRange.end}
                    onChange={(e) => setStatsDateRange((prev) => ({ ...prev, end: e.target.value }))}
                    className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
                <button
                  onClick={fetchStatistics}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors"
                >
                  <BarChart3 className="w-4 h-4" />
                  Update
                </button>
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                </div>
              ) : statisticsSummary ? (
                <div className="space-y-6">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <TrendingUp className="w-4 h-4" />
                        <span className="text-xs uppercase">Total Check-ins</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {statisticsSummary.total_checkins.toLocaleString()}
                      </p>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                        Avg {statisticsSummary.avg_daily_checkins.toFixed(0)}/day
                      </p>
                    </div>
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Users className="w-4 h-4" />
                        <span className="text-xs uppercase">Holds Trapped</span>
                      </div>
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {statisticsSummary.holds_trapped_total.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <DollarSign className="w-4 h-4" />
                        <span className="text-xs uppercase">Fines Collected</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {formatCurrency(statisticsSummary.total_fines)}
                      </p>
                    </div>
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-xs uppercase">Exceptions</span>
                      </div>
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                        {statisticsSummary.exceptions_total.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Check-in Sources */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      Check-in Sources
                    </h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700 rounded-lg">
                        <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {statisticsSummary.staff_checkins_pct.toFixed(1)}%
                        </p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Staff</p>
                      </div>
                      <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700 rounded-lg">
                        <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {statisticsSummary.book_drop_checkins_pct.toFixed(1)}%
                        </p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Book Drop</p>
                      </div>
                      <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700 rounded-lg">
                        <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {statisticsSummary.self_service_checkins_pct.toFixed(1)}%
                        </p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Self-Service</p>
                      </div>
                    </div>
                  </div>

                  {/* Peak Info */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      Peak Activity
                    </h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                          Busiest Hour
                        </p>
                        <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {statisticsSummary.peak_hour}:00 - {statisticsSummary.peak_hour + 1}:00
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                          Busiest Day
                        </p>
                        <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][
                            statisticsSummary.peak_day_of_week
                          ]}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-8 text-center">
                  <BarChart3 className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                  <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                    No Statistics Available
                  </h3>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                    Select a date range and click Update to view statistics
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Book Drop Modal */}
      {modalType === "bookdrop" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                {isEditing ? "Edit Book Drop" : "New Book Drop"}
              </h3>
              <button
                onClick={() => {
                  setModalType(null)
                  resetBookDropForm()
                }}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={bookDropForm.name}
                    onChange={(e) => setBookDropForm({ ...bookDropForm, name: e.target.value })}
                    placeholder="e.g., Main Entrance Book Drop"
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={bookDropForm.code}
                    onChange={(e) => setBookDropForm({ ...bookDropForm, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., BD-MAIN"
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Branch Location <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={bookDropForm.branch_location}
                    onChange={(e) => setBookDropForm({ ...bookDropForm, branch_location: e.target.value })}
                    placeholder="e.g., Main Library"
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Physical Location
                  </label>
                  <input
                    type="text"
                    value={bookDropForm.physical_location || ""}
                    onChange={(e) => setBookDropForm({ ...bookDropForm, physical_location: e.target.value })}
                    placeholder="e.g., Outside main entrance"
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Description
                </label>
                <textarea
                  value={bookDropForm.description || ""}
                  onChange={(e) => setBookDropForm({ ...bookDropForm, description: e.target.value })}
                  placeholder="Optional description..."
                  rows={2}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
                />
              </div>

              {isEditing && (
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Status
                  </label>
                  <select
                    value={bookDropForm.status || "active"}
                    onChange={(e) => setBookDropForm({ ...bookDropForm, status: e.target.value as BookDropStatus })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    {BOOK_DROP_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Backdating Settings */}
              <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
                <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                  Backdating Configuration
                </h4>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Backdate Mode
                    </label>
                    <select
                      value={bookDropForm.backdate_mode}
                      onChange={(e) => setBookDropForm({ ...bookDropForm, backdate_mode: e.target.value as BackdateMode })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    >
                      {BACKDATE_MODES.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {bookDropForm.backdate_mode === "fixed_time" && (
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Fixed Time
                      </label>
                      <input
                        type="time"
                        value={bookDropForm.backdate_fixed_time || ""}
                        onChange={(e) => setBookDropForm({ ...bookDropForm, backdate_fixed_time: e.target.value })}
                        className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      />
                    </div>
                  )}

                  {bookDropForm.backdate_mode === "hours_back" && (
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Hours Back
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="72"
                        value={bookDropForm.backdate_hours || ""}
                        onChange={(e) => setBookDropForm({ ...bookDropForm, backdate_hours: parseInt(e.target.value) || undefined })}
                        className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      />
                    </div>
                  )}

                  {bookDropForm.backdate_mode === "days_back" && (
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Days Back
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="7"
                        value={bookDropForm.backdate_days || ""}
                        onChange={(e) => setBookDropForm({ ...bookDropForm, backdate_days: parseInt(e.target.value) || undefined })}
                        className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="exempt-fines"
                    checked={bookDropForm.exempt_overnight_fines}
                    onChange={(e) => setBookDropForm({ ...bookDropForm, exempt_overnight_fines: e.target.checked })}
                    className="rounded border-lsc-border dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
                  />
                  <label htmlFor="exempt-fines" className="text-sm text-lsc-dark dark:text-lsc-cream">
                    Exempt overnight fines for items returned to this book drop
                  </label>
                </div>
              </div>

              {/* Processing Hours */}
              <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
                <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                  Processing Hours (Optional)
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={bookDropForm.processing_start_time || ""}
                      onChange={(e) => setBookDropForm({ ...bookDropForm, processing_start_time: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={bookDropForm.processing_end_time || ""}
                      onChange={(e) => setBookDropForm({ ...bookDropForm, processing_end_time: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setModalType(null)
                  resetBookDropForm()
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveBookDrop}
                disabled={isSaving || !bookDropForm.name.trim() || !bookDropForm.code.trim() || !bookDropForm.branch_location.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
              >
                {isSaving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Save className="w-4 h-4" />
                {isEditing ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Modal */}
      {modalType === "session" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Start Check-in Session
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Branch Location <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={sessionForm.branch_location}
                  onChange={(e) => setSessionForm({ ...sessionForm, branch_location: e.target.value })}
                  placeholder="e.g., Main Library"
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Book Drop (Optional)
                </label>
                <select
                  value={sessionForm.book_drop_id || ""}
                  onChange={(e) => setSessionForm({ ...sessionForm, book_drop_id: e.target.value ? parseInt(e.target.value) : undefined })}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                >
                  <option value="">No book drop (manual check-in)</option>
                  {bookDrops.filter((d) => d.status === "active").map((drop) => (
                    <option key={drop.id} value={drop.id}>
                      {drop.name} ({drop.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Workstation ID (Optional)
                </label>
                <input
                  type="text"
                  value={sessionForm.workstation_id}
                  onChange={(e) => setSessionForm({ ...sessionForm, workstation_id: e.target.value })}
                  placeholder="e.g., CIRC-01"
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>

              {!sessionForm.book_drop_id && (
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Manual Backdate To (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={sessionForm.backdate_to}
                    onChange={(e) => setSessionForm({ ...sessionForm, backdate_to: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              )}
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => setModalType(null)}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleStartSession}
                disabled={isSaving || !sessionForm.branch_location.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
              >
                {isSaving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Play className="w-4 h-4" />
                Start Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resolve Exception Modal */}
      {modalType === "resolve" && selectedItem && "exception_type" in selectedItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Resolve Exception
              </h3>
              <button
                onClick={() => {
                  setModalType(null)
                  setSelectedItem(null)
                  setResolveAction("")
                }}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3">
                <p className="font-medium text-red-700 dark:text-red-400">
                  {getExceptionTypeLabel(selectedItem.exception_type)}
                </p>
                <p className="text-sm text-red-600 dark:text-red-300">
                  Barcode: {selectedItem.barcode}
                </p>
                <p className="text-sm text-red-600/80 dark:text-red-300/80 mt-1">
                  {selectedItem.message}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Action Taken <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={resolveAction}
                  onChange={(e) => setResolveAction(e.target.value)}
                  placeholder="Describe how this exception was resolved..."
                  rows={3}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
                />
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setModalType(null)
                  setSelectedItem(null)
                  setResolveAction("")
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleResolveException}
                disabled={isSaving || !resolveAction.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
              >
                {isSaving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <CheckCircle className="w-4 h-4" />
                Resolve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && deletingItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Delete Book Drop
              </h3>
            </div>
            <div className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-lsc-dark dark:text-lsc-cream">
                    Are you sure you want to delete "{deletingItem.name}"?
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    This will fail if there are active sessions. This action cannot be undone.
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false)
                  setDeletingItem(null)
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteBookDrop}
                disabled={isDeleting}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
