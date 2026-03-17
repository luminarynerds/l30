import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  listTerminals,
  createTerminal,
  updateTerminal,
  deleteTerminal,
  listTransactions,
  getTerminalStats,
  getTransactionStats,
  getCommandLabel,
  getTerminalStatusInfo,
  SIP2_COMMANDS,
  SIP2Terminal,
  SIP2Transaction,
  TerminalStats,
  TransactionStats,
} from "../api/sip2-api"
import {
  Monitor,
  Plus,
  Loader2,
  Search,
  Edit3,
  Trash2,
  X,
  Save,
  RefreshCw,
  Power,
  PowerOff,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Filter,
  Activity,
  Settings,
  Wifi,
  WifiOff,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

type ViewMode = "terminals" | "transactions"
type ModalType = "terminal" | "detail" | null

export default function StaffSIP2Page(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>("terminals")
  const [isLoading, setIsLoading] = useState(true)

  // Stats state
  const [terminalStats, setTerminalStats] = useState<TerminalStats | null>(null)
  const [transactionStats, setTransactionStats] = useState<TransactionStats | null>(null)

  // Terminals state
  const [terminals, setTerminals] = useState<SIP2Terminal[]>([])
  const [terminalSearch, setTerminalSearch] = useState("")
  const [terminalFilter, setTerminalFilter] = useState<"all" | "active" | "inactive">("all")
  const [terminalPage, setTerminalPage] = useState(1)
  const [terminalTotal, setTerminalTotal] = useState(0)

  // Transactions state
  const [transactions, setTransactions] = useState<SIP2Transaction[]>([])
  const [transactionPage, setTransactionPage] = useState(1)
  const [transactionTotal, setTransactionTotal] = useState(0)
  const [transactionFilters, setTransactionFilters] = useState({
    terminal_id: "",
    command: "",
    success: "" as "" | "true" | "false",
  })

  // Modal state
  const [modalType, setModalType] = useState<ModalType>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [selectedTerminal, setSelectedTerminal] = useState<SIP2Terminal | null>(null)

  // Terminal form
  const [terminalForm, setTerminalForm] = useState({
    terminal_id: "",
    name: "",
    description: "",
    location: "",
    institution_id: "",
    password: "",
    is_active: true,
    allow_checkout: true,
    allow_checkin: true,
    allow_renewal: true,
    allow_patron_info: true,
  })

  // Delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingTerminal, setDeletingTerminal] = useState<SIP2Terminal | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const pageSize = 20

  // Auth check
  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Fetch stats
  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const [tStats, txStats] = await Promise.all([
        getTerminalStats(token),
        getTransactionStats(token, { days: 7 }),
      ])
      setTerminalStats(tStats)
      setTransactionStats(txStats)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  // Fetch terminals
  const fetchTerminals = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const isActive = terminalFilter === "all" ? undefined : terminalFilter === "active"
      const response = await listTerminals(token, {
        page: terminalPage,
        limit: pageSize,
        ...(terminalSearch ? { search: terminalSearch } : {}),
        is_active: isActive,
      })
      setTerminals(response.terminals)
      setTerminalTotal(response.total)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to load terminals")
    } finally {
      setIsLoading(false)
    }
  }, [token, terminalPage, terminalSearch, terminalFilter])

  // Fetch transactions
  const fetchTransactions = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await listTransactions(token, {
        page: transactionPage,
        limit: pageSize,
        ...(transactionFilters.terminal_id ? { terminal_id: transactionFilters.terminal_id } : {}),
        ...(transactionFilters.command ? { command: transactionFilters.command } : {}),
        success: transactionFilters.success === "" ? undefined : transactionFilters.success === "true",
      })
      setTransactions(response.transactions)
      setTransactionTotal(response.total)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to load transactions")
    } finally {
      setIsLoading(false)
    }
  }, [token, transactionPage, transactionFilters])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchStats()
    }
  }, [token, isAuthenticated, fetchStats])

  useEffect(() => {
    if (token && isAuthenticated) {
      if (viewMode === "terminals") {
        fetchTerminals()
      } else {
        fetchTransactions()
      }
    }
  }, [token, isAuthenticated, viewMode, fetchTerminals, fetchTransactions])

  // Terminal handlers
  const handleSaveTerminal = async () => {
    if (!token || !terminalForm.terminal_id.trim() || !terminalForm.name.trim()) {
      toast.error(t('staffSIP2.terminalIdAndNameAre'))
      return
    }
    setIsSaving(true)
    try {
      if (isEditing && selectedTerminal) {
        await updateTerminal(token, selectedTerminal.terminal_id, {
          name: terminalForm.name.trim(),
          description: terminalForm.description.trim() || undefined,
          location: terminalForm.location.trim() || undefined,
          institution_id: terminalForm.institution_id.trim() || undefined,
          password: terminalForm.password.trim() || undefined,
          is_active: terminalForm.is_active,
          allow_checkout: terminalForm.allow_checkout,
          allow_checkin: terminalForm.allow_checkin,
          allow_renewal: terminalForm.allow_renewal,
          allow_patron_info: terminalForm.allow_patron_info,
        })
        toast.success("Terminal updated successfully")
      } else {
        await createTerminal(token, {
          terminal_id: terminalForm.terminal_id.trim(),
          name: terminalForm.name.trim(),
          description: terminalForm.description.trim() || undefined,
          location: terminalForm.location.trim() || undefined,
          institution_id: terminalForm.institution_id.trim() || undefined,
          password: terminalForm.password.trim() || undefined,
          is_active: terminalForm.is_active,
          allow_checkout: terminalForm.allow_checkout,
          allow_checkin: terminalForm.allow_checkin,
          allow_renewal: terminalForm.allow_renewal,
          allow_patron_info: terminalForm.allow_patron_info,
        })
        toast.success("Terminal created successfully")
      }
      setModalType(null)
      resetTerminalForm()
      fetchTerminals()
      fetchStats()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to save terminal")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteTerminal = async () => {
    if (!token || !deletingTerminal) return
    setIsDeleting(true)
    try {
      await deleteTerminal(token, deletingTerminal.terminal_id)
      toast.success("Terminal deleted successfully")
      setShowDeleteConfirm(false)
      setDeletingTerminal(null)
      fetchTerminals()
      fetchStats()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to delete terminal")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleToggleActive = async (terminal: SIP2Terminal) => {
    if (!token) return
    try {
      await updateTerminal(token, terminal.terminal_id, { is_active: !terminal.is_active })
      toast.success(terminal.is_active ? "Terminal deactivated" : "Terminal activated")
      fetchTerminals()
      fetchStats()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to update terminal")
    }
  }

  const resetTerminalForm = () => {
    setTerminalForm({
      terminal_id: "",
      name: "",
      description: "",
      location: "",
      institution_id: "",
      password: "",
      is_active: true,
      allow_checkout: true,
      allow_checkin: true,
      allow_renewal: true,
      allow_patron_info: true,
    })
    setIsEditing(false)
    setSelectedTerminal(null)
  }

  const openEditTerminal = (terminal: SIP2Terminal) => {
    setTerminalForm({
      terminal_id: terminal.terminal_id,
      name: terminal.name,
      description: terminal.description || "",
      location: terminal.location || "",
      institution_id: terminal.institution_id || "",
      password: "",
      is_active: terminal.is_active,
      allow_checkout: terminal.allow_checkout,
      allow_checkin: terminal.allow_checkin,
      allow_renewal: terminal.allow_renewal,
      allow_patron_info: terminal.allow_patron_info,
    })
    setSelectedTerminal(terminal)
    setIsEditing(true)
    setModalType("terminal")
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Never"
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
  }

  const terminalTotalPages = Math.ceil(terminalTotal / pageSize)
  const transactionTotalPages = Math.ceil(transactionTotal / pageSize)

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    )
  }

  if (!user || user.role === "PATRON") {
    return <></>
  }

  return (
    <StaffLayout title="SIP2 Terminal Management">
      <div>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                SIP2 Terminal Management
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Manage self-checkout terminals and view transaction logs
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  fetchStats()
                  if (viewMode === "terminals") fetchTerminals()
                  else fetchTransactions()
                }}
                className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              {viewMode === "terminals" && (
                <button
                  onClick={() => {
                    resetTerminalForm()
                    setModalType("terminal")
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  New Terminal
                </button>
              )}
            </div>
          </div>

          {/* Stats cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                <Monitor className="w-4 h-4" />
                <span className="text-xs uppercase">Total Terminals</span>
              </div>
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                {terminalStats?.total_terminals ?? "-"}
              </p>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                <Wifi className="w-4 h-4" />
                <span className="text-xs uppercase">Online Today</span>
              </div>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {terminalStats?.terminals_online_today ?? "-"}
              </p>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                <Activity className="w-4 h-4" />
                <span className="text-xs uppercase">Transactions (7d)</span>
              </div>
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                {transactionStats?.total_transactions ?? "-"}
              </p>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                <CheckCircle className="w-4 h-4" />
                <span className="text-xs uppercase">Success Rate</span>
              </div>
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                {transactionStats && transactionStats.total_transactions > 0
                  ? `${((transactionStats.successful_transactions / transactionStats.total_transactions) * 100).toFixed(1)}%`
                  : "-"}
              </p>
            </div>
          </div>

          {/* View toggle */}
          <div className="flex items-center gap-2 p-1 bg-brand-cream dark:bg-earth-800 rounded-xl w-fit">
            <button
              onClick={() => setViewMode("terminals")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                viewMode === "terminals"
                  ? "bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream shadow-sm"
                  : "text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
              }`}
            >
              <Monitor className="w-4 h-4" />
              Terminals
            </button>
            <button
              onClick={() => setViewMode("transactions")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                viewMode === "transactions"
                  ? "bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream shadow-sm"
                  : "text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
              }`}
            >
              <Activity className="w-4 h-4" />
              Transactions
            </button>
          </div>

          {/* Content */}
          {viewMode === "terminals" ? (
            // Terminals view
            <>
              {/* Filters */}
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-[200px] max-w-md relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70" />
                  <input
                    type="text"
                    placeholder="Search terminals..."
                    aria-label="Search terminals"
                    value={terminalSearch}
                    onChange={(e) => setTerminalSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  />
                </div>
                <select
                  value={terminalFilter}
                  onChange={(e) => setTerminalFilter(e.target.value as "all" | "active" | "inactive")}
                  className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                >
                  <option value="all">All Terminals</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Inactive Only</option>
                </select>
              </div>

              {/* Terminals list */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
                  </div>
                ) : terminals.length === 0 ? (
                  <div className="p-8 text-center">
                    <Monitor className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                    <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                      No Terminals Found
                    </h3>
                    <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                      Add your first SIP2 self-checkout terminal
                    </p>
                    <button
                      onClick={() => {
                        resetTerminalForm()
                        setModalType("terminal")
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Add Terminal
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-brand-border dark:divide-earth-700">
                    {terminals.map((terminal) => {
                      const statusInfo = getTerminalStatusInfo(terminal)
                      return (
                        <div
                          key={terminal.id}
                          className="p-4 flex items-center justify-between hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${
                              statusInfo.status === "online"
                                ? "bg-green-100 dark:bg-green-900/30"
                                : statusInfo.status === "offline"
                                ? "bg-red-100 dark:bg-red-900/30"
                                : "bg-earth-100 dark:bg-earth-700"
                            }`}>
                              {statusInfo.status === "online" ? (
                                <Wifi className="w-5 h-5 text-green-600 dark:text-green-400" />
                              ) : statusInfo.status === "offline" ? (
                                <WifiOff className="w-5 h-5 text-red-600 dark:text-red-400" />
                              ) : (
                                <PowerOff className="w-5 h-5 text-earth-600 dark:text-earth-300" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-medium text-brand-dark dark:text-brand-cream">
                                  {terminal.name}
                                </h3>
                                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                  statusInfo.status === "online"
                                    ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                                    : statusInfo.status === "offline"
                                    ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                                    : "bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300"
                                }`}>
                                  {statusInfo.label}
                                </span>
                              </div>
                              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                                ID: {terminal.terminal_id}
                                {terminal.location && ` • ${terminal.location}`}
                              </p>
                              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                                Last seen: {formatDate(terminal.last_seen_at)}
                                {terminal.last_ip && ` from ${terminal.last_ip}`}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleActive(terminal)}
                              className={`p-2 rounded-lg transition-colors ${
                                terminal.is_active
                                  ? "text-green-600 dark:text-green-400 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20"
                                  : "text-earth-500 dark:text-earth-300 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700"
                              }`}
                              title={terminal.is_active ? "Deactivate" : "Activate"}
                            >
                              {terminal.is_active ? <Power className="w-4 h-4" /> : <PowerOff className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => openEditTerminal(terminal)}
                              className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors"
                              title="Edit terminal"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setDeletingTerminal(terminal)
                                setShowDeleteConfirm(true)
                              }}
                              className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-red-600 dark:hover:text-red-400 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors"
                              title="Delete terminal"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Pagination */}
                {terminalTotalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-brand-border dark:border-earth-700">
                    <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      Page {terminalPage} of {terminalTotalPages}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setTerminalPage(Math.max(1, terminalPage - 1))}
                        disabled={terminalPage === 1}
                        className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => setTerminalPage(Math.min(terminalTotalPages, terminalPage + 1))}
                        disabled={terminalPage === terminalTotalPages}
                        className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            // Transactions view
            <>
              {/* Filters */}
              <div className="flex flex-wrap items-center gap-4">
                <select
                  value={transactionFilters.terminal_id}
                  onChange={(e) => setTransactionFilters({ ...transactionFilters, terminal_id: e.target.value })}
                  className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                >
                  <option value="">All Terminals</option>
                  {terminals.map((t) => (
                    <option key={t.terminal_id} value={t.terminal_id}>{t.name}</option>
                  ))}
                </select>
                <select
                  value={transactionFilters.command}
                  onChange={(e) => setTransactionFilters({ ...transactionFilters, command: e.target.value })}
                  className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                >
                  <option value="">All Commands</option>
                  {SIP2_COMMANDS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
                <select
                  value={transactionFilters.success}
                  onChange={(e) => setTransactionFilters({ ...transactionFilters, success: e.target.value as "" | "true" | "false" })}
                  className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                >
                  <option value="">All Results</option>
                  <option value="true">Successful</option>
                  <option value="false">Failed</option>
                </select>
              </div>

              {/* Transactions table */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="p-8 text-center">
                    <Activity className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                    <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                      No Transactions Found
                    </h3>
                    <p className="text-brand-dark/70 dark:text-brand-cream/80">
                      No SIP2 transactions match your filters.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-brand-cream dark:bg-earth-700">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                            Time
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                            Terminal
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                            Command
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                            Patron / Item
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                            Time (ms)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {transactions.map((tx) => (
                          <tr
                            key={tx.id}
                            className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20 transition-colors"
                          >
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-brand-dark dark:text-brand-cream">
                              {formatDate(tx.created_at)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-brand-dark dark:text-brand-cream">
                              {tx.terminal_id || "-"}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="px-2 py-1 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light">
                                {getCommandLabel(tx.command)}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-brand-dark/70 dark:text-brand-cream/70">
                              {tx.patron_id && <span>Patron: {tx.patron_id}</span>}
                              {tx.patron_id && tx.item_id && " • "}
                              {tx.item_id && <span>Item: {tx.item_id}</span>}
                              {!tx.patron_id && !tx.item_id && "-"}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {tx.success ? (
                                <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                                  <CheckCircle className="w-4 h-4" />
                                  Success
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                                  <XCircle className="w-4 h-4" />
                                  Failed
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-brand-dark/70 dark:text-brand-cream/70">
                              {tx.processing_time_ms ?? "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination */}
                {transactionTotalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-brand-border dark:border-earth-700">
                    <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      Page {transactionPage} of {transactionTotalPages}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setTransactionPage(Math.max(1, transactionPage - 1))}
                        disabled={transactionPage === 1}
                        className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => setTransactionPage(Math.min(transactionTotalPages, transactionPage + 1))}
                        disabled={transactionPage === transactionTotalPages}
                        className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
      </div>
            </>
          )}

      {/* Terminal Modal */}
      {modalType === "terminal" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-lg w-full max-h-[90vh] overflow-auto">
            <div className="p-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                {isEditing ? "Edit Terminal" : "Create Terminal"}
              </h3>
              <button
                onClick={() => {
                  setModalType(null)
                  resetTerminalForm()
                }}
                className="p-1 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Terminal ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={terminalForm.terminal_id}
                    onChange={(e) => setTerminalForm({ ...terminalForm, terminal_id: e.target.value })}
                    disabled={isEditing}
                    placeholder="e.g., SC-001"
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={terminalForm.name}
                    onChange={(e) => setTerminalForm({ ...terminalForm, name: e.target.value })}
                    placeholder="e.g., Main Entrance Checkout"
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={terminalForm.description}
                  onChange={(e) => setTerminalForm({ ...terminalForm, description: e.target.value })}
                  placeholder="Optional description..."
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={terminalForm.location}
                    onChange={(e) => setTerminalForm({ ...terminalForm, location: e.target.value })}
                    placeholder="e.g., First Floor"
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Institution ID
                  </label>
                  <input
                    type="text"
                    value={terminalForm.institution_id}
                    onChange={(e) => setTerminalForm({ ...terminalForm, institution_id: e.target.value })}
                    placeholder="Optional"
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Password {!isEditing && "(for SIP2 authentication)"}
                </label>
                <input
                  type="password"
                  value={terminalForm.password}
                  onChange={(e) => setTerminalForm({ ...terminalForm, password: e.target.value })}
                  placeholder={isEditing ? "Leave blank to keep current" : "Set a password"}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                />
              </div>

              <div className="border-t border-brand-border dark:border-earth-700 pt-4">
                <h4 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-3">
                  Permissions
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 text-sm text-brand-dark dark:text-brand-cream">
                    <input
                      type="checkbox"
                      checked={terminalForm.allow_checkout}
                      onChange={(e) => setTerminalForm({ ...terminalForm, allow_checkout: e.target.checked })}
                      className="rounded border-brand-border dark:border-earth-700 text-brand-accent focus:ring-brand-accent"
                    />
                    Allow Checkout
                  </label>
                  <label className="flex items-center gap-2 text-sm text-brand-dark dark:text-brand-cream">
                    <input
                      type="checkbox"
                      checked={terminalForm.allow_checkin}
                      onChange={(e) => setTerminalForm({ ...terminalForm, allow_checkin: e.target.checked })}
                      className="rounded border-brand-border dark:border-earth-700 text-brand-accent focus:ring-brand-accent"
                    />
                    Allow Checkin
                  </label>
                  <label className="flex items-center gap-2 text-sm text-brand-dark dark:text-brand-cream">
                    <input
                      type="checkbox"
                      checked={terminalForm.allow_renewal}
                      onChange={(e) => setTerminalForm({ ...terminalForm, allow_renewal: e.target.checked })}
                      className="rounded border-brand-border dark:border-earth-700 text-brand-accent focus:ring-brand-accent"
                    />
                    Allow Renewal
                  </label>
                  <label className="flex items-center gap-2 text-sm text-brand-dark dark:text-brand-cream">
                    <input
                      type="checkbox"
                      checked={terminalForm.allow_patron_info}
                      onChange={(e) => setTerminalForm({ ...terminalForm, allow_patron_info: e.target.checked })}
                      className="rounded border-brand-border dark:border-earth-700 text-brand-accent focus:ring-brand-accent"
                    />
                    Allow Patron Info
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="terminal-active"
                  checked={terminalForm.is_active}
                  onChange={(e) => setTerminalForm({ ...terminalForm, is_active: e.target.checked })}
                  className="rounded border-brand-border dark:border-earth-700 text-brand-accent focus:ring-brand-accent"
                />
                <label htmlFor="terminal-active" className="text-sm text-brand-dark dark:text-brand-cream">
                  Terminal is active
                </label>
              </div>
            </div>
            <div className="p-4 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setModalType(null)
                  resetTerminalForm()
                }}
                className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTerminal}
                disabled={isSaving || !terminalForm.terminal_id.trim() || !terminalForm.name.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors disabled:opacity-50"
              >
                {isSaving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Save className="w-4 h-4" />
                {isEditing ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && deletingTerminal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-brand-border dark:border-earth-700">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                Delete Terminal
              </h3>
            </div>
            <div className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-brand-dark dark:text-brand-cream">
                    Are you sure you want to delete "{deletingTerminal.name}"?
                  </p>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                    This will not delete transaction history. This action cannot be undone.
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false)
                  setDeletingTerminal(null)
                }}
                className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteTerminal}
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
    </StaffLayout>
  )
}
