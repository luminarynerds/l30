import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE as API_ROOT } from '@/api/types';
import {
  Loader2, Radio, Tag, ShoppingCart, RotateCcw, Shield, Search, Plus,
  AlertTriangle, CheckCircle, XCircle, Wifi, WifiOff, Settings, Play,
  Square, BookOpen, MapPin, Package, RefreshCw, X, Check, Zap, PlugZap,
  Unplug, RefreshCcw
} from "lucide-react"
import toast from "react-hot-toast"
import { useReconnectingWebSocket, type WebSocketMessage, type ConnectionState } from "../hooks/useReconnectingWebSocket"
import { useTranslation } from '@/i18n'

const API_BASE = `${API_ROOT}/rfid`

// Types
interface RFIDReader {
  id: number
  name: string
  serial_number: string
  location: string | null
  reader_type: string
  protocol: string
  ip_address: string | null
  port: number | null
  status: string
  last_heartbeat: string | null
  is_active: boolean
}

interface RFIDTag {
  id: number
  tag_id: string
  item_barcode: string
  security_bit: boolean
  tag_type: string | null
  last_read_at: string | null
  read_count: number
  is_active: boolean
  item_title?: string
  item_author?: string
}

interface RFIDSession {
  id: number
  session_type: string
  reader_id: number
  tags_scanned: number
  tags_processed: number
  tags_failed: number
  is_active: boolean
  started_at: string
  reader_name?: string
  operator_name?: string
}

interface SecurityAlert {
  id: number
  reader_id: number
  alert_type: string
  tag_id: string | null
  item_barcode: string | null
  item_title: string | null
  is_resolved: boolean
  created_at: string
  reader_name?: string
  reader_location?: string
}

interface DashboardStats {
  total_readers: number
  readers_online: number
  readers_offline: number
  readers_error: number
  total_tags: number
  active_tags: number
  total_sessions_today: number
  items_processed_today: number
  security_alerts_today: number
  unresolved_alerts: number
  recent_sessions: RFIDSession[]
  recent_alerts: SecurityAlert[]
}

interface BatchResult {
  tag_id: string
  item_barcode: string | null
  item_title: string | null
  success: boolean
  message: string
  checkout_id?: number
  due_date?: string
  was_overdue?: boolean
  fine_amount?: number
  next_hold_patron?: string
}

// WebSocket event types
interface RFIDScanEvent {
  event_type: "scan"
  session_id: number
  tag_id: string
  item_barcode: string | null
  item_title: string | null
  is_registered: boolean
  is_misplaced: boolean
  expected_location: string | null
  found_at_location: string | null
  signal_strength: number | null
  timestamp: string
}

interface SecurityAlertEvent {
  event_type: "security_alert"
  alert_id: number
  reader_id: number
  reader_name: string | null
  reader_location: string | null
  alert_type: string
  tag_id: string | null
  item_barcode: string | null
  item_title: string | null
  timestamp: string
}

interface SessionStatusEvent {
  event_type: "session_status"
  session_id: number
  status: string
  tags_scanned: number
  tags_processed: number
  tags_failed: number
  timestamp: string
}

interface ReaderStatusEvent {
  event_type: "reader_status"
  reader_id: number
  reader_name: string
  status: string
  last_error: string | null
  timestamp: string
}

interface BatchProgressEvent {
  event_type: "batch_progress"
  session_id: number
  operation: string
  total_items: number
  processed: number
  successful: number
  failed: number
  current_item: Record<string, unknown> | null
  timestamp: string
}

type RFIDWebSocketEvent = RFIDScanEvent | SecurityAlertEvent | SessionStatusEvent | ReaderStatusEvent | BatchProgressEvent

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: Radio },
  { id: "checkout", label: "Batch Checkout", icon: ShoppingCart },
  { id: "checkin", label: "Batch Checkin", icon: RotateCcw },
  { id: "tags", label: "Tags", icon: Tag },
  { id: "security", label: "Security", icon: Shield },
  { id: "readers", label: "Readers", icon: Settings },
]

