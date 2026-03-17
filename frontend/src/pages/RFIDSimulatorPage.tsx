import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE as API_ROOT } from '@/api/types';
import {
  Loader2, Radio, Tag, Plus, AlertTriangle, CheckCircle, XCircle,
  Wifi, WifiOff, Settings, Play, Square, RefreshCw, X, Check, Zap,
  FlaskConical, Cpu, Clock, List, BarChart3, Wrench
} from "lucide-react"
import toast from "react-hot-toast"
import * as rfidSimulatorApi from "../api/rfid-simulator-api"
import { useTranslation } from '@/i18n'

const API_BASE = `${API_ROOT}/rfid`

// Types for RFID readers and sessions from main RFID API
interface RFIDReader {
  id: number
  name: string
  serial_number: string
  location: string | null
  reader_type: string
  status: string
  is_active: boolean
}

interface RFIDSession {
  id: number
  session_type: string
  reader_id: number
  tags_scanned: number
  is_active: boolean
  started_at: string
  reader_name?: string
}

// Tabs for the simulator page
const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "readers", label: "Simulated Readers", icon: Cpu },
  { id: "tags", label: "Tag Simulation", icon: Tag },
  { id: "security", label: "Security Alerts", icon: AlertTriangle },
  { id: "autoscan", label: "Auto-Scan", icon: RefreshCw },
  { id: "results", label: "Test Results", icon: List },
]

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

