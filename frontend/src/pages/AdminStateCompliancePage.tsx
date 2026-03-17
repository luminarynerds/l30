import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  Building2,
  FileText,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Loader2,
  Calendar,
  Clock,
  Shield,
  Scale,
  Eye,
  Settings,
  ChevronRight,
  AlertTriangle,
  Bell,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

interface StateConfig {
  state_code: string
  state_name: string
  confidentiality_strength: string
  confidentiality_statute?: string
  last_reviewed?: string
}

interface ComplianceDashboard {
  states_configured: number
  pending_actions: number
  upcoming_deadlines: number
  unresolved_alerts: number
  compliance_score: number
}

interface UpcomingDeadline {
  state_code: string
  state_name: string
  state_library_name?: string
  due_date: string
  days_until_due: number
  report_template?: string
}

interface ComplianceAlert {
  id: number
  regulation_monitor_id: number
  alert_type: string
  title: string
  description: string
  priority: string
  assigned_to_id?: number
  created_at: string
}

export default function AdminStateCompliancePage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [states, setStates] = useState<StateConfig[]>([])
  const [selectedState, setSelectedState] = useState<string | null>(null)
  const [stateDetails, setStateDetails] = useState<Record<string, unknown> | null>(null)
  const [deadlines, setDeadlines] = useState<UpcomingDeadline[]>([])
  const [alerts, setAlerts] = useState<ComplianceAlert[]>([])
  const [viewMode, setViewMode] = useState<"overview" | "states" | "deadlines" | "alerts">("overview")

  useEffect(() => {
    if (!authLoading && (!user || !["STAFF", "ADMIN", "SUPER_ADMIN", "DIRECTOR"].includes(user.role))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchStates = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/state-compliance/states`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch states")
      const data = await response.json()
      setStates(data)
    } catch (error: unknown) {
      toast.error(t('admin.adminStateCompliance.failedToLoadStateConfigurations'))
    } finally {
      setIsLoading(false)
    }
  }, [token])

  const fetchDeadlines = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/state-compliance/deadlines?days_ahead=90`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch deadlines")
      const data = await response.json()
      setDeadlines(data)
    } catch (error: unknown) {
      toast.error(t('admin.adminStateCompliance.failedToLoadDeadlines'))
    }
  }, [token])

  const fetchAlerts = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/state-compliance/alerts`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch alerts")
      const data = await response.json()
      setAlerts(data)
    } catch (error: unknown) {
      toast.error(t('admin.adminStateCompliance.failedToLoadAlerts'))
    }
  }, [token])

  const fetchStateDetails = useCallback(async (stateCode: string) => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/state-compliance/states/${stateCode}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch state details")
      const data = await response.json()
      setStateDetails(data)
    } catch (error: unknown) {
      toast.error(t('admin.adminStateCompliance.failedToLoadStateDetails'))
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchStates()
      fetchDeadlines()
      fetchAlerts()
    }
  }, [token, isAuthenticated, fetchStates, fetchDeadlines, fetchAlerts])

  useEffect(() => {
    if (selectedState && token) {
      fetchStateDetails(selectedState)
    }
  }, [selectedState, token, fetchStateDetails])

  const handleResolveAlert = async (alertId: number) => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/state-compliance/alerts/${alertId}/resolve`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ resolution_notes: "Resolved by staff" }),
      })
      if (!response.ok) throw new Error("Failed to resolve alert")
      toast.success("Alert resolved")
      fetchAlerts()
    } catch (error: unknown) {
      toast.error(t('admin.adminStateCompliance.failedToResolveAlert'))
    }
  }

  const getConfidentialityColor = (strength: string) => {
    switch (strength.toLowerCase()) {
      case "strong":
        return "text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30"
      case "moderate":
        return "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30"
      case "weak":
        return "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30"
      default:
        return "text-earth-600 dark:text-earth-300 bg-earth-100 dark:bg-earth-700"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case "critical":
        return "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30"
      case "high":
        return "text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/30"
      case "medium":
        return "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30"
      default:
        return "text-earth-600 dark:text-earth-300 bg-earth-100 dark:bg-earth-700"
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!user || !["STAFF", "ADMIN", "SUPER_ADMIN", "DIRECTOR"].includes(user.role)) {
    return <></>
  }

  return (
    <StaffLayout title="State Compliance Management">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                State Compliance Management
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Manage state-specific compliance requirements and regulations
              </p>
            </div>
            <button
              onClick={() => {
                fetchStates()
                fetchDeadlines()
                fetchAlerts()
              }}
              className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 bg-brand-cream dark:bg-earth-800 rounded-xl w-fit">
            {(["overview", "states", "deadlines", "alerts"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors capitalize ${
                  viewMode === mode
                    ? "bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream shadow-sm"
                    : "text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
                }`}
              >
                {mode === "overview" && <Building2 className="w-4 h-4" />}
                {mode === "states" && <FileText className="w-4 h-4" />}
                {mode === "deadlines" && <Calendar className="w-4 h-4" />}
                {mode === "alerts" && <Bell className="w-4 h-4" />}
                {mode}
              </button>
            ))}
          </div>

          {/* Stats Cards */}
          {viewMode === "overview" && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <Building2 className="w-4 h-4" />
                  <span className="text-xs uppercase">States Configured</span>
                </div>
                <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                  {states.length}
                </p>
              </div>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs uppercase">Upcoming Deadlines</span>
                </div>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {deadlines.length}
                </p>
              </div>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-xs uppercase">Unresolved Alerts</span>
                </div>
                <p className={`text-2xl font-bold ${alerts.length > 0 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}>
                  {alerts.length}
                </p>
              </div>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-xs uppercase">Status</span>
                </div>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {alerts.length === 0 ? "Compliant" : "Action Required"}
                </p>
              </div>
            </div>
          )}

          {/* States List */}
          {viewMode === "states" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-brand-border dark:border-earth-700">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                    Configured States
                  </h3>
                </div>
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
                  </div>
                ) : states.length === 0 ? (
                  <div className="p-8 text-center">
                    <Building2 className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                    <p className="text-brand-dark/70 dark:text-brand-cream/80">No states configured</p>
                  </div>
                ) : (
                  <div className="divide-y divide-brand-border dark:divide-earth-700">
                    {states.map((state) => (
                      <button
                        key={state.state_code}
                        onClick={() => setSelectedState(state.state_code)}
                        className={`w-full p-4 flex items-center justify-between hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20 transition-colors ${
                          selectedState === state.state_code ? "bg-brand-cream dark:bg-brand-surface/30" : ""
                        }`}
                      >
                        <div className="text-left">
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            {state.state_name} ({state.state_code})
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            {state.confidentiality_statute || "No statute specified"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getConfidentialityColor(state.confidentiality_strength)}`}>
                            {state.confidentiality_strength}
                          </span>
                          <ChevronRight className="w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* State Details */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-brand-border dark:border-earth-700">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                    {selectedState ? `${selectedState} Details` : "Select a State"}
                  </h3>
                </div>
                {!selectedState ? (
                  <div className="p-8 text-center">
                    <Eye className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                    <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('admin.adminStateCompliance.selectAStateToView')}</p>
                  </div>
                ) : stateDetails ? (
                  <div className="p-4 space-y-4">
                    {stateDetails.confidentiality && (
                      <div>
                        <h4 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2 flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          Confidentiality
                        </h4>
                        <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70 space-y-1">
                          <p>Strength: {(stateDetails.confidentiality as Record<string, string>).strength || "N/A"}</p>
                          <p>Statute: {(stateDetails.confidentiality as Record<string, string>).statute || "N/A"}</p>
                        </div>
                      </div>
                    )}
                    {stateDetails.retention && (
                      <div>
                        <h4 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2 flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          Data Retention
                        </h4>
                        <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70 space-y-1">
                          <p>Checkout Records: {(stateDetails.retention as Record<string, number>).checkout_record_retention_years || "N/A"} years</p>
                          <p>Financial Records: {(stateDetails.retention as Record<string, number>).financial_record_retention_years || "N/A"} years</p>
                        </div>
                      </div>
                    )}
                    {stateDetails.law_enforcement && (
                      <div>
                        <h4 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2 flex items-center gap-2">
                          <Scale className="w-4 h-4" />
                          Law Enforcement
                        </h4>
                        <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                          <p>Requires court order: {(stateDetails.law_enforcement as Record<string, boolean>).requires_court_order ? "Yes" : "No"}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Deadlines */}
          {viewMode === "deadlines" && (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-brand-border dark:border-earth-700">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                  Upcoming Report Deadlines
                </h3>
              </div>
              {deadlines.length === 0 ? (
                <div className="p-8 text-center">
                  <Calendar className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                  <p className="text-brand-dark/70 dark:text-brand-cream/80">No upcoming deadlines</p>
                </div>
              ) : (
                <div className="divide-y divide-brand-border dark:divide-earth-700">
                  {deadlines.map((deadline, index) => (
                    <div key={index} className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-brand-dark dark:text-brand-cream">
                          {deadline.state_name} ({deadline.state_code})
                        </p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                          {deadline.state_library_name || "State Library Report"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-medium ${
                          deadline.days_until_due <= 7
                            ? "text-red-600 dark:text-red-400"
                            : deadline.days_until_due <= 30
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-brand-dark dark:text-brand-cream"
                        }`}>
                          {deadline.days_until_due} days
                        </p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                          Due: {new Date(deadline.due_date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Alerts */}
          {viewMode === "alerts" && (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-brand-border dark:border-earth-700">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                  Unresolved Compliance Alerts
                </h3>
              </div>
              {alerts.length === 0 ? (
                <div className="p-8 text-center">
                  <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
                  <p className="text-brand-dark/70 dark:text-brand-cream/80">No unresolved alerts</p>
                </div>
              ) : (
                <div className="divide-y divide-brand-border dark:divide-earth-700">
                  {alerts.map((alert) => (
                    <div key={alert.id} className="p-4 flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className={`w-5 h-5 mt-0.5 ${
                          alert.priority === "critical"
                            ? "text-red-500"
                            : alert.priority === "high"
                            ? "text-orange-500"
                            : "text-amber-500"
                        }`} />
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-brand-dark dark:text-brand-cream">
                              {alert.title}
                            </p>
                            <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getPriorityColor(alert.priority)}`}>
                              {alert.priority}
                            </span>
                          </div>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                            {alert.description}
                          </p>
                          <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1">
                            Created: {new Date(alert.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleResolveAlert(alert.id)}
                        className="px-3 py-1.5 text-sm text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Resolve
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
    </StaffLayout>
  )
}