const READER_TYPES = ["circulation_desk", "self_checkout", "security_gate", "handheld", "shelf_reader", "book_drop"]
const READER_TYPE_LABELS: Record<string, string> = {
  circulation_desk: "Circulation Desk",
  self_checkout: "Self-Checkout",
  security_gate: "Security Gate",
  handheld: "Handheld Scanner",
  shelf_reader: "Shelf Reader",
  book_drop: "Book Drop",
}
const STATUS_COLORS: Record<string, string> = {
  online: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
  offline: "bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200",
  error: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
  maintenance: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300",
}

const CONNECTION_STATUS_CONFIG: Record<ConnectionState, { color: string; bgColor: string; icon: typeof Wifi; label: string }> = {
  connecting: { color: "text-yellow-600", bgColor: "bg-yellow-100 dark:bg-yellow-900/30", icon: PlugZap, label: "Connecting..." },
  connected: { color: "text-green-600", bgColor: "bg-green-100 dark:bg-green-900/30", icon: Wifi, label: "Connected" },
  disconnected: { color: "text-earth-600 dark:text-earth-300", bgColor: "bg-earth-100 dark:bg-earth-700", icon: WifiOff, label: "Disconnected" },
  reconnecting: { color: "text-orange-600", bgColor: "bg-orange-100 dark:bg-orange-900/30", icon: RefreshCcw, label: "Reconnecting" },
}

function getWebSocketUrl(): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
  const host = window.location.host
  return `${protocol}//${host}${API_BASE}/rfid/ws`
}

async function apiFetch<T>(token: string, endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(API_BASE + endpoint, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, ...options.headers },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }))
    throw new Error(err.detail || "Request failed")
  }
  return res.json()
}