export default function RFIDSimulatorPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("overview")
  const [isLoading, setIsLoading] = useState(false)

  // Readers state
  const [readers, setReaders] = useState<RFIDReader[]>([])
  const [sessions, setSessions] = useState<RFIDSession[]>([])

  // Create reader form state
  const [showCreateReaderForm, setShowCreateReaderForm] = useState(false)
  const [createReaderForm, setCreateReaderForm] = useState({
    name: "Test Reader",
    reader_type: "circulation_desk" as rfidSimulatorApi.RFIDReaderType,
    location: "Test Location"
  })

  // Tag simulation state
  const [selectedSession, setSelectedSession] = useState<number>(0)
  const [tagSimForm, setTagSimForm] = useState({
    tag_id: "",
    signal_strength: -30,
    found_at_location: ""
  })

  // Batch simulation state
  const [batchForm, setBatchForm] = useState({
    count: 5,
    include_registered: true,
    include_unregistered: true,
    delay_ms: 200
  })

  // Security alert simulation state
  const [selectedReader, setSelectedReader] = useState<number>(0)
  const [securityForm, setSecurityForm] = useState({
    tag_id: "",
    use_registered_tag: true
  })

  // Reader status simulation state
  const [statusForm, setStatusForm] = useState({
    reader_id: 0,
    status: "online" as rfidSimulatorApi.RFIDReaderStatus,
    error_message: ""
  })

  // Auto-scan state
  const [autoScanForm, setAutoScanForm] = useState({
    interval_ms: 1000,
    include_registered: true,
    include_unregistered: false
  })
  const [autoScanStatus, setAutoScanStatus] = useState<rfidSimulatorApi.AutoScanStatus | null>(null)

  // Test tags state
  const [testTagsForm, setTestTagsForm] = useState({
    reader_id: 0,
    count: 10
  })

  // Test results state
  const [scanResults, setScanResults] = useState<rfidSimulatorApi.TagReadResult[]>([])
  const [securityAlerts, setSecurityAlerts] = useState<rfidSimulatorApi.SecurityAlertResult[]>([])
  const [statusChanges, setStatusChanges] = useState<rfidSimulatorApi.ReaderStatusResult[]>([])
  const [createdTags, setCreatedTags] = useState<rfidSimulatorApi.TestTag[]>([])

  // Check authentication
  useEffect(() => {
    if (!authLoading && (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role))) {
      toast.error(t('rFIDSimulator.adminAccessRequiredForRfid'))
      navigate("/staff/rfid")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Load readers and sessions
  const loadData = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const [readersData, sessionsData] = await Promise.all([
        apiFetch<{ items: RFIDReader[] }>(token, "/readers"),
        apiFetch<{ items: RFIDSession[] }>(token, "/sessions?is_active=true")
      ])
      setReaders(readersData.items)
      setSessions(sessionsData.items)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  // Load auto-scan status
  const loadAutoScanStatus = useCallback(async () => {
    if (!token) return
    try {
      const status = await rfidSimulatorApi.getAutoScanStatus(token)
      setAutoScanStatus(status)
    } catch (_err) {
      // Silent fail for status check
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated && user && ['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      loadData()
      loadAutoScanStatus()
    }
  }, [token, isAuthenticated, user, loadData, loadAutoScanStatus])

  // Create simulated reader
  const handleCreateReader = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    setIsLoading(true)
    try {
      const result = await rfidSimulatorApi.createSimulatedReader(token, createReaderForm)
      toast.success(`Created reader: ${result.name} (${result.serial_number})`)
      setShowCreateReaderForm(false)
      setCreateReaderForm({ name: "Test Reader", reader_type: "circulation_desk", location: "Test Location" })
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to create reader")
    } finally {
      setIsLoading(false)
    }
  }

  // Simulate single tag read
  const handleSimulateScan = async () => {
    if (!token || !selectedSession) {
      toast.error(t('rFIDSimulator.pleaseSelectAnActiveSession'))
      return
    }
    setIsLoading(true)
    try {
      const result = await rfidSimulatorApi.simulateTagRead(token, {
        session_id: selectedSession,
        ...(tagSimForm.tag_id ? { tag_id: tagSimForm.tag_id } : {}),
        signal_strength: tagSimForm.signal_strength,
        ...(tagSimForm.found_at_location ? { found_at_location: tagSimForm.found_at_location } : {}),})
      setScanResults(prev => [result, ...prev].slice(0, 50))
      toast.success(`Tag scanned: ${result.item_title || result.tag_id}`)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to simulate scan")
    } finally {
      setIsLoading(false)
    }
  }

  // Simulate batch read
  const handleSimulateBatchScan = async () => {
    if (!token || !selectedSession) {
      toast.error(t('rFIDSimulator.pleaseSelectAnActiveSession2'))
      return
    }
    setIsLoading(true)
    try {
      const result = await rfidSimulatorApi.simulateBatchRead(token, {
        session_id: selectedSession,
        ...batchForm
      })
      setScanResults(prev => [...result.scans, ...prev].slice(0, 100))
      toast.success(result.message)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to simulate batch scan")
    } finally {
      setIsLoading(false)
    }
  }

  // Simulate security alert
  const handleSimulateSecurityAlert = async () => {
    if (!token || !selectedReader) {
      toast.error(t('rFIDSimulator.pleaseSelectAReader'))
      return
    }
    setIsLoading(true)
    try {
      const result = await rfidSimulatorApi.simulateSecurityAlert(token, {
        reader_id: selectedReader,
        ...(securityForm.tag_id ? { tag_id: securityForm.tag_id } : {}),
        use_registered_tag: securityForm.use_registered_tag
      })
      setSecurityAlerts(prev => [result, ...prev].slice(0, 50))
      toast.success(`Security alert triggered: ${result.alert_type}`)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to simulate security alert")
    } finally {
      setIsLoading(false)
    }
  }

  // Simulate reader status change
  const handleSimulateStatusChange = async () => {
    if (!token || !statusForm.reader_id) {
      toast.error(t('rFIDSimulator.pleaseSelectAReader2'))
      return
    }
    setIsLoading(true)
    try {
      const result = await rfidSimulatorApi.simulateReaderStatus(token, {
        reader_id: statusForm.reader_id,
        status: statusForm.status,
        ...(statusForm.error_message ? { error_message: statusForm.error_message } : {}),})
      setStatusChanges(prev => [result, ...prev].slice(0, 50))
      toast.success(`Reader ${result.name}: ${result.previous_status} -> ${result.new_status}`)
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to simulate status change")
    } finally {
      setIsLoading(false)
    }
  }

  // Start auto-scan
  const handleStartAutoScan = async () => {
    if (!token || !selectedSession) {
      toast.error(t('rFIDSimulator.pleaseSelectAnActiveSession3'))
      return
    }
    setIsLoading(true)
    try {
      const result = await rfidSimulatorApi.startAutoScan(token, {
        session_id: selectedSession,
        ...autoScanForm
      })
      toast.success(result.message)
      loadAutoScanStatus()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to start auto-scan")
    } finally {
      setIsLoading(false)
    }
  }

  // Stop auto-scan for session
  const handleStopAutoScan = async (sessionId: number) => {
    if (!token) return
    try {
      await rfidSimulatorApi.stopAutoScan(token, sessionId)
      toast.success(`Auto-scan stopped for session ${sessionId}`)
      loadAutoScanStatus()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to stop auto-scan")
    }
  }

  // Stop all auto-scans
  const handleStopAllAutoScans = async () => {
    if (!token) return
    try {
      await rfidSimulatorApi.stopAllAutoScans(token)
      toast.success("All auto-scans stopped")
      loadAutoScanStatus()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to stop auto-scans")
    }
  }

  // Create test tags
  const handleCreateTestTags = async () => {
    if (!token || !testTagsForm.reader_id) {
      toast.error(t('rFIDSimulator.pleaseSelectAReader3'))
      return
    }
    setIsLoading(true)
    try {
      const result = await rfidSimulatorApi.createTestTags(token, testTagsForm)
      setCreatedTags(prev => [...result.tags, ...prev].slice(0, 100))
      toast.success(result.message)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to create test tags")
    } finally {
      setIsLoading(false)
    }
  }

  if (authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div>
  if (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) return <></>

  return (
    <StaffLayout title="RFID Simulator">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream flex items-center gap-3">
                <FlaskConical className="w-7 h-7 text-brand-accent" />
                RFID Simulator
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('rFIDSimulator.testRfidFunctionalityWithoutPhysical')}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 text-sm font-medium rounded-full flex items-center gap-1">
                <Wrench className="w-4 h-4" />
                Dev/Test Mode
              </span>
            </div>
          </div>

          <div className="flex gap-2 border-b border-brand-border dark:border-earth-700 overflow-x-auto">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={"flex items-center gap-2 px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap " +
                  (activeTab === tab.id ? "border-earth-600 text-brand-accent" : "border-transparent text-brand-dark/70 dark:text-brand-cream/70")}
              >
                <tab.icon className="w-4 h-4" />{tab.label}
              </button>
            ))}
          </div>

          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
            {isLoading && activeTab !== "results" ? (
              <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div>
            ) : activeTab === "overview" ? (
              <div className="space-y-6">
                {/* Overview Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-brand-accent/10 rounded-lg"><Cpu className="w-5 h-5 text-brand-accent" /></div>
                      <div>
                        <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{readers.length}</p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Readers</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-500/10 rounded-lg"><Play className="w-5 h-5 text-green-500" /></div>
                      <div>
                        <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{sessions.length}</p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Active Sessions</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-earth-500/10 rounded-lg"><Tag className="w-5 h-5 text-earth-500" /></div>
                      <div>
                        <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{scanResults.length}</p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Test Scans</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-red-500/10 rounded-lg"><AlertTriangle className="w-5 h-5 text-red-500" /></div>
                      <div>
                        <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{securityAlerts.length}</p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Test Alerts</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div>
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3">Quick Actions</h3>
                  <div className="grid md:grid-cols-3 gap-4">
                    <button
                      onClick={() => { setShowCreateReaderForm(true); setActiveTab("readers"); }}
                      className="flex items-center gap-3 p-4 bg-brand-cream dark:bg-brand-surface rounded-xl hover:bg-brand-cream/80 dark:hover:bg-brand-surface/80 transition-colors"
                    >
                      <Plus className="w-5 h-5 text-brand-accent" />
                      <span className="font-medium text-brand-dark dark:text-brand-cream">Create Test Reader</span>
                    </button>
                    <button
                      onClick={() => setActiveTab("tags")}
                      className="flex items-center gap-3 p-4 bg-brand-cream dark:bg-brand-surface rounded-xl hover:bg-brand-cream/80 dark:hover:bg-brand-surface/80 transition-colors"
                    >
                      <Zap className="w-5 h-5 text-earth-500" />
                      <span className="font-medium text-brand-dark dark:text-brand-cream">Simulate Tag Scan</span>
                    </button>
                    <button
                      onClick={() => setActiveTab("security")}
                      className="flex items-center gap-3 p-4 bg-brand-cream dark:bg-brand-surface rounded-xl hover:bg-brand-cream/80 dark:hover:bg-brand-surface/80 transition-colors"
                    >
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                      <span className="font-medium text-brand-dark dark:text-brand-cream">Test Security Alert</span>
                    </button>
                  </div>
                </div>

                {/* Environment Warning */}
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                    <div>
                      <p className="font-semibold text-yellow-800 dark:text-yellow-300">Development/Testing Only</p>
                      <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                        The RFID simulator is only available in development and testing environments. It allows you to test RFID workflows without physical hardware.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : activeTab === "readers" ? (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Simulated Readers</h2>
                  <button
                    onClick={() => setShowCreateReaderForm(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium"
                  >
                    <Plus className="w-4 h-4" />Create Reader
                  </button>
                </div>

                {readers.length === 0 ? (
                  <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">{t('rFIDSimulator.noReadersFoundCreateA')}</p>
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
                                <span className={`px-2 py-0.5 text-xs font-medium rounded ${rfidSimulatorApi.getStatusColorClass(reader.status as rfidSimulatorApi.RFIDReaderStatus)}`}>{reader.status}</span>
                                <span className="px-2 py-0.5 text-xs font-medium bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream rounded">{rfidSimulatorApi.getReaderTypeLabel(reader.reader_type as rfidSimulatorApi.RFIDReaderType)}</span>
                              </div>
                            </div>
                          </div>
                          <p className="text-sm font-mono text-brand-dark/70 dark:text-brand-cream/70">{reader.serial_number}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reader Status Simulation */}
                <div className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                    <Settings className="w-4 h-4" />Simulate Reader Status Change
                  </h3>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Reader</label>
                      <select
                        value={statusForm.reader_id}
                        onChange={(e) => setStatusForm({ ...statusForm, reader_id: parseInt(e.target.value) })}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      >
                        <option value={0}>-- Select Reader --</option>
                        {readers.map(r => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">New Status</label>
                      <select
                        value={statusForm.status}
                        onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value as rfidSimulatorApi.RFIDReaderStatus })}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      >
                        {rfidSimulatorApi.READER_STATUS_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Error Message (optional)</label>
                      <input
                        type="text"
                        value={statusForm.error_message}
                        onChange={(e) => setStatusForm({ ...statusForm, error_message: e.target.value })}
                        placeholder="Connection timeout..."
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={handleSimulateStatusChange}
                      disabled={!statusForm.reader_id}
                      className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-earth-300 disabled:cursor-not-allowed text-white rounded-xl font-medium"
                    >
                      Simulate Status Change
                    </button>
                  </div>
                </div>
              </div>
            ) : activeTab === "tags" ? (
              <div className="space-y-6">
                {/* Single Tag Scan */}
                <div className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                    <Tag className="w-4 h-4" />Single Tag Scan
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Active Session *</label>
                      <select
                        value={selectedSession}
                        onChange={(e) => setSelectedSession(parseInt(e.target.value))}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      >
                        <option value={0}>-- Select Session --</option>
                        {sessions.map(s => (
                          <option key={s.id} value={s.id}>Session #{s.id} - {s.session_type.replace(/_/g, " ")} ({s.reader_name || `Reader ${s.reader_id}`})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">{t('rFIDSimulator.tagIdOptionalRandomIf')}</label>
                      <input
                        type="text"
                        value={tagSimForm.tag_id}
                        onChange={(e) => setTagSimForm({ ...tagSimForm, tag_id: e.target.value })}
                        placeholder="E200123456789012"
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Signal Strength (dBm)</label>
                      <input
                        type="number"
                        value={tagSimForm.signal_strength}
                        onChange={(e) => setTagSimForm({ ...tagSimForm, signal_strength: parseInt(e.target.value) })}
                        min={-100}
                        max={0}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">{t('rFIDSimulator.foundAtLocationOptional')}</label>
                      <input
                        type="text"
                        value={tagSimForm.found_at_location}
                        onChange={(e) => setTagSimForm({ ...tagSimForm, found_at_location: e.target.value })}
                        placeholder="Fiction Section A3"
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={handleSimulateScan}
                      disabled={!selectedSession}
                      className="px-6 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-earth-300 disabled:cursor-not-allowed text-white rounded-xl font-medium flex items-center gap-2"
                    >
                      <Zap className="w-4 h-4" />Simulate Scan
                    </button>
                  </div>
                </div>

                {/* Batch Tag Scan */}
                <div className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                    <List className="w-4 h-4" />Batch Tag Scan
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Number of Tags (1-50)</label>
                      <input
                        type="number"
                        value={batchForm.count}
                        onChange={(e) => setBatchForm({ ...batchForm, count: parseInt(e.target.value) || 1 })}
                        min={1}
                        max={50}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">{t('rFIDSimulator.delayBetweenScansMs')}</label>
                      <input
                        type="number"
                        value={batchForm.delay_ms}
                        onChange={(e) => setBatchForm({ ...batchForm, delay_ms: parseInt(e.target.value) || 0 })}
                        min={0}
                        max={5000}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={batchForm.include_registered}
                          onChange={(e) => setBatchForm({ ...batchForm, include_registered: e.target.checked })}
                          className="w-4 h-4 rounded border-brand-border"
                        />
                        <span className="text-sm text-brand-dark dark:text-brand-cream">Include Registered Tags</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={batchForm.include_unregistered}
                          onChange={(e) => setBatchForm({ ...batchForm, include_unregistered: e.target.checked })}
                          className="w-4 h-4 rounded border-brand-border"
                        />
                        <span className="text-sm text-brand-dark dark:text-brand-cream">Include Unregistered Tags</span>
                      </label>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={handleSimulateBatchScan}
                      disabled={!selectedSession}
                      className="px-6 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-earth-300 disabled:cursor-not-allowed text-white rounded-xl font-medium flex items-center gap-2"
                    >
                      <List className="w-4 h-4" />Simulate Batch ({batchForm.count} tags)
                    </button>
                  </div>
                </div>

                {/* Create Test Tags */}
                <div className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                    <Plus className="w-4 h-4" />Create Test Tags
                  </h3>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-4">{t('rFIDSimulator.createTestRfidTagsLinked')}</p>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Reader</label>
                      <select
                        value={testTagsForm.reader_id}
                        onChange={(e) => setTestTagsForm({ ...testTagsForm, reader_id: parseInt(e.target.value) })}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      >
                        <option value={0}>-- Select Reader --</option>
                        {readers.map(r => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Number of Tags (1-100)</label>
                      <input
                        type="number"
                        value={testTagsForm.count}
                        onChange={(e) => setTestTagsForm({ ...testTagsForm, count: parseInt(e.target.value) || 1 })}
                        min={1}
                        max={100}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={handleCreateTestTags}
                      disabled={!testTagsForm.reader_id}
                      className="px-6 py-2 bg-green-600 hover:bg-green-700 disabled:bg-earth-300 disabled:cursor-not-allowed text-white rounded-xl font-medium flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />Create {testTagsForm.count} Test Tags
                    </button>
                  </div>
                </div>
              </div>
            ) : activeTab === "security" ? (
              <div className="space-y-6">
                <div className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />Simulate Security Gate Alert
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Security Gate Reader *</label>
                      <select
                        value={selectedReader}
                        onChange={(e) => setSelectedReader(parseInt(e.target.value))}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      >
                        <option value={0}>-- Select Reader --</option>
                        {readers.map(r => (
                          <option key={r.id} value={r.id}>{r.name} ({rfidSimulatorApi.getReaderTypeLabel(r.reader_type as rfidSimulatorApi.RFIDReaderType)})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Tag ID (optional)</label>
                      <input
                        type="text"
                        value={securityForm.tag_id}
                        onChange={(e) => setSecurityForm({ ...securityForm, tag_id: e.target.value })}
                        placeholder={t('rFIDSimulator.leaveEmptyForRandomTag')}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono"
                      />
                    </div>
                    <div className="flex items-center">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={securityForm.use_registered_tag}
                          onChange={(e) => setSecurityForm({ ...securityForm, use_registered_tag: e.target.checked })}
                          className="w-4 h-4 rounded border-brand-border"
                        />
                        <span className="text-sm text-brand-dark dark:text-brand-cream">{t('rFIDSimulator.useRegisteredTagLinkedTo')}</span>
                      </label>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={handleSimulateSecurityAlert}
                      disabled={!selectedReader}
                      className="px-6 py-2 bg-red-600 hover:bg-red-700 disabled:bg-earth-300 disabled:cursor-not-allowed text-white rounded-xl font-medium flex items-center gap-2"
                    >
                      <AlertTriangle className="w-4 h-4" />Trigger Alert
                    </button>
                  </div>
                </div>

                {/* Recent Alerts */}
                {securityAlerts.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3">Recent Simulated Alerts</h3>
                    <div className="space-y-2">
                      {securityAlerts.slice(0, 10).map((alert, idx) => (
                        <div key={idx} className="border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded-xl p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4 text-red-600" />
                              <span className="font-medium text-red-700 dark:text-red-300">{alert.alert_type.replace(/_/g, " ")}</span>
                            </div>
                            <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{new Date(alert.timestamp).toLocaleString()}</span>
                          </div>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                            {alert.item_title || alert.tag_id || "Unknown item"} - Reader #{alert.reader_id}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : activeTab === "autoscan" ? (
              <div className="space-y-6">
                {/* Auto-Scan Control */}
                <div className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" />Start Auto-Scan
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Session *</label>
                      <select
                        value={selectedSession}
                        onChange={(e) => setSelectedSession(parseInt(e.target.value))}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      >
                        <option value={0}>-- Select Session --</option>
                        {sessions.map(s => (
                          <option key={s.id} value={s.id}>Session #{s.id} - {s.session_type.replace(/_/g, " ")}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Interval (ms)</label>
                      <input
                        type="number"
                        value={autoScanForm.interval_ms}
                        onChange={(e) => setAutoScanForm({ ...autoScanForm, interval_ms: parseInt(e.target.value) || 1000 })}
                        min={100}
                        max={10000}
                        className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                    <div className="flex items-center gap-4 md:col-span-2">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={autoScanForm.include_registered}
                          onChange={(e) => setAutoScanForm({ ...autoScanForm, include_registered: e.target.checked })}
                          className="w-4 h-4 rounded border-brand-border"
                        />
                        <span className="text-sm text-brand-dark dark:text-brand-cream">Registered Tags</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={autoScanForm.include_unregistered}
                          onChange={(e) => setAutoScanForm({ ...autoScanForm, include_unregistered: e.target.checked })}
                          className="w-4 h-4 rounded border-brand-border"
                        />
                        <span className="text-sm text-brand-dark dark:text-brand-cream">Unregistered Tags</span>
                      </label>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      onClick={handleStopAllAutoScans}
                      className="px-4 py-2 bg-earth-200 hover:bg-earth-300 dark:bg-earth-700 dark:hover:bg-earth-600 text-brand-dark dark:text-brand-cream rounded-xl font-medium flex items-center gap-2"
                    >
                      <Square className="w-4 h-4" />Stop All
                    </button>
                    <button
                      onClick={handleStartAutoScan}
                      disabled={!selectedSession}
                      className="px-6 py-2 bg-green-600 hover:bg-green-700 disabled:bg-earth-300 disabled:cursor-not-allowed text-white rounded-xl font-medium flex items-center gap-2"
                    >
                      <Play className="w-4 h-4" />Start Auto-Scan
                    </button>
                  </div>
                </div>

                {/* Active Auto-Scans */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Active Auto-Scans</h3>
                    <button
                      onClick={loadAutoScanStatus}
                      className="text-sm text-brand-accent hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />Refresh
                    </button>
                  </div>
                  {autoScanStatus && autoScanStatus.active_sessions.length > 0 ? (
                    <div className="space-y-2">
                      {autoScanStatus.active_sessions.map((sessionId) => {
                        const info = autoScanStatus.sessions[sessionId.toString()]
                        return (
                          <div key={sessionId} className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
                            <div className="flex items-center gap-3">
                              <RefreshCw className="w-5 h-5 text-green-600 motion-safe:animate-spin" />
                              <div>
                                <p className="font-medium text-brand-dark dark:text-brand-cream">Session #{sessionId}</p>
                                <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
                                  {info?.interval_ms}ms interval • {info?.scans_performed || 0} scans
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={() => handleStopAutoScan(sessionId)}
                              className="px-3 py-1 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 text-red-700 dark:text-red-300 rounded-full text-sm font-medium flex items-center gap-1"
                            >
                              <Square className="w-3 h-3" />Stop
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-center py-4 text-brand-dark/70 dark:text-brand-cream/70">No active auto-scans</p>
                  )}
                </div>
              </div>
            ) : activeTab === "results" ? (
              <div className="space-y-6">
                {/* Scan Results */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                      <Tag className="w-4 h-4" />Scan Results ({scanResults.length})
                    </h3>
                    <button
                      onClick={() => setScanResults([])}
                      className="text-sm text-red-600 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  {scanResults.length === 0 ? (
                    <p className="text-center py-4 text-brand-dark/70 dark:text-brand-cream/70">{t('rFIDSimulator.noScanResultsYet')}</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-brand-cream dark:bg-brand-surface/50">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80">Tag ID</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80">Item</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80">Status</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80">Signal</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                          {scanResults.slice(0, 25).map((result, idx) => (
                            <tr key={idx} className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/50">
                              <td className="px-3 py-2 font-mono text-xs text-brand-dark dark:text-brand-cream">{result.tag_id.substring(0, 12)}...</td>
                              <td className="px-3 py-2">
                                <p className="text-sm text-brand-dark dark:text-brand-cream">{result.item_title || "Unregistered"}</p>
                                {result.item_barcode && <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{result.item_barcode}</p>}
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex flex-wrap gap-1">
                                  {result.is_registered ? (
                                    <span className="px-1.5 py-0.5 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded">Registered</span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 text-xs bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200 rounded">Unknown</span>
                                  )}
                                  {result.is_misplaced && (
                                    <span className="px-1.5 py-0.5 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded">Misplaced</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-2 text-sm text-brand-dark/70 dark:text-brand-cream/70">{result.signal_strength} dBm</td>
                              <td className="px-3 py-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">{new Date(result.timestamp).toLocaleTimeString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Status Changes */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                      <Settings className="w-4 h-4" />Status Changes ({statusChanges.length})
                    </h3>
                    <button
                      onClick={() => setStatusChanges([])}
                      className="text-sm text-red-600 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  {statusChanges.length === 0 ? (
                    <p className="text-center py-4 text-brand-dark/70 dark:text-brand-cream/70">{t('rFIDSimulator.noStatusChangesYet')}</p>
                  ) : (
                    <div className="space-y-2">
                      {statusChanges.slice(0, 10).map((change, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-brand-cream/50 dark:bg-brand-surface/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <Settings className="w-4 h-4 text-brand-dark/70 dark:text-brand-cream/70" />
                            <div>
                              <p className="font-medium text-sm text-brand-dark dark:text-brand-cream">{change.name}</p>
                              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
                                {change.previous_status} &rarr; {change.new_status}
                                {change.error_message && ` (${change.error_message})`}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{new Date(change.timestamp).toLocaleTimeString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Created Test Tags */}
                {createdTags.length > 0 && (
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                        <Tag className="w-4 h-4" />Created Test Tags ({createdTags.length})
                      </h3>
                      <button
                        onClick={() => setCreatedTags([])}
                        className="text-sm text-red-600 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="grid md:grid-cols-2 gap-2">
                      {createdTags.slice(0, 20).map((tag, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                          <span className="font-mono text-xs text-brand-dark dark:text-brand-cream">{tag.tag_id.substring(0, 16)}...</span>
                          <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{tag.item_barcode}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}

      {/* Create Reader Modal */}
      {showCreateReaderForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">Create Simulated Reader</h2>
              <button onClick={() => setShowCreateReaderForm(false)} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark rounded-xl" aria-label={t('rFIDSimulator.closeCreateReaderForm')}><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateReader} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Name</label>
                <input
                  type="text"
                  value={createReaderForm.name}
                  onChange={(e) => setCreateReaderForm({ ...createReaderForm, name: e.target.value })}
                  placeholder="Test Reader 1"
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Reader Type</label>
                <select
                  value={createReaderForm.reader_type}
                  onChange={(e) => setCreateReaderForm({ ...createReaderForm, reader_type: e.target.value as rfidSimulatorApi.RFIDReaderType })}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                >
                  {rfidSimulatorApi.READER_TYPE_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Location</label>
                <input
                  type="text"
                  value={createReaderForm.location}
                  onChange={(e) => setCreateReaderForm({ ...createReaderForm, location: e.target.value })}
                  placeholder="Test Location"
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
                <button type="button" onClick={() => setShowCreateReaderForm(false)} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream rounded-xl font-medium">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium flex items-center gap-2">
                  <Check className="w-4 h-4" />Create Reader
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </StaffLayout>
  )
}