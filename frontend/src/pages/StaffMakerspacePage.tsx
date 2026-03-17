import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../contexts/AuthContext"
import { EntityStatus, WorkflowStatus } from "@/constants/statuses"
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  Cpu, Loader2, Search, Plus, Clock, Calendar, Users,
  AlertTriangle, Wrench, Package, BarChart3, FileCheck,
  Play, CheckCircle, XCircle, Pause, Truck, DollarSign,
  ChevronRight, RefreshCw
} from "lucide-react"
import toast from "react-hot-toast"
import {
  getResources, getQueueStatus, getStatusColor, formatResourceType, formatStatus,
  getStaffCertifications, getExpiringCertifications, getCertificationTypes,
  suspendCertification, reinstateCertification, getCertificationStatusColor,
  type ResourceSummary, type QueueItem, type Job, type CertificationStatus,
  type StaffCertificationListItem, type CertificationType
} from "../api/makerspace-api"
import { fetchApi } from "@/lib/api-client"
import { useTranslation } from '@/i18n'

type TabId = "queue" | "resources" | "certifications" | "inventory" | "incidents" | "reports"

interface QueueJob {
  id: number
  job_number: string
  user_id: number | null
  status: string
  priority: string
  queue_position: number | null
  project_name: string
  estimated_print_time_minutes: number | null
  actual_print_time_minutes: number | null
  resource_name: string | null
  user_name: string | null
  user_email: string | null
  created_at: string
}

