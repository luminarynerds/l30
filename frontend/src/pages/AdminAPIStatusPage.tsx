import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  Activity,
  Server,
  RefreshCw,
  Loader2,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  Plus,
  Save,
  Edit2,
  Trash2,
  X,
  Globe,
  Shield,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

interface APIService {
  id: number
  name: string
  description?: string
  endpoint?: string
  status: "operational" | "degraded" | "outage" | "maintenance"
  last_check?: string
  response_time_ms?: number
  is_public: boolean
  is_critical: boolean
  created_at: string
}

interface Incident {
  id: number
  title: string
  description: string
  status: "investigating" | "identified" | "monitoring" | "resolved"
  severity: "minor" | "major" | "critical"
  affected_services: number[]
  started_at: string
  resolved_at?: string
  updates: Array<{
    id: number
    message: string
    status: string
    created_at: string
  }>
}

interface APIStatusSummary {
  overall_status: string
  operational_count: number
  degraded_count: number
  outage_count: number
  uptime_percent: number
  active_incidents: number
}

export default function AdminAPIStatusPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [services, setServices] = useState<APIService[]>([])
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [summary, setSummary] = useState<APIStatusSummary | null>(null)
  const [viewMode, setViewMode] = useState<"services" | "incidents">("services")
  const [showServiceModal, setShowServiceModal] = useState(false)
  const [showIncidentModal, setShowIncidentModal] = useState(false)
  const [editingService, setEditingService] = useState<APIService | null>(null)

  const [serviceForm, setServiceForm] = useState({
    name: "",
    description: "",
    endpoint: "",
    is_public: true,
    is_critical: false,
  })

  const [incidentForm, setIncidentForm] = useState({
    title: "",
    description: "",
    severity: "minor" as "minor" | "major" | "critical",
    affected_services: [] as number[],
  })

  useEffect(() => {
    if (!authLoading && (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role))) {
      toast.error("Admin access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchServices = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api-status/services`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch services")
      const data = await response.json()
      setServices(data.services || [])
    } catch (error: unknown) {
      toast.error(t('admin.adminAPIStatus.failedToLoadApiServices'))
    } finally {
      setIsLoading(false)
    }
  }, [token])

  const fetchIncidents = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/api-status/incidents?active_only=false&limit=20`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch incidents")
      const data = await response.json()
      setIncidents(data.incidents || [])
    } catch (error: unknown) {
      toast.error(t('admin.adminAPIStatus.failedToLoadIncidents'))
    }
  }, [token])

  const fetchSummary = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/api-status/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch summary")
      const data = await response.json()
      setSummary(data)
    } catch (error: unknown) {
      console.error("Failed to load summary:", error)
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchServices()
      fetchIncidents()
      fetchSummary()
    }
  }, [token, isAuthenticated, fetchServices, fetchIncidents, fetchSummary])

  const handleSaveService = async () => {
    if (!token || !serviceForm.name) {
      toast.error(t('admin.adminAPIStatus.serviceNameIsRequired'))
      return
    }
    try {
      const url = editingService
        ? `${API_BASE}/api-stat../api/${editingService.id}`
        : `${API_BASE}/api-status/services`
      const method = editingService ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(serviceForm),
      })
      if (!response.ok) throw new Error("Failed to save service")
      toast.success(editingService ? "Service updated" : "Service created")
      setShowServiceModal(false)
      setEditingService(null)
      setServiceForm({ name: "", description: "", endpoint: "", is_public: true, is_critical: false })
      fetchServices()
      fetchSummary()
    } catch (error: unknown) {
      toast.error(t('admin.adminAPIStatus.failedToSaveService'))
    }
  }

  const handleUpdateServiceStatus = async (serviceId: number, status: string) => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/api-stat../api/${serviceId}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      })
      if (!response.ok) throw new Error("Failed to update status")
      toast.success("Status updated")
      fetchServices()
      fetchSummary()
    } catch (error: unknown) {
      toast.error(t('admin.adminAPIStatus.failedToUpdateStatus'))
    }
  }

  const handleDeleteService = async (serviceId: number) => {
    if (!token || !confirm("Delete this service?")) return
    try {
      const response = await fetch(`${API_BASE}/api-stat../api/${serviceId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to delete service")
      toast.success("Service deleted")
      fetchServices()
      fetchSummary()
    } catch (error: unknown) {
      toast.error(t('admin.adminAPIStatus.failedToDeleteService'))
    }
  }

  const handleCreateIncident = async () => {
    if (!token || !incidentForm.title) {
      toast.error("Title is required")
      return
    }
    try {
      const response = await fetch(`${API_BASE}/api-status/incidents`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(incidentForm),
      })
      if (!response.ok) throw new Error("Failed to create incident")
      toast.success("Incident created")
      setShowIncidentModal(false)
      setIncidentForm({ title: "", description: "", severity: "minor", affected_services: [] })
      fetchIncidents()
      fetchSummary()
    } catch (error: unknown) {
      toast.error(t('admin.adminAPIStatus.failedToCreateIncident'))
    }
  }

  const handleResolveIncident = async (incidentId: number) => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/api-status/incidents/${incidentId}/resolve`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ resolution_message: "Resolved" }),
      })
      if (!response.ok) throw new Error("Failed to resolve incident")
      toast.success("Incident resolved")
      fetchIncidents()
      fetchSummary()
    } catch (error: unknown) {
      toast.error(t('admin.adminAPIStatus.failedToResolveIncident'))
    }
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "operational":
        return "text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30"
      case "degraded":
        return "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30"
      case "outage":
        return "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30"
      case "maintenance":
        return "text-lsc-orange dark:text-lsc-orange-light bg-earth-100 dark:bg-earth-800/30"
      default:
        return "text-earth-600 dark:text-earth-300 bg-earth-100 dark:bg-earth-700"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "operational":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "degraded":
        return <AlertTriangle className="w-4 h-4 text-amber-500" />
      case "outage":
        return <XCircle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-earth-500" />
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return <></>
  }

  return (
    <StaffLayout title="API Status Management">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                API Status Management
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Monitor and manage API service status
              </p>
            </div>
            <button
              onClick={() => {
                fetchServices()
                fetchIncidents()
                fetchSummary()
              }}
              className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* Summary */}
          {summary && (
            <div className={`p-4 rounded-xl ${
              summary.overall_status === "operational"
                ? "bg-green-100 dark:bg-green-900/30"
                : summary.overall_status === "degraded"
                ? "bg-amber-100 dark:bg-amber-900/30"
                : "bg-red-100 dark:bg-red-900/30"
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getStatusIcon(summary.overall_status)}
                  <div>
                    <p className="font-semibold text-lsc-dark dark:text-lsc-cream capitalize">
                      System Status: {summary.overall_status}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      Uptime: {summary.uptime_percent.toFixed(2)}% | {summary.operational_count} operational, {summary.degraded_count} degraded, {summary.outage_count} outage
                    </p>
                  </div>
                </div>
                {summary.active_incidents > 0 && (
                  <span className="px-3 py-1 bg-red-500 text-white text-sm font-medium rounded-full">
                    {summary.active_incidents} Active Incident{summary.active_incidents > 1 ? "s" : ""}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* View Toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 p-1 bg-lsc-cream dark:bg-earth-800 rounded-xl w-fit">
              {(["services", "incidents"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors capitalize ${
                    viewMode === mode
                      ? "bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm"
                      : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                  }`}
                >
                  {mode === "services" && <Server className="w-4 h-4" />}
                  {mode === "incidents" && <AlertTriangle className="w-4 h-4" />}
                  {mode}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                if (viewMode === "services") {
                  setEditingService(null)
                  setServiceForm({ name: "", description: "", endpoint: "", is_public: true, is_critical: false })
                  setShowServiceModal(true)
                } else {
                  setShowIncidentModal(true)
                }
              }}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add {viewMode === "services" ? "Service" : "Incident"}
            </button>
          </div>

          {/* Services List */}
          {viewMode === "services" && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
                </div>
              ) : services.length === 0 ? (
                <div className="p-8 text-center">
                  <Server className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No services configured</p>
                </div>
              ) : (
                <div className="divide-y divide-lsc-border dark:divide-earth-700">
                  {services.map((service) => (
                    <div key={service.id} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {getStatusIcon(service.status)}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {service.name}
                            </span>
                            {service.is_critical && (
                              <Shield className="w-4 h-4 text-red-500" title="Critical service" />
                            )}
                            {service.is_public && (
                              <Globe className="w-4 h-4 text-earth-500" title="Public status" />
                            )}
                          </div>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            {service.description || service.endpoint || "No description"}
                          </p>
                          {service.response_time_ms && (
                            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                              Response: {service.response_time_ms}ms
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={service.status}
                          onChange={(e) => handleUpdateServiceStatus(service.id, e.target.value)}
                          aria-label={`Status for ${service.name}`}
                          className={`px-2 py-1 text-sm font-medium rounded-lg ${getStatusColor(service.status)}`}
                        >
                          <option value="operational">Operational</option>
                          <option value="degraded">Degraded</option>
                          <option value="outage">Outage</option>
                          <option value="maintenance">Maintenance</option>
                        </select>
                        <button
                          onClick={() => {
                            setEditingService(service)
                            setServiceForm({
                              name: service.name,
                              description: service.description || "",
                              endpoint: service.endpoint || "",
                              is_public: service.is_public,
                              is_critical: service.is_critical,
                            })
                            setShowServiceModal(true)
                          }}
                          className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteService(service.id)}
                          className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Incidents List */}
          {viewMode === "incidents" && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              {incidents.length === 0 ? (
                <div className="p-8 text-center">
                  <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No incidents</p>
                </div>
              ) : (
                <div className="divide-y divide-lsc-border dark:divide-earth-700">
                  {incidents.map((incident) => (
                    <div key={incident.id} className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {incident.title}
                            </span>
                            <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                              incident.severity === "critical"
                                ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                                : incident.severity === "major"
                                ? "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400"
                                : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"
                            }`}>
                              {incident.severity}
                            </span>
                            <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(
                              incident.status === "resolved" ? "operational" : "degraded"
                            )}`}>
                              {incident.status}
                            </span>
                          </div>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                            {incident.description}
                          </p>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
                            Started: {new Date(incident.started_at).toLocaleString()}
                            {incident.resolved_at && ` | Resolved: ${new Date(incident.resolved_at).toLocaleString()}`}
                          </p>
                        </div>
                        {incident.status !== "resolved" && (
                          <button
                            onClick={() => handleResolveIncident(incident.id)}
                            className="px-3 py-1.5 text-sm text-green-600 dark:text-green-400 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20 rounded-lg"
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

      {/* Service Modal */}
      {showServiceModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                {editingService ? "Edit Service" : "Add Service"}
              </h3>
              <button onClick={() => setShowServiceModal(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={serviceForm.name}
                  onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Endpoint URL
                </label>
                <input
                  type="url"
                  value={serviceForm.endpoint}
                  onChange={(e) => setServiceForm({ ...serviceForm, endpoint: e.target.value })}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={serviceForm.is_public}
                    onChange={(e) => setServiceForm({ ...serviceForm, is_public: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">Public</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={serviceForm.is_critical}
                    onChange={(e) => setServiceForm({ ...serviceForm, is_critical: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">Critical</span>
                </label>
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button onClick={() => setShowServiceModal(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                Cancel
              </button>
              <button onClick={handleSaveService} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg">
                <Save className="w-4 h-4" />
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Incident Modal */}
      {showIncidentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Create Incident</h3>
              <button onClick={() => setShowIncidentModal(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={incidentForm.title}
                  onChange={(e) => setIncidentForm({ ...incidentForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Description
                </label>
                <textarea
                  value={incidentForm.description}
                  onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Severity
                </label>
                <select
                  value={incidentForm.severity}
                  onChange={(e) => setIncidentForm({ ...incidentForm, severity: e.target.value as "minor" | "major" | "critical" })}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="minor">Minor</option>
                  <option value="major">Major</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button onClick={() => setShowIncidentModal(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                Cancel
              </button>
              <button onClick={handleCreateIncident} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg">
                <Plus className="w-4 h-4" />
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  )
}