export default function StaffRFIDPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("dashboard")
  const [isLoading, setIsLoading] = useState(false)

  // Dashboard state
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null)

  // Readers state
  const [readers, setReaders] = useState<RFIDReader[]>([])
  const [showReaderForm, setShowReaderForm] = useState(false)
  const [readerForm, setReaderForm] = useState({
    name: "", serial_number: "", location: "", reader_type: "circulation_desk",
    protocol: "sip2", ip_address: "", port: 0
  })

  // Tags state
  const [tags, setTags] = useState<RFIDTag[]>([])
  const [showProgramForm, setShowProgramForm] = useState(false)
  const [programForm, setProgramForm] = useState({ item_barcode: "", reader_id: 0 })

  // Batch checkout state
  const [selectedReader, setSelectedReader] = useState<number>(0)
  const [patronId, setPatronId] = useState<string>("")
  const [tagInput, setTagInput] = useState("")
  const [scannedTags, setScannedTags] = useState<string[]>([])
  const [checkoutResults, setCheckoutResults] = useState<BatchResult[]>([])
  const [checkinResults, setCheckinResults] = useState<BatchResult[]>([])

  // Security state
  const [alerts, setAlerts] = useState<SecurityAlert[]>([])
  const [showResolveModal, setShowResolveModal] = useState<number | null>(null)
  const [resolveNotes, setResolveNotes] = useState("")

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const loadDashboard = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const data = await apiFetch<DashboardStats>(token, "/dashboard")
      setDashboardStats(data)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load dashboard")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  const loadReaders = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const data = await apiFetch<{ items: RFIDReader[] }>(token, "/readers")
      setReaders(data.items)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  const loadTags = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const data = await apiFetch<{ items: RFIDTag[] }>(token, "/tags")
      setTags(data.items)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  const loadAlerts = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const data = await apiFetch<{ items: SecurityAlert[] }>(token, "/security/alerts?is_resolved=false")
      setAlerts(data.items)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  // WebSocket message handler - defined after load functions to access them
  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    const event = message as unknown as RFIDWebSocketEvent

    switch (event.event_type) {
      case "scan":
        // A tag was scanned - could update dashboard stats or show notification
        if (activeTab === "dashboard") {
          loadDashboard()
        }
        toast.success(`Tag scanned: ${event.item_title || event.tag_id}`, { duration: 4000 })
        break

      case "security_alert":
        // Security alert triggered - update alerts and show toast
        toast.error(`Security Alert: ${event.alert_type.replace(/_/g, " ")} at ${event.reader_location || "Unknown"}`, { duration: 5000 })
        if (activeTab === "security") {
          loadAlerts()
        }
        if (activeTab === "dashboard") {
          loadDashboard()
        }
        break

      case "session_status":
        // Session status changed - update dashboard
        if (activeTab === "dashboard") {
          loadDashboard()
        }
        break

      case "reader_status":
        // Reader came online/offline - update readers list and dashboard
        if (event.status === "offline") {
          toast.error(`Reader offline: ${event.reader_name}`, { duration: 5000 })
        } else if (event.status === "online") {
          toast.success(`Reader online: ${event.reader_name}`, { duration: 5000 })
        }
        if (activeTab === "readers") {
          loadReaders()
        }
        if (activeTab === "dashboard") {
          loadDashboard()
        }
        break

      case "batch_progress":
        // Batch operation progress - could update a progress bar in the future
        break

      default:
        // Unknown event type - ignore silently
        break
    }
  }, [activeTab, loadDashboard, loadAlerts, loadReaders])

  // WebSocket connection - subscribes to all events for dashboard monitoring
  const {
    connectionState,
    reconnectAttempts,
    reconnect,
    isConnected,
    lastError: wsError,
  } = useReconnectingWebSocket({
    url: getWebSocketUrl(),
    enabled: isAuthenticated && user?.role !== "PATRON",
    subscriptions: ["all"],
    onMessage: handleWebSocketMessage,
    onStateChange: () => {
      // Connection state changes are reflected in the UI via connectionState
    },
    initialReconnectDelay: 1000,
    maxReconnectDelay: 30000,
    pingInterval: 30000,
    pongTimeout: 5000,
  })

  useEffect(() => {
    if (token && isAuthenticated && user?.role !== "PATRON") {
      if (activeTab === "dashboard") loadDashboard()
      else if (activeTab === "readers") loadReaders()
      else if (activeTab === "tags") loadTags()
      else if (activeTab === "security") loadAlerts()
      else if (activeTab === "checkout" || activeTab === "checkin") loadReaders()
    }
  }, [token, isAuthenticated, user, activeTab, loadDashboard, loadReaders, loadTags, loadAlerts])

  const handleCreateReader = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    try {
      await apiFetch(token, "/readers", { method: "POST", body: JSON.stringify(readerForm) })
      toast.success("Reader registered")
      setShowReaderForm(false)
      setReaderForm({ name: "", serial_number: "", location: "", reader_type: "circulation_desk", protocol: "sip2", ip_address: "", port: 0 })
      loadReaders()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleProgramTag = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    try {
      const result = await apiFetch<{ success: boolean; message: string; tag_id?: string }>(
        token, "/tags/program",
        { method: "POST", body: JSON.stringify({ ...programForm, include_item_data: true }) }
      )
      if (result.success) {
        toast.success(result.message)
        setShowProgramForm(false)
        setProgramForm({ item_barcode: "", reader_id: 0 })
        loadTags()
      } else {
        toast.error(result.message)
      }
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleAddTag = () => {
    if (!tagInput.trim()) return
    const newTag = tagInput.trim().toUpperCase()
    if (!scannedTags.includes(newTag)) {
      setScannedTags([...scannedTags, newTag])
    }
    setTagInput("")
  }

  const handleRemoveTag = (tag: string) => {
    setScannedTags(scannedTags.filter(t => t !== tag))
  }

  const handleBatchCheckout = async () => {
    if (!token || !selectedReader || !patronId || scannedTags.length === 0) {
      toast.error(t('staffRFID.pleaseSelectAReaderEnter'))
      return
    }
    setIsLoading(true)
    try {
      const result = await apiFetch<{ results: BatchResult[] }>(token, "/batch-checkout", {
        method: "POST",
        body: JSON.stringify({ reader_id: selectedReader, patron_id: parseInt(patronId), tag_ids: scannedTags })
      })
      setCheckoutResults(result.results)
      toast.success(`Checkout complete: ${result.results.filter(r => r.success).length}/${result.results.length} successful`)
      setScannedTags([])
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Checkout failed")
    } finally {
      setIsLoading(false)
    }
  }

  const handleBatchCheckin = async () => {
    if (!token || !selectedReader || scannedTags.length === 0) {
      toast.error(t('staffRFID.pleaseSelectAReaderAnd'))
      return
    }
    setIsLoading(true)
    try {
      const result = await apiFetch<{ results: BatchResult[] }>(token, "/batch-checkin", {
        method: "POST",
        body: JSON.stringify({ reader_id: selectedReader, tag_ids: scannedTags })
      })
      setCheckinResults(result.results)
      toast.success(`Checkin complete: ${result.results.filter(r => r.success).length}/${result.results.length} successful`)
      setScannedTags([])
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Checkin failed")
    } finally {
      setIsLoading(false)
    }
  }

  const handleResolveAlert = async () => {
    if (!token || !showResolveModal || !resolveNotes.trim()) return
    try {
      await apiFetch(token, `/security/alerts/${showResolveModal}/resolve`, {
        method: "POST",
        body: JSON.stringify({ resolution_notes: resolveNotes })
      })
      toast.success("Alert resolved")
      setShowResolveModal(null)
      setResolveNotes("")
      loadAlerts()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const toggleTagSecurity = async (tagId: string, currentBit: boolean) => {
    if (!token) return
    try {
      await apiFetch(token, `/tags/${tagId}/security?security_bit=${!currentBit}`, { method: "POST" })
      toast.success(currentBit ? "Tag desensitized" : "Tag secured")
      loadTags()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  if (authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div>
  if (!user || user.role === "PATRON") return <></>

  return (
    <StaffLayout title="RFID Operations">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream flex items-center gap-3">
                <Radio className="w-7 h-7 text-brand-accent" />
                RFID Operations
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('staffRFID.manageRfidReadersTagsAnd')}</p>
            </div>

            {/* WebSocket Connection Status Indicator */}
            <div className="flex items-center gap-3">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${CONNECTION_STATUS_CONFIG[connectionState].bgColor}`}>
                {(() => {
                  const StatusIcon = CONNECTION_STATUS_CONFIG[connectionState].icon
                  return (
                    <StatusIcon
                      className={`w-4 h-4 ${CONNECTION_STATUS_CONFIG[connectionState].color} ${connectionState === "reconnecting" || connectionState === "connecting" ? "motion-safe:animate-spin" : ""}`}
                    />
                  )
                })()}
                <span className={`text-sm font-medium ${CONNECTION_STATUS_CONFIG[connectionState].color}`}>
                  {CONNECTION_STATUS_CONFIG[connectionState].label}
                  {connectionState === "reconnecting" && reconnectAttempts > 0 && (
                    <span className="ml-1">({reconnectAttempts})</span>
                  )}
                </span>
              </div>

              {/* Manual Reconnect Button - shown when disconnected or reconnecting */}
              {(connectionState === "disconnected" || connectionState === "reconnecting") && (
                <button
                  onClick={reconnect}
                  className="flex items-center gap-2 px-3 py-1.5 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-full text-sm font-medium transition-colors"
                  title={t('staffRFID.reconnectToRealTimeUpdates')}
                >
                  <RefreshCcw className="w-4 h-4" />
                  Reconnect
                </button>
              )}

              {/* Connection error indicator */}
              {wsError && connectionState === "disconnected" && (
                <div className="flex items-center gap-1 text-xs text-red-600" title={wsError}>
                  <AlertTriangle className="w-3 h-3" />
                  <span className="hidden sm:inline max-w-32 truncate">{wsError}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-2 border-b border-brand-border dark:border-earth-700 overflow-x-auto">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setCheckoutResults([]); setCheckinResults([]); }}
                className={"flex items-center gap-2 px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap " +
                  (activeTab === tab.id ? "border-earth-600 text-brand-accent" : "border-transparent text-brand-dark/70 dark:text-brand-cream/70")}
              >
                <tab.icon className="w-4 h-4" />{tab.label}
              </button>
            ))}
          </div>

          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div>
            ) : activeTab === "dashboard" && dashboardStats ? (
              <div className="space-y-6">
                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-brand-accent/10 rounded-lg"><Radio className="w-5 h-5 text-brand-accent" /></div>
                      <div>
                        <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{dashboardStats.total_readers}</p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Total Readers</p>
                      </div>
                    </div>
                    <div className="mt-2 flex gap-2 text-xs">
                      <span className="text-green-600">{dashboardStats.readers_online} online</span>
                      <span className="text-earth-600 dark:text-earth-300">{dashboardStats.readers_offline} offline</span>
                      {dashboardStats.readers_error > 0 && <span className="text-red-600">{dashboardStats.readers_error} error</span>}
                    </div>
                  </div>
                  <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-earth-500/10 rounded-lg"><Tag className="w-5 h-5 text-earth-500" /></div>
                      <div>
                        <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{dashboardStats.active_tags}</p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Active Tags</p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">{dashboardStats.total_tags} total registered</p>
                  </div>
                  <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-500/10 rounded-lg"><Package className="w-5 h-5 text-green-500" /></div>
                      <div>
                        <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{dashboardStats.items_processed_today}</p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Items Today</p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">{dashboardStats.total_sessions_today} sessions</p>
                  </div>
                  <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-red-500/10 rounded-lg"><AlertTriangle className="w-5 h-5 text-red-500" /></div>
                      <div>
                        <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{dashboardStats.unresolved_alerts}</p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Open Alerts</p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">{dashboardStats.security_alerts_today} today</p>
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3">Recent Sessions</h3>
                    {dashboardStats.recent_sessions.length === 0 ? (
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">No recent sessions</p>
                    ) : (
                      <div className="space-y-2">
                        {dashboardStats.recent_sessions.slice(0, 5).map((session) => (
                          <div key={session.id} className="flex items-center justify-between p-3 bg-brand-cream/50 dark:bg-brand-surface/50 rounded-lg">
                            <div>
                              <p className="font-medium text-sm text-brand-dark dark:text-brand-cream">{session.session_type.replace(/_/g, " ")}</p>
                              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{session.reader_name} • {session.operator_name}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium text-brand-dark dark:text-brand-cream">{session.tags_processed} items</p>
                              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{new Date(session.started_at).toLocaleTimeString()}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3">Open Security Alerts</h3>
                    {dashboardStats.recent_alerts.length === 0 ? (
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">No open alerts</p>
                    ) : (
                      <div className="space-y-2">
                        {dashboardStats.recent_alerts.slice(0, 5).map((alert) => (
                          <div key={alert.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                            <div>
                              <p className="font-medium text-sm text-red-700 dark:text-red-300">{alert.alert_type.replace(/_/g, " ")}</p>
                              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{alert.item_title || alert.tag_id || "Unknown"}</p>
                            </div>
                            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{alert.reader_location}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : activeTab === "checkout" || activeTab === "checkin" ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                    {activeTab === "checkout" ? <><ShoppingCart className="w-5 h-5" />Batch Checkout</> : <><RotateCcw className="w-5 h-5" />Batch Checkin</>}
                  </h2>
                  <button onClick={() => { setScannedTags([]); setCheckoutResults([]); setCheckinResults([]); }} className="text-sm text-brand-accent hover:underline">Clear All</button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Select Reader</label>
                    <select
                      value={selectedReader}
                      onChange={(e) => setSelectedReader(parseInt(e.target.value))}
                      className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                    >
                      <option value={0}>-- Select Reader --</option>
                      {readers.filter(r => r.status === "online").map(r => (
                        <option key={r.id} value={r.id}>{r.name} ({r.location || "No location"})</option>
                      ))}
                    </select>
                  </div>
                  {activeTab === "checkout" && (
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Patron ID</label>
                      <input
                        type="text"
                        value={patronId}
                        onChange={(e) => setPatronId(e.target.value)}
                        placeholder="Enter patron ID..."
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                  )}
                </div>

                <div className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                    <Zap className="w-4 h-4" />Scan Tags
                  </h3>
                  <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
                      placeholder={t('staffRFID.scanOrEnterTagId')}
                      className="flex-1 px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono"
                      autoFocus
                    />
                    <button onClick={handleAddTag} className="px-4 py-2 bg-brand-cream dark:bg-brand-surface hover:bg-brand-cream/80 text-brand-dark dark:text-brand-cream rounded-xl font-medium">Add</button>
                  </div>

                  {scannedTags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {scannedTags.map((tag) => (
                        <span key={tag} className="inline-flex items-center gap-1 px-3 py-1 bg-brand-accent/10 text-brand-accent rounded-full text-sm font-mono">
                          {tag}
                          <button onClick={() => handleRemoveTag(tag)} className="hover:text-red-600" aria-label={`Remove tag ${tag}`}><X aria-hidden="true" className="w-3 h-3" /></button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{scannedTags.length} tag(s) scanned</p>
                    <button
                      onClick={activeTab === "checkout" ? handleBatchCheckout : handleBatchCheckin}
                      disabled={scannedTags.length === 0 || !selectedReader || (activeTab === "checkout" && !patronId)}
                      className="px-6 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-earth-300 disabled:cursor-not-allowed text-white rounded-xl font-medium flex items-center gap-2"
                    >
                      {activeTab === "checkout" ? <><ShoppingCart className="w-4 h-4" />Process Checkout</> : <><RotateCcw className="w-4 h-4" />Process Checkin</>}
                    </button>
                  </div>
                </div>

                {/* Results */}
                {(activeTab === "checkout" ? checkoutResults : checkinResults).length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Results</h3>
                    {(activeTab === "checkout" ? checkoutResults : checkinResults).map((result, idx) => (
                      <div key={idx} className={"flex items-center justify-between p-3 rounded-lg " + (result.success ? "bg-green-50 dark:bg-green-900/20" : "bg-red-50 dark:bg-red-900/20")}>
                        <div className="flex items-center gap-3">
                          {result.success ? <CheckCircle className="w-5 h-5 text-green-600" /> : <XCircle className="w-5 h-5 text-red-600" />}
                          <div>
                            <p className="font-medium text-sm text-brand-dark dark:text-brand-cream">{result.item_title || result.tag_id}</p>
                            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{result.item_barcode}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={"text-sm " + (result.success ? "text-green-600" : "text-red-600")}>{result.message}</p>
                          {result.due_date && <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Due: {new Date(result.due_date).toLocaleDateString()}</p>}
                          {result.fine_amount && <p className="text-xs text-red-600">Fine: ${result.fine_amount.toFixed(2)}</p>}
                          {result.next_hold_patron && <p className="text-xs text-brand-accent">Hold for: {result.next_hold_patron}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : activeTab === "tags" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">RFID Tags</h2>
                  <button onClick={() => setShowProgramForm(true)} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium">
                    <Plus className="w-4 h-4" />Program New Tag
                  </button>
                </div>

                {tags.length === 0 ? (
                  <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">No tags registered</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-brand-cream dark:bg-brand-surface/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Tag ID</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Item</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Security</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Last Read</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {tags.map((tag) => (
                          <tr key={tag.id} className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/50">
                            <td className="px-4 py-3 font-mono text-sm text-brand-dark dark:text-brand-cream">{tag.tag_id.substring(0, 16)}...</td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-brand-dark dark:text-brand-cream">{tag.item_title || tag.item_barcode}</p>
                              {tag.item_author && <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{tag.item_author}</p>}
                            </td>
                            <td className="px-4 py-3">
                              <span className={"px-2 py-1 text-xs font-medium rounded " + (tag.security_bit ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300" : "bg-yellow-100 text-yellow-700")}>
                                {tag.security_bit ? "Secured" : "Desensitized"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                              {tag.last_read_at ? new Date(tag.last_read_at).toLocaleDateString() : "Never"}
                              <span className="ml-2 text-xs">({tag.read_count} reads)</span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() => toggleTagSecurity(tag.tag_id, tag.security_bit)}
                                className={"px-3 py-1 text-xs font-medium rounded-xl " + (tag.security_bit ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200" : "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 hover:bg-green-200")}
                              >
                                {tag.security_bit ? "Desensitize" : "Secure"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : activeTab === "security" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                    <Shield className="w-5 h-5" />Security Alerts
                  </h2>
                  <button onClick={loadAlerts} className="flex items-center gap-2 text-sm text-brand-accent hover:underline">
                    <RefreshCw className="w-4 h-4" />Refresh
                  </button>
                </div>

                {alerts.length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                    <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('staffRFID.noUnresolvedSecurityAlerts')}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {alerts.map((alert) => (
                      <div key={alert.id} className="border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded-xl p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
                            <div>
                              <p className="font-semibold text-red-700 dark:text-red-300">{alert.alert_type.replace(/_/g, " ").toUpperCase()}</p>
                              <p className="text-sm text-brand-dark dark:text-brand-cream">{alert.item_title || `Tag: ${alert.tag_id}`}</p>
                              {alert.item_barcode && <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Barcode: {alert.item_barcode}</p>}
                              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                                {alert.reader_name} • {alert.reader_location} • {new Date(alert.created_at).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => setShowResolveModal(alert.id)}
                            className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium text-sm"
                          >
                            Resolve
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : activeTab === "readers" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">RFID Readers</h2>
                  <button onClick={() => setShowReaderForm(true)} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium">
                    <Plus className="w-4 h-4" />Add Reader
                  </button>
                </div>

                {readers.length === 0 ? (
                  <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">No readers registered</p>
                ) : (
                  <div className="grid gap-4">
                    {readers.map((reader) => (
                      <div key={reader.id} className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3">
                            {reader.status === "online" ? <Wifi className="w-5 h-5 text-green-500" /> : <WifiOff className="w-5 h-5 text-earth-500 dark:text-earth-300" />}
                            <div>
                              <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{reader.name}</h3>
                              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{reader.location || "No location set"}</p>
                              <div className="flex flex-wrap gap-2 mt-2">
                                <span className={"px-2 py-0.5 text-xs font-medium rounded " + (STATUS_COLORS[reader.status] || "bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200")}>{reader.status}</span>
                                <span className="px-2 py-0.5 text-xs font-medium bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream rounded">{READER_TYPE_LABELS[reader.reader_type] || reader.reader_type}</span>
                                <span className="px-2 py-0.5 text-xs font-medium bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light rounded">{reader.protocol.toUpperCase()}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            <p className="font-mono">{reader.ip_address}:{reader.port}</p>
                            <p className="text-xs">SN: {reader.serial_number}</p>
                            {reader.last_heartbeat && <p className="text-xs">Last seen: {new Date(reader.last_heartbeat).toLocaleTimeString()}</p>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

      {/* Add Reader Modal */}
      {showReaderForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">Register RFID Reader</h2>
              <button onClick={() => setShowReaderForm(false)} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark/70 dark:text-brand-cream/70 rounded-xl" aria-label="Close reader form"><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateReader} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Name *</label>
                <input type="text" value={readerForm.name} onChange={(e) => setReaderForm({ ...readerForm, name: e.target.value })} placeholder="Main Desk Reader 1" className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Serial Number *</label>
                <input type="text" value={readerForm.serial_number} onChange={(e) => setReaderForm({ ...readerForm, serial_number: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Location</label>
                <input type="text" value={readerForm.location} onChange={(e) => setReaderForm({ ...readerForm, location: e.target.value })} placeholder="Main Entrance Gate 1" className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Reader Type</label>
                  <select value={readerForm.reader_type} onChange={(e) => setReaderForm({ ...readerForm, reader_type: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream">
                    {READER_TYPES.map(t => <option key={t} value={t}>{READER_TYPE_LABELS[t]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Protocol</label>
                  <select value={readerForm.protocol} onChange={(e) => setReaderForm({ ...readerForm, protocol: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream">
                    <option value="sip2">SIP2</option>
                    <option value="ncip">NCIP</option>
                    <option value="rest_api">REST API</option>
                    <option value="tcp_socket">TCP Socket</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">IP Address</label>
                  <input type="text" value={readerForm.ip_address} onChange={(e) => setReaderForm({ ...readerForm, ip_address: e.target.value })} placeholder="192.168.1.100" className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Port</label>
                  <input type="number" value={readerForm.port || ""} onChange={(e) => setReaderForm({ ...readerForm, port: parseInt(e.target.value) || 0 })} placeholder="6001" className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
                <button type="button" onClick={() => setShowReaderForm(false)} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream rounded-xl font-medium">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium flex items-center gap-2"><Check className="w-4 h-4" />Register</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Program Tag Modal */}
      {showProgramForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">Program RFID Tag</h2>
              <button onClick={() => setShowProgramForm(false)} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark/70 dark:text-brand-cream/70 rounded-xl" aria-label={t('staffRFID.closeProgramTagForm')}><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleProgramTag} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Item Barcode *</label>
                <input type="text" value={programForm.item_barcode} onChange={(e) => setProgramForm({ ...programForm, item_barcode: e.target.value })} placeholder={t('staffRFID.scanOrEnterItemBarcode')} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Programming Reader *</label>
                <select value={programForm.reader_id} onChange={(e) => setProgramForm({ ...programForm, reader_id: parseInt(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required>
                  <option value={0}>-- Select Reader --</option>
                  {readers.filter(r => r.status === "online").map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{t('staffRFID.placeABlankRfidTag')}</p>
              <div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
                <button type="button" onClick={() => setShowProgramForm(false)} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream rounded-xl font-medium">Cancel</button>
                <button type="submit" disabled={!programForm.item_barcode || !programForm.reader_id} className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-earth-300 text-white rounded-xl font-medium flex items-center gap-2"><Tag className="w-4 h-4" />Program Tag</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Alert Modal */}
      {showResolveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">Resolve Security Alert</h2>
              <button onClick={() => { setShowResolveModal(null); setResolveNotes(""); }} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark/70 dark:text-brand-cream/70 rounded-xl" aria-label={t('staffRFID.closeResolveAlertForm')}><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Resolution Notes *</label>
                <textarea
                  value={resolveNotes}
                  onChange={(e) => setResolveNotes(e.target.value)}
                  rows={3}
                  placeholder={t('staffRFID.describeHowTheAlertWas')}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream resize-none"
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
                <button onClick={() => { setShowResolveModal(null); setResolveNotes(""); }} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream rounded-xl font-medium">Cancel</button>
                <button onClick={handleResolveAlert} disabled={!resolveNotes.trim()} className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-earth-300 text-white rounded-xl font-medium flex items-center gap-2"><Check className="w-4 h-4" />Resolve</button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </StaffLayout>
  )
}