export default function StaffMakerspacePage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabId>("queue")
  const [selectedJob, setSelectedJob] = useState<QueueJob | null>(null)
  const [certStatusFilter, setCertStatusFilter] = useState<CertificationStatus | "">("")
  const [suspendModalCert, setSuspendModalCert] = useState<StaffCertificationListItem | null>(null)
  const [suspendReason, setSuspendReason] = useState("")

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, user, navigate])

  // Fetch job queue
  const { data: queueData, isLoading: queueLoading, refetch: refetchQueue } = useQuery({
    queryKey: ["staff-makerspace-queue"],
    queryFn: async () => {
      if (!token) return { items: [], total: 0 }
      return await fetchApi<{ items: QueueJob[]; total: number }>("/staff/makerspace/jobs/queue", { token })
    },
    enabled: !!token && activeTab === "queue",
  })

  // Fetch resources
  const { data: resourcesData, isLoading: resourcesLoading } = useQuery({
    queryKey: ["staff-makerspace-resources"],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, page: 1, per_page: 50 }
      return await fetchApi<{ items: ResourceSummary[]; total: number; page: number; per_page: number }>(
        "/staff/makerspace/resources?per_page=50",
        { token }
      )
    },
    enabled: !!token && activeTab === "resources",
  })

  // Fetch certifications
  const { data: certsData, isLoading: certsLoading, refetch: refetchCerts } = useQuery({
    queryKey: ["staff-makerspace-certifications", certStatusFilter],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, page: 1, per_page: 50 }
      return await getStaffCertifications(token, {
        ...(certStatusFilter ? { status: certStatusFilter } : {}),
        per_page: 50,
      })
    },
    enabled: !!token && activeTab === "certifications",
  })

  // Fetch expiring certifications
  const { data: expiringCertsData } = useQuery({
    queryKey: ["staff-makerspace-expiring-certs"],
    queryFn: async () => {
      if (!token) return []
      return await getExpiringCertifications(token, 30)
    },
    enabled: !!token && activeTab === "certifications",
  })

  // Fetch certification types for reference
  const { data: certTypesData } = useQuery({
    queryKey: ["makerspace-certification-types"],
    queryFn: () => getCertificationTypes(),
    enabled: activeTab === "certifications",
  })

  // Job actions
  const startJobMutation = useMutation({
    mutationFn: async (jobId: number) => {
      if (!token) throw new Error("Not authenticated")
      return await fetchApi(`/staff/makerspace/jobs/${jobId}/start`, { method: "POST", token })
    },
    onSuccess: () => {
      toast.success("Job started")
      queryClient.invalidateQueries({ queryKey: ["staff-makerspace-queue"] })
      setSelectedJob(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const completeJobMutation = useMutation({
    mutationFn: async (jobId: number) => {
      if (!token) throw new Error("Not authenticated")
      return await fetchApi(`/staff/makerspace/jobs/${jobId}/complete`, {
        method: "POST",
        token,
        body: {
          actual_print_time_minutes: 60,
          actual_material_grams: "50.00",
        },
      })
    },
    onSuccess: () => {
      toast.success("Job completed")
      queryClient.invalidateQueries({ queryKey: ["staff-makerspace-queue"] })
      setSelectedJob(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const readyPickupMutation = useMutation({
    mutationFn: async (jobId: number) => {
      if (!token) throw new Error("Not authenticated")
      return await fetchApi(`/staff/makerspace/jobs/${jobId}/ready-pickup`, { method: "POST", token })
    },
    onSuccess: () => {
      toast.success(t('staffMakerspace.jobMarkedReadyForPickup'))
      queryClient.invalidateQueries({ queryKey: ["staff-makerspace-queue"] })
      setSelectedJob(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const pickupMutation = useMutation({
    mutationFn: async (jobId: number) => {
      if (!token) throw new Error("Not authenticated")
      return await fetchApi(`/staff/makerspace/jobs/${jobId}/pickup`, { method: "POST", token, body: {} })
    },
    onSuccess: () => {
      toast.success("Job picked up")
      queryClient.invalidateQueries({ queryKey: ["staff-makerspace-queue"] })
      setSelectedJob(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Certification actions
  const suspendCertMutation = useMutation({
    mutationFn: async ({ certId, reason }: { certId: number; reason: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await suspendCertification(token, certId, reason)
    },
    onSuccess: () => {
      toast.success("Certification suspended")
      queryClient.invalidateQueries({ queryKey: ["staff-makerspace-certifications"] })
      queryClient.invalidateQueries({ queryKey: ["staff-makerspace-expiring-certs"] })
      setSuspendModalCert(null)
      setSuspendReason("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const reinstateCertMutation = useMutation({
    mutationFn: async (certId: number) => {
      if (!token) throw new Error("Not authenticated")
      return await reinstateCertification(token, certId)
    },
    onSuccess: () => {
      toast.success("Certification reinstated")
      queryClient.invalidateQueries({ queryKey: ["staff-makerspace-certifications"] })
      queryClient.invalidateQueries({ queryKey: ["staff-makerspace-expiring-certs"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Calculate certification stats
  const certStats = {
    active: certsData?.items?.filter((c: StaffCertificationListItem) => c.status === EntityStatus.ACTIVE).length || 0,
    pending: certsData?.items?.filter((c: StaffCertificationListItem) => c.status === WorkflowStatus.PENDING).length || 0,
    expiring: expiringCertsData?.length || 0,
    suspended: certsData?.items?.filter((c: StaffCertificationListItem) => c.status === "suspended").length || 0,
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "queue", label: "Job Queue", icon: <Clock className="w-4 h-4" /> },
    { id: "resources", label: "Resources", icon: <Cpu className="w-4 h-4" /> },
    { id: "certifications", label: "Certifications", icon: <FileCheck className="w-4 h-4" /> },
    { id: "inventory", label: "Consumables", icon: <Package className="w-4 h-4" /> },
    { id: "incidents", label: "Incidents", icon: <AlertTriangle className="w-4 h-4" /> },
    { id: "reports", label: "Reports", icon: <BarChart3 className="w-4 h-4" /> },
  ]

  const getJobActions = (job: QueueJob) => {
    switch (job.status) {
      case "approved":
      case "queued":
        return (
          <button
            onClick={() => startJobMutation.mutate(job.id)}
            disabled={startJobMutation.isPending}
            className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm"
          >
            <Play className="w-3 h-3" /> Start
          </button>
        )
      case "in_progress":
        return (
          <button
            onClick={() => completeJobMutation.mutate(job.id)}
            disabled={completeJobMutation.isPending}
            className="flex items-center gap-1 px-3 py-1.5 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg text-sm"
          >
            <CheckCircle className="w-3 h-3" /> Complete
          </button>
        )
      case "completed":
        return (
          <button
            onClick={() => readyPickupMutation.mutate(job.id)}
            disabled={readyPickupMutation.isPending}
            className="flex items-center gap-1 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm"
          >
            <Truck className="w-3 h-3" /> Ready Pickup
          </button>
        )
      case "ready_pickup":
        return (
          <button
            onClick={() => pickupMutation.mutate(job.id)}
            disabled={pickupMutation.isPending}
            className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm"
          >
            <CheckCircle className="w-3 h-3" /> Mark Picked Up
          </button>
        )
      default:
        return null
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    )
  }

  if (!user || user.role === "PATRON") return <></>

  return (
    <StaffLayout title="Makerspace Management">
      <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
                <Cpu className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
              </div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                Makerspace Management
              </h1>
            </div>
            <button
              onClick={() => refetchQueue()}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-brand-cream dark:bg-earth-800 hover:bg-brand-border dark:hover:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {/* Tabs */}
          <div className="border-b border-brand-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-brand-accent text-brand-accent dark:text-brand-accent-light"
                      : "border-transparent text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream"
                  }`}
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          {activeTab === "queue" && (
            <div className="space-y-4">
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                  Active Job Queue
                </h3>

                {queueLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                  </div>
                ) : queueData?.items && queueData.items.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm text-brand-dark/70 dark:text-brand-cream/80 border-b border-brand-border dark:border-earth-700">
                          <th className="pb-3 font-medium">Job #</th>
                          <th className="pb-3 font-medium">Project</th>
                          <th className="pb-3 font-medium">Patron</th>
                          <th className="pb-3 font-medium">Status</th>
                          <th className="pb-3 font-medium">Est. Time</th>
                          <th className="pb-3 font-medium">Resource</th>
                          <th className="pb-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {queueData.items.map((job) => (
                          <tr
                            key={job.id}
                            className="hover:bg-brand-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                          >
                            <td className="py-3 font-mono text-sm text-brand-dark dark:text-brand-cream">
                              {job.job_number}
                            </td>
                            <td className="py-3 text-sm text-brand-dark dark:text-brand-cream">
                              {job.project_name}
                            </td>
                            <td className="py-3 text-sm text-brand-dark/80 dark:text-brand-cream/80">
                              {job.user_name || "Unknown"}
                            </td>
                            <td className="py-3">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(
                                  job.status as unknown
                                )}`}
                              >
                                {formatStatus(job.status)}
                              </span>
                            </td>
                            <td className="py-3 text-sm text-brand-dark/80 dark:text-brand-cream/80">
                              {job.estimated_print_time_minutes
                                ? `${Math.floor(job.estimated_print_time_minutes / 60)}h ${
                                    job.estimated_print_time_minutes % 60
                                  }m`
                                : "-"}
                            </td>
                            <td className="py-3 text-sm text-brand-dark/80 dark:text-brand-cream/80">
                              {job.resource_name || "-"}
                            </td>
                            <td className="py-3">{getJobActions(job)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                    <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>{t('staffMakerspace.noJobsInQueue')}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "resources" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                  Equipment & Resources
                </h3>
                <button className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg text-sm">
                  <Plus className="w-4 h-4" /> Add Resource
                </button>
              </div>

              {resourcesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                </div>
              ) : resourcesData?.items && resourcesData.items.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {resourcesData.items.map((resource) => (
                    <div
                      key={resource.id}
                      className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-brand-dark dark:text-brand-cream">
                          {resource.name}
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(
                            resource.status
                          )}`}
                        >
                          {formatStatus(resource.status)}
                        </span>
                      </div>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-2">
                        {formatResourceType(resource.resource_type)}
                      </p>
                      {resource.location && (
                        <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
                          {resource.location}
                        </p>
                      )}
                      <div className="mt-3 pt-3 border-t border-brand-border dark:border-earth-700 flex justify-between items-center">
                        <span className="text-sm font-medium text-brand-accent dark:text-brand-accent-light">
                          ${resource.hourly_cost}/hr
                        </span>
                        {resource.requires_certification && (
                          <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70 flex items-center gap-1">
                            <FileCheck className="w-3 h-3" /> Cert Required
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                  <Cpu className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No resources configured</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "certifications" && (
            <div className="space-y-4">
              {/* Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <button
                  onClick={() => setCertStatusFilter("active")}
                  className={`bg-brand-white dark:bg-earth-800 rounded-xl p-4 border text-center transition-colors ${
                    certStatusFilter === "active"
                      ? "border-green-500 ring-2 ring-green-500/20"
                      : "border-brand-border dark:border-earth-700 hover:border-green-300"
                  }`}
                >
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">{certStats.active}</p>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">Active</p>
                </button>
                <button
                  onClick={() => setCertStatusFilter("pending")}
                  className={`bg-brand-white dark:bg-earth-800 rounded-xl p-4 border text-center transition-colors ${
                    certStatusFilter === "pending"
                      ? "border-yellow-500 ring-2 ring-yellow-500/20"
                      : "border-brand-border dark:border-earth-700 hover:border-yellow-300"
                  }`}
                >
                  <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{certStats.pending}</p>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">Pending</p>
                </button>
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700 text-center">
                  <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{certStats.expiring}</p>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">Expiring Soon</p>
                </div>
                <button
                  onClick={() => setCertStatusFilter("suspended")}
                  className={`bg-brand-white dark:bg-earth-800 rounded-xl p-4 border text-center transition-colors ${
                    certStatusFilter === "suspended"
                      ? "border-red-500 ring-2 ring-red-500/20"
                      : "border-brand-border dark:border-earth-700 hover:border-red-300"
                  }`}
                >
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">{certStats.suspended}</p>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">Suspended</p>
                </button>
              </div>

              {/* Filter Controls */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-brand-dark/70 dark:text-brand-cream/80">Status:</label>
                    <select
                      value={certStatusFilter}
                      onChange={(e) => setCertStatusFilter(e.target.value as CertificationStatus | "")}
                      aria-label={t('staffMakerspace.filterByCertificationStatus')}
                      className="px-3 py-1.5 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-900 text-sm text-brand-dark dark:text-brand-cream"
                    >
                      <option value="">All</option>
                      <option value="active">Active</option>
                      <option value="pending">Pending</option>
                      <option value="expired">Expired</option>
                      <option value="suspended">Suspended</option>
                      <option value="revoked">Revoked</option>
                    </select>
                  </div>
                  <button
                    onClick={() => refetchCerts()}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm bg-brand-cream dark:bg-earth-700 hover:bg-brand-border dark:hover:bg-earth-600 text-brand-dark dark:text-brand-cream rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" /> Refresh
                  </button>
                  {certStatusFilter && (
                    <button
                      onClick={() => setCertStatusFilter("")}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream"
                    >
                      <XCircle className="w-4 h-4" /> Clear Filter
                    </button>
                  )}
                </div>
              </div>

              {/* Certifications Table */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                  Patron Certifications {certsData?.total ? `(${certsData.total})` : ""}
                </h3>

                {certsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                  </div>
                ) : certsData?.items && certsData.items.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm text-brand-dark/70 dark:text-brand-cream/80 border-b border-brand-border dark:border-earth-700">
                          <th className="pb-3 font-medium">Patron</th>
                          <th className="pb-3 font-medium">Certification</th>
                          <th className="pb-3 font-medium">Status</th>
                          <th className="pb-3 font-medium">Certified</th>
                          <th className="pb-3 font-medium">Expires</th>
                          <th className="pb-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {certsData.items.map((cert) => (
                          <tr
                            key={cert.id}
                            className="hover:bg-brand-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                          >
                            <td className="py-3 text-sm text-brand-dark dark:text-brand-cream">
                              {cert.user_name || `User #${cert.user_id}`}
                            </td>
                            <td className="py-3 text-sm text-brand-dark dark:text-brand-cream">
                              {cert.certification_type_name || `Type #${cert.certification_type_id}`}
                            </td>
                            <td className="py-3">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getCertificationStatusColor(
                                  cert.status
                                )}`}
                              >
                                {cert.status.charAt(0).toUpperCase() + cert.status.slice(1)}
                              </span>
                            </td>
                            <td className="py-3 text-sm text-brand-dark/80 dark:text-brand-cream/80">
                              {cert.certified_at
                                ? new Date(cert.certified_at).toLocaleDateString()
                                : "-"}
                            </td>
                            <td className="py-3 text-sm text-brand-dark/80 dark:text-brand-cream/80">
                              {cert.expires_at
                                ? new Date(cert.expires_at).toLocaleDateString()
                                : "-"}
                            </td>
                            <td className="py-3">
                              <div className="flex items-center gap-2">
                                {cert.status === "active" && (
                                  <button
                                    onClick={() => setSuspendModalCert(cert)}
                                    className="flex items-center gap-1 px-2 py-1 text-xs bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-700 dark:text-red-400 rounded"
                                  >
                                    <Pause className="w-3 h-3" /> Suspend
                                  </button>
                                )}
                                {cert.status === "suspended" && (
                                  <button
                                    onClick={() => reinstateCertMutation.mutate(cert.id)}
                                    disabled={reinstateCertMutation.isPending}
                                    className="flex items-center gap-1 px-2 py-1 text-xs bg-green-100 hover:bg-green-200 dark:bg-green-900/30 dark:hover:bg-green-900/50 text-green-700 dark:text-green-400 rounded"
                                  >
                                    <Play className="w-3 h-3" /> Reinstate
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
                  <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                    <FileCheck className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No certifications found</p>
                  </div>
                )}
              </div>

              {/* Expiring Soon Warning */}
              {expiringCertsData && expiringCertsData.length > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-400 mb-3">
                    <AlertTriangle className="w-5 h-5" />
                    <span className="font-medium">{t('staffMakerspace.certificationsExpiringWithinDays')}</span>
                  </div>
                  <div className="space-y-2">
                    {expiringCertsData.slice(0, 5).map((cert) => (
                      <div
                        key={cert.id}
                        className="flex items-center justify-between text-sm text-yellow-700 dark:text-yellow-500"
                      >
                        <span>
                          {cert.user_name || `User #${cert.user_id}`} - {cert.certification_type_name}
                        </span>
                        <span>
                          Expires: {cert.expires_at ? new Date(cert.expires_at).toLocaleDateString() : "-"}
                        </span>
                      </div>
                    ))}
                    {expiringCertsData.length > 5 && (
                      <p className="text-sm text-yellow-600 dark:text-yellow-500 mt-2">
                        And {expiringCertsData.length - 5} more...
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Suspend Modal */}
              {suspendModalCert && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full mx-4 shadow-lg">
                    <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Suspend Certification
                    </h3>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                      Suspending certification for{" "}
                      <strong>{suspendModalCert.user_name || `User #${suspendModalCert.user_id}`}</strong>{" "}
                      ({suspendModalCert.certification_type_name})
                    </p>
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                        Reason for suspension *
                      </label>
                      <textarea
                        value={suspendReason}
                        onChange={(e) => setSuspendReason(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream text-sm"
                        rows={3}
                        placeholder="e.g., Safety violation, equipment misuse..."
                      />
                    </div>
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => {
                          setSuspendModalCert(null)
                          setSuspendReason("")
                        }}
                        className="px-4 py-2 text-sm text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => {
                          if (suspendReason.trim()) {
                            suspendCertMutation.mutate({
                              certId: suspendModalCert.id,
                              reason: suspendReason.trim(),
                            })
                          }
                        }}
                        disabled={!suspendReason.trim() || suspendCertMutation.isPending}
                        className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg"
                      >
                        {suspendCertMutation.isPending ? "Suspending..." : "Suspend"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "inventory" && (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                  Consumables Inventory
                </h3>
                <button className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg text-sm">
                  <Plus className="w-4 h-4" /> Add Item
                </button>
              </div>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                Track filament, vinyl, resin, and other consumable materials.
              </p>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-400">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-medium">Low Stock Alert</span>
                </div>
                <p className="text-sm text-yellow-700 dark:text-yellow-500 mt-1">
                  No low stock items configured yet.
                </p>
              </div>
            </div>
          )}

          {activeTab === "incidents" && (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                  Safety Incidents
                </h3>
                <button className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm">
                  <AlertTriangle className="w-4 h-4" /> Report Incident
                </button>
              </div>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Log and track safety incidents, injuries, and equipment damage.
              </p>
              <div className="mt-4 text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No incidents reported</p>
              </div>
            </div>
          )}

          {activeTab === "reports" && (
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                  <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80 mb-2">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-sm">Revenue (MTD)</span>
                  </div>
                  <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">$0.00</p>
                </div>
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                  <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80 mb-2">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm">Hours Used (MTD)</span>
                  </div>
                  <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">0</p>
                </div>
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                  <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80 mb-2">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm">Reservations (MTD)</span>
                  </div>
                  <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">0</p>
                </div>
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                  <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80 mb-2">
                    <Users className="w-4 h-4" />
                    <span className="text-sm">Jobs Completed (MTD)</span>
                  </div>
                  <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">0</p>
                </div>
              </div>

              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                  Generate Reports
                </h3>
                <div className="grid md:grid-cols-3 gap-4">
                  <button className="flex items-center justify-between p-4 bg-brand-cream dark:bg-earth-700/50 rounded-lg hover:bg-brand-border dark:hover:bg-earth-700 transition-colors">
                    <div className="text-left">
                      <p className="font-medium text-brand-dark dark:text-brand-cream">
                        Utilization Report
                      </p>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                        Equipment usage statistics
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40" />
                  </button>
                  <button className="flex items-center justify-between p-4 bg-brand-cream dark:bg-earth-700/50 rounded-lg hover:bg-brand-border dark:hover:bg-earth-700 transition-colors">
                    <div className="text-left">
                      <p className="font-medium text-brand-dark dark:text-brand-cream">Revenue Report</p>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                        Income breakdown
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40" />
                  </button>
                  <button className="flex items-center justify-between p-4 bg-brand-cream dark:bg-earth-700/50 rounded-lg hover:bg-brand-border dark:hover:bg-earth-700 transition-colors">
                    <div className="text-left">
                      <p className="font-medium text-brand-dark dark:text-brand-cream">Incident Report</p>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                        Safety incident summary
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/40" />
                  </button>
                </div>
      </div>
      </div>
          )}
      </div>
    </StaffLayout>
  )
}
