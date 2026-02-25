import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../contexts/AuthContext"
import { ApprovalStatus, EntityStatus } from "@/constants/statuses"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  Home, Loader2, Search, Plus, Clock, Calendar, Users, AlertTriangle,
  Package, BarChart3, Truck, RefreshCw, MapPin, Star, Phone, BookOpen,
  Play, Pause, X, Heart, ClipboardList, UserCheck
} from "lucide-react"
import toast from "react-hot-toast"
import {
  listApplications,
  listEnrollments,
  listDeliveries,
  listRoutes,
  getHomeDeliverySummary,
  reviewApplication,
  createEnrollment,
  updateEnrollmentStatus,
  createDelivery,
  updateDeliveryStatus,
  createRoute,
  updateRouteStatus,
  optimizeRoute,
  getFeedbackRequiringFollowup,
  completeFeedbackFollowup,
  getSatisfactionMetrics,
  getVolunteerRecognition,
  listVolunteers,
  HomeDeliveryApplication,
  HomeDeliveryApplicationStatus,
  HomeDeliveryEnrollmentStatus,
  DeliveryStatus,
  RouteStatus,
} from "../api/homeDeliveryApi"

type TabId = "applications" | "patrons" | "deliveries" | "routes" | "schedule" | "reports"

export default function StaffHomeDeliveryPage(): React.ReactElement {
  const { user, token, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabId>("applications")
  const [searchQuery, setSearchQuery] = useState("")

  // Filter states
  const [appStatusFilter, setAppStatusFilter] = useState<HomeDeliveryApplicationStatus | "">("")
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState<DeliveryStatus | "">("")
  const [routeStatusFilter, setRouteStatusFilter] = useState<RouteStatus | "">("")
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState<HomeDeliveryEnrollmentStatus | "">("")

  // Modal states
  const [showApplicationModal, setShowApplicationModal] = useState(false)
  const [showDeliveryModal, setShowDeliveryModal] = useState(false)
  const [showRouteModal, setShowRouteModal] = useState(false)

  // Selected items
  const [selectedApplication, setSelectedApplication] = useState<HomeDeliveryApplication | null>(null)

  // Form states
  const [reviewNotes, setReviewNotes] = useState("")
  const [denialReason, setDenialReason] = useState("")
  const [newDeliveryDate, setNewDeliveryDate] = useState("")
  const [newDeliveryEnrollmentId, setNewDeliveryEnrollmentId] = useState<number | null>(null)
  const [newRouteName, setNewRouteName] = useState("")
  const [newRouteDate, setNewRouteDate] = useState("")
  const [newRouteVolunteerId, setNewRouteVolunteerId] = useState<number | null>(null)

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, user, navigate])

  // Queries
  const { data: summary, isLoading: summaryLoading, refetch: refetchSummary } = useQuery({
    queryKey: ["home-delivery-summary"],
    queryFn: getHomeDeliverySummary,
    enabled: !!token,
  })

  const { data: applicationsData, isLoading: applicationsLoading, refetch: refetchApplications } = useQuery({
    queryKey: ["home-delivery-applications", appStatusFilter, searchQuery],
    queryFn: () => listApplications({
      ...(appStatusFilter ? { status: appStatusFilter } : {}),
      ...(searchQuery ? { search: searchQuery } : {}),
      limit: 100,
    }),
    enabled: !!token && activeTab === "applications",
  })

  const { data: enrollmentsData, isLoading: enrollmentsLoading, refetch: refetchEnrollments } = useQuery({
    queryKey: ["home-delivery-enrollments", enrollmentStatusFilter, searchQuery],
    queryFn: () => listEnrollments({
      ...(enrollmentStatusFilter ? { status: enrollmentStatusFilter } : {}),
      ...(searchQuery ? { search: searchQuery } : {}),
      limit: 100,
    }),
    enabled: !!token && (activeTab === "patrons" || activeTab === "schedule"),
  })

  const { data: deliveriesData, isLoading: deliveriesLoading, refetch: refetchDeliveries } = useQuery({
    queryKey: ["home-delivery-deliveries", deliveryStatusFilter, searchQuery],
    queryFn: () => listDeliveries({
      ...(deliveryStatusFilter ? { status: deliveryStatusFilter } : {}),
      ...(searchQuery ? { search: searchQuery } : {}),
      limit: 100,
    }),
    enabled: !!token && (activeTab === "deliveries" || activeTab === "schedule"),
  })

  const { data: routesData, isLoading: routesLoading, refetch: refetchRoutes } = useQuery({
    queryKey: ["home-delivery-routes", routeStatusFilter],
    queryFn: () => listRoutes({
      ...(routeStatusFilter ? { status: routeStatusFilter } : {}),
      limit: 100,
    }),
    enabled: !!token && (activeTab === "routes" || activeTab === "schedule"),
  })

  const { data: volunteersData } = useQuery({
    queryKey: ["home-delivery-volunteers"],
    queryFn: () => listVolunteers({ status: "active", limit: 100 }),
    enabled: !!token,
  })

  const { data: feedbackRequiringFollowup } = useQuery({
    queryKey: ["home-delivery-feedback-followup"],
    queryFn: getFeedbackRequiringFollowup,
    enabled: !!token && activeTab === "reports",
  })

  const { data: satisfactionMetrics } = useQuery({
    queryKey: ["home-delivery-satisfaction-metrics"],
    queryFn: getSatisfactionMetrics,
    enabled: !!token && activeTab === "reports",
  })

  const { data: volunteerRecognition } = useQuery({
    queryKey: ["home-delivery-volunteer-recognition"],
    queryFn: getVolunteerRecognition,
    enabled: !!token && activeTab === "reports",
  })

  // Mutations
  const reviewApplicationMutation = useMutation({
    mutationFn: ({ id, status, notes, reason }: { id: number; status: HomeDeliveryApplicationStatus; notes?: string; reason?: string }) =>
      reviewApplication(id, {
        status,
        ...(notes ? { review_notes: notes } : {}),
        ...(reason ? { denial_reason: reason } : {}),
      }),
    onSuccess: () => {
      toast.success("Application reviewed")
      refetchApplications()
      refetchSummary()
      setShowApplicationModal(false)
      setSelectedApplication(null)
      setReviewNotes("")
      setDenialReason("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const createEnrollmentMutation = useMutation({
    mutationFn: (applicationId: number) => createEnrollment({ application_id: applicationId }),
    onSuccess: () => {
      toast.success("Enrollment created")
      refetchEnrollments()
      refetchApplications()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateEnrollmentStatusMutation = useMutation({
    mutationFn: ({ id, status, reason }: { id: number; status: HomeDeliveryEnrollmentStatus; reason?: string }) =>
      updateEnrollmentStatus(id, {
        status,
        ...(reason ? { pause_reason: reason } : {}),
      }),
    onSuccess: () => {
      toast.success("Enrollment status updated")
      refetchEnrollments()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const createDeliveryMutation = useMutation({
    mutationFn: ({ enrollmentId, date }: { enrollmentId: number; date: string }) =>
      createDelivery({ enrollment_id: enrollmentId, scheduled_date: date }),
    onSuccess: () => {
      toast.success("Delivery scheduled")
      refetchDeliveries()
      setShowDeliveryModal(false)
      setNewDeliveryEnrollmentId(null)
      setNewDeliveryDate("")
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateDeliveryStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: DeliveryStatus }) =>
      updateDeliveryStatus(id, { status }),
    onSuccess: () => {
      toast.success("Delivery status updated")
      refetchDeliveries()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const createRouteMutation = useMutation({
    mutationFn: ({ name, date, volunteerId }: { name: string; date: string; volunteerId?: number }) =>
      createRoute({ name, date, ...(volunteerId ? { volunteer_id: volunteerId } : {}) }),
    onSuccess: () => {
      toast.success("Route created")
      refetchRoutes()
      setShowRouteModal(false)
      setNewRouteName("")
      setNewRouteDate("")
      setNewRouteVolunteerId(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateRouteStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: RouteStatus }) =>
      updateRouteStatus(id, { status }),
    onSuccess: () => {
      toast.success("Route status updated")
      refetchRoutes()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const optimizeRouteMutation = useMutation({
    mutationFn: (routeId: number) => optimizeRoute(routeId),
    onSuccess: () => {
      toast.success("Route optimized")
      refetchRoutes()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const completeFeedbackFollowupMutation = useMutation({
    mutationFn: ({ id, notes }: { id: number; notes: string }) =>
      completeFeedbackFollowup(id, notes),
    onSuccess: () => {
      toast.success("Follow-up completed")
      queryClient.invalidateQueries({ queryKey: ["home-delivery-feedback-followup"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const handleRefresh = () => {
    refetchSummary()
    if (activeTab === "applications") refetchApplications()
    if (activeTab === "patrons") refetchEnrollments()
    if (activeTab === "deliveries") refetchDeliveries()
    if (activeTab === "routes") refetchRoutes()
    if (activeTab === "schedule") {
      refetchEnrollments()
      refetchDeliveries()
      refetchRoutes()
    }
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "applications", label: "Applications", icon: <ClipboardList className="w-4 h-4" />, badge: summary?.pending_applications },
    { id: "patrons", label: "Active Patrons", icon: <Users className="w-4 h-4" /> },
    { id: "deliveries", label: "Deliveries", icon: <Truck className="w-4 h-4" /> },
    { id: "routes", label: "Routes", icon: <MapPin className="w-4 h-4" /> },
    { id: "schedule", label: "Schedule", icon: <Calendar className="w-4 h-4" /> },
    { id: "reports", label: "Reports", icon: <BarChart3 className="w-4 h-4" /> },
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
      case "approved":
      case "delivered":
      case "completed":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
      case "pending":
      case "pending_approval":
      case "scheduled":
      case "draft":
      case "planned":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
      case "denied":
      case "terminated":
      case "cancelled":
      case "delivery_failed":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
      case "paused":
      case "under_review":
      case "items_selected":
      case "packed":
      case "in_progress":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
      case "out_for_delivery":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
      default:
        return "bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300"
    }
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!user || user.role === "PATRON") return <></>

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="home-delivery" />
        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
                <Home className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  HomeDelivery Delivery Service
                </h1>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Manage applications, patrons, and deliveries
                </p>
              </div>
            </div>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {/* Summary Stats */}
          {!summaryLoading && summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <Users className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{summary.active_enrolled_patrons}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Active Patrons</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <ClipboardList className="w-8 h-8 text-yellow-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{summary.pending_applications}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Pending Apps</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <Truck className="w-8 h-8 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{summary.total_deliveries_this_month}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Deliveries (MTD)</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <Heart className="w-8 h-8 text-red-500" />
                  <div>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{summary.active_volunteers}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Volunteers</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="border-b border-lsc-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
                      : "border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream"
                  }`}
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="px-2 py-0.5 text-xs bg-red-500 text-white rounded-full">{tab.badge}</span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Applications Tab */}
          {activeTab === "applications" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40" />
                    <input
                      type="text"
                      placeholder="Search patrons..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label="Search patron applications"
                      className="w-full pl-10 pr-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <select
                    value={appStatusFilter}
                    onChange={(e) => setAppStatusFilter(e.target.value as HomeDeliveryApplicationStatus | "")}
                    aria-label="Filter by application status"
                    className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="under_review">Under Review</option>
                    <option value="approved">Approved</option>
                    <option value="denied">Denied</option>
                    <option value="waitlisted">Waitlisted</option>
                  </select>
                </div>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {applicationsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : applicationsData?.applications && applicationsData.applications.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3 font-medium">Patron</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Submitted</th>
                          <th className="px-4 py-3 font-medium">Frequency</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {applicationsData.applications.map((app) => (
                          <tr key={app.id} className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors">
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{app.patron_name}</p>
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{app.patron_library_card}</p>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                                {app.status.replace("_", " ")}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatDate(app.submitted_at)}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80 capitalize">
                              {app.preferred_frequency.replace("_", " ")}
                            </td>
                            <td className="px-4 py-3">
                              {app.status === ApprovalStatus.PENDING && (
                                <button
                                  onClick={() => {
                                    setSelectedApplication(app)
                                    setShowApplicationModal(true)
                                  }}
                                  className="px-3 py-1.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm"
                                >
                                  Review
                                </button>
                              )}
                              {app.status === ApprovalStatus.APPROVED && (
                                <button
                                  onClick={() => createEnrollmentMutation.mutate(app.id)}
                                  disabled={createEnrollmentMutation.isPending}
                                  className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm"
                                >
                                  Enroll
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No applications found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Active Patrons Tab */}
          {activeTab === "patrons" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40" />
                    <input
                      type="text"
                      placeholder="Search patrons..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label="Search enrolled patrons"
                      className="w-full pl-10 pr-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <select
                    value={enrollmentStatusFilter}
                    onChange={(e) => setEnrollmentStatusFilter(e.target.value as HomeDeliveryEnrollmentStatus | "")}
                    aria-label="Filter by enrollment status"
                    className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="suspended">Suspended</option>
                    <option value="terminated">Terminated</option>
                  </select>
                </div>
              </div>

              {enrollmentsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                </div>
              ) : enrollmentsData?.enrollments && enrollmentsData.enrollments.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {enrollmentsData.enrollments.map((enrollment) => (
                    <div
                      key={enrollment.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{enrollment.patron_name}</h3>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{enrollment.patron_library_card}</p>
                        </div>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(enrollment.status)}`}>
                          {enrollment.status}
                        </span>
                      </div>

                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                          <Calendar className="w-4 h-4" />
                          <span className="capitalize">{enrollment.delivery_frequency.replace("_", " ")} delivery</span>
                        </div>
                        <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                          <Phone className="w-4 h-4" />
                          <span>{enrollment.contact_phone}</span>
                        </div>
                        {enrollment.assigned_volunteer_name && (
                          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                            <UserCheck className="w-4 h-4" />
                            <span>{enrollment.assigned_volunteer_name}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                          <Truck className="w-4 h-4" />
                          <span>{enrollment.total_deliveries} total deliveries</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700 flex justify-between items-center">
                        <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                          Next: {enrollment.next_scheduled_delivery ? formatDate(enrollment.next_scheduled_delivery) : "Not scheduled"}
                        </span>
                        <div className="flex gap-2">
                          {enrollment.status === EntityStatus.ACTIVE && (
                            <button
                              onClick={() => updateEnrollmentStatusMutation.mutate({ id: enrollment.id, status: "paused" })}
                              className="p-1.5 text-yellow-600 hover:bg-yellow-50 dark:bg-yellow-900/20 dark:hover:bg-yellow-900/20 rounded"
                              title="Pause"
                            >
                              <Pause className="w-4 h-4" />
                            </button>
                          )}
                          {enrollment.status === "paused" && (
                            <button
                              onClick={() => updateEnrollmentStatusMutation.mutate({ id: enrollment.id, status: "active" })}
                              className="p-1.5 text-green-600 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20 rounded"
                              title="Resume"
                            >
                              <Play className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setNewDeliveryEnrollmentId(enrollment.id)
                              setShowDeliveryModal(true)
                            }}
                            className="px-2 py-1 text-xs bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded"
                          >
                            Schedule
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No enrolled patrons found</p>
                </div>
              )}
            </div>
          )}

          {/* Deliveries Tab */}
          {activeTab === "deliveries" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40" />
                    <input
                      type="text"
                      placeholder="Search patrons..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label="Search deliveries"
                      className="w-full pl-10 pr-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <select
                    value={deliveryStatusFilter}
                    onChange={(e) => setDeliveryStatusFilter(e.target.value as DeliveryStatus | "")}
                    aria-label="Filter by delivery status"
                    className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All Statuses</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="items_selected">Items Selected</option>
                    <option value="packed">Packed</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="delivery_failed">Failed</option>
                  </select>
                </div>
                <button
                  onClick={() => setShowDeliveryModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                >
                  <Plus className="w-4 h-4" /> Schedule Delivery
                </button>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {deliveriesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : deliveriesData?.deliveries && deliveriesData.deliveries.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3 font-medium">Patron</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Scheduled</th>
                          <th className="px-4 py-3 font-medium">Items</th>
                          <th className="px-4 py-3 font-medium">Route</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {deliveriesData.deliveries.map((delivery) => (
                          <tr key={delivery.id} className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors">
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{delivery.patron_name}</p>
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{delivery.patron_library_card}</p>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(delivery.status)}`}>
                                {delivery.status.replace(/_/g, " ")}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatDate(delivery.scheduled_date)}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {delivery.items_count}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {delivery.route_name || "-"}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex gap-1">
                                {delivery.status === "scheduled" && (
                                  <button
                                    onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: "items_selected" })}
                                    className="px-2 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded"
                                  >
                                    Select Items
                                  </button>
                                )}
                                {delivery.status === "items_selected" && (
                                  <button
                                    onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: "packed" })}
                                    className="px-2 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded"
                                  >
                                    Pack
                                  </button>
                                )}
                                {delivery.status === "packed" && (
                                  <button
                                    onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: "out_for_delivery" })}
                                    className="px-2 py-1 text-xs bg-purple-600 hover:bg-purple-700 text-white rounded"
                                  >
                                    Dispatch
                                  </button>
                                )}
                                {delivery.status === "out_for_delivery" && (
                                  <button
                                    onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: "delivered" })}
                                    className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded"
                                  >
                                    Delivered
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
                  <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <Truck className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No deliveries found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Routes Tab */}
          {activeTab === "routes" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <select
                  value={routeStatusFilter}
                  onChange={(e) => setRouteStatusFilter(e.target.value as RouteStatus | "")}
                  aria-label="Filter by route status"
                  className="px-4 py-2 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">All Statuses</option>
                  <option value="draft">Draft</option>
                  <option value="planned">Planned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
                <button
                  onClick={() => setShowRouteModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                >
                  <Plus className="w-4 h-4" /> Create Route
                </button>
              </div>

              {routesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                </div>
              ) : routesData?.routes && routesData.routes.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {routesData.routes.map((route) => (
                    <div
                      key={route.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{route.name}</h3>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{formatDate(route.date)}</p>
                        </div>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(route.status)}`}>
                          {route.status.replace("_", " ")}
                        </span>
                      </div>

                      <div className="space-y-2 text-sm">
                        {route.volunteer_name && (
                          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                            <UserCheck className="w-4 h-4" />
                            <span>{route.volunteer_name}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                          <Truck className="w-4 h-4" />
                          <span>{route.completed_stops}/{route.total_stops} stops completed</span>
                        </div>
                        <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                          <Package className="w-4 h-4" />
                          <span>{route.total_items} total items</span>
                        </div>
                        {route.estimated_duration_minutes && (
                          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                            <Clock className="w-4 h-4" />
                            <span>{route.estimated_duration_minutes} min estimated</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-2">
                        {route.status === ApprovalStatus.DRAFT && (
                          <>
                            <button
                              onClick={() => optimizeRouteMutation.mutate(route.id)}
                              className="px-2 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded"
                            >
                              Optimize
                            </button>
                            <button
                              onClick={() => updateRouteStatusMutation.mutate({ id: route.id, status: "planned" })}
                              className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded"
                            >
                              Finalize
                            </button>
                          </>
                        )}
                        {route.status === "planned" && (
                          <button
                            onClick={() => updateRouteStatusMutation.mutate({ id: route.id, status: "in_progress" })}
                            className="px-2 py-1 text-xs bg-purple-600 hover:bg-purple-700 text-white rounded"
                          >
                            Start Route
                          </button>
                        )}
                        {route.status === "in_progress" && (
                          <button
                            onClick={() => updateRouteStatusMutation.mutate({ id: route.id, status: "completed" })}
                            className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
                  <MapPin className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No routes found</p>
                </div>
              )}
            </div>
          )}

          {/* Schedule Tab */}
          {activeTab === "schedule" && (
            <div className="space-y-6">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Upcoming Deliveries</h3>
                {deliveriesLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : deliveriesData?.deliveries?.filter(d => ["scheduled", "items_selected", "packed", "out_for_delivery"].includes(d.status)).length ? (
                  <div className="space-y-3">
                    {deliveriesData.deliveries
                      .filter(d => ["scheduled", "items_selected", "packed", "out_for_delivery"].includes(d.status))
                      .slice(0, 10)
                      .map((delivery) => (
                        <div key={delivery.id} className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-full flex items-center justify-center">
                              <Truck className="w-5 h-5 text-lsc-orange" />
                            </div>
                            <div>
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{delivery.patron_name}</p>
                              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{formatDate(delivery.scheduled_date)}</p>
                            </div>
                          </div>
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(delivery.status)}`}>
                            {delivery.status.replace(/_/g, " ")}
                          </span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-center text-lsc-dark/70 dark:text-lsc-cream/80 py-4">No upcoming deliveries</p>
                )}
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Active Routes</h3>
                {routesLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : routesData?.routes?.filter(r => ["planned", "in_progress"].includes(r.status)).length ? (
                  <div className="space-y-3">
                    {routesData.routes
                      .filter(r => ["planned", "in_progress"].includes(r.status))
                      .map((route) => (
                        <div key={route.id} className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                              <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{route.name}</p>
                              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                                {route.completed_stops}/{route.total_stops} stops - {route.volunteer_name || "Unassigned"}
                              </p>
                            </div>
                          </div>
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(route.status)}`}>
                            {route.status.replace("_", " ")}
                          </span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-center text-lsc-dark/70 dark:text-lsc-cream/80 py-4">No active routes</p>
                )}
              </div>
            </div>
          )}

          {/* Reports Tab */}
          {activeTab === "reports" && (
            <div className="space-y-6">
              {/* Satisfaction Metrics */}
              {satisfactionMetrics && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Satisfaction Metrics</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                      <Star className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {satisfactionMetrics.overall_ratings.overall?.toFixed(1) || "N/A"}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Overall Rating</p>
                    </div>
                    <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                      <BookOpen className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {satisfactionMetrics.overall_ratings.item_satisfaction?.toFixed(1) || "N/A"}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Item Satisfaction</p>
                    </div>
                    <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                      <Heart className="w-8 h-8 mx-auto mb-2 text-red-500" />
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {satisfactionMetrics.overall_ratings.volunteer_rating?.toFixed(1) || "N/A"}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Volunteer Rating</p>
                    </div>
                    <div className="text-center p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                      <Clock className="w-8 h-8 mx-auto mb-2 text-green-500" />
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {satisfactionMetrics.overall_ratings.timeliness_rating?.toFixed(1) || "N/A"}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Timeliness</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Feedback Requiring Follow-up */}
              {feedbackRequiringFollowup && feedbackRequiringFollowup.length > 0 && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-yellow-500" />
                    Feedback Requiring Follow-up ({feedbackRequiringFollowup.length})
                  </h3>
                  <div className="space-y-3">
                    {feedbackRequiringFollowup.map((feedback) => (
                      <div key={feedback.id} className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm text-lsc-dark dark:text-lsc-cream">{feedback.comments}</p>
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                              Rating: {feedback.overall_rating}/5 - {formatDate(feedback.submitted_at)}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              const notes = prompt("Enter follow-up notes:")
                              if (notes) {
                                completeFeedbackFollowupMutation.mutate({ id: feedback.id, notes })
                              }
                            }}
                            className="px-3 py-1 text-xs bg-yellow-600 hover:bg-yellow-700 text-white rounded"
                          >
                            Complete Follow-up
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Volunteer Recognition */}
              {volunteerRecognition && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Top Volunteers</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">By Hours</h4>
                      <div className="space-y-2">
                        {volunteerRecognition.top_by_hours.slice(0, 5).map((v, i) => (
                          <div key={v.volunteer_id} className="flex items-center justify-between p-2 bg-lsc-cream dark:bg-earth-700/50 rounded">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 bg-lsc-orange text-white text-xs rounded-full flex items-center justify-center">{i + 1}</span>
                              <span className="text-sm text-lsc-dark dark:text-lsc-cream">{v.name}</span>
                            </div>
                            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{v.hours}h</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">By Deliveries</h4>
                      <div className="space-y-2">
                        {volunteerRecognition.top_by_deliveries.slice(0, 5).map((v, i) => (
                          <div key={v.volunteer_id} className="flex items-center justify-between p-2 bg-lsc-cream dark:bg-earth-700/50 rounded">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 bg-green-600 text-white text-xs rounded-full flex items-center justify-center">{i + 1}</span>
                              <span className="text-sm text-lsc-dark dark:text-lsc-cream">{v.name}</span>
                            </div>
                            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{v.deliveries}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Application Review Modal */}
      {showApplicationModal && selectedApplication && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Review Application</h2>
                <button onClick={() => setShowApplicationModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Patron</p>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">{selectedApplication.patron_name}</p>
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Reason for Service</p>
                  <p className="text-lsc-dark dark:text-lsc-cream">{selectedApplication.reason}</p>
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Delivery Address</p>
                  <p className="text-lsc-dark dark:text-lsc-cream">{selectedApplication.delivery_address}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Review Notes</label>
                  <textarea
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    placeholder="Optional notes..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Denial Reason (if denying)</label>
                  <textarea
                    value={denialReason}
                    onChange={(e) => setDenialReason(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    placeholder="Required if denying..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowApplicationModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  Cancel
                </button>
                <button
                  onClick={() => reviewApplicationMutation.mutate({ id: selectedApplication.id, status: "denied", notes: reviewNotes, reason: denialReason })}
                  disabled={reviewApplicationMutation.isPending}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
                >
                  Deny
                </button>
                <button
                  onClick={() => reviewApplicationMutation.mutate({ id: selectedApplication.id, status: "approved", notes: reviewNotes })}
                  disabled={reviewApplicationMutation.isPending}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                >
                  Approve
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Delivery Modal */}
      {showDeliveryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Schedule Delivery</h2>
                <button onClick={() => setShowDeliveryModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Patron</label>
                  <select
                    value={newDeliveryEnrollmentId || ""}
                    onChange={(e) => setNewDeliveryEnrollmentId(Number(e.target.value) || null)}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">Select patron...</option>
                    {enrollmentsData?.enrollments?.filter(e => e.status === EntityStatus.ACTIVE).map((e) => (
                      <option key={e.id} value={e.id}>{e.patron_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={newDeliveryDate}
                    onChange={(e) => setNewDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowDeliveryModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (newDeliveryEnrollmentId && newDeliveryDate) {
                      createDeliveryMutation.mutate({ enrollmentId: newDeliveryEnrollmentId, date: newDeliveryDate })
                    } else {
                      toast.error("Please select a patron and date")
                    }
                  }}
                  disabled={createDeliveryMutation.isPending}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                >
                  Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Route Modal */}
      {showRouteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Create Route</h2>
                <button onClick={() => setShowRouteModal(false)} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Route Name</label>
                  <input
                    type="text"
                    value={newRouteName}
                    onChange={(e) => setNewRouteName(e.target.value)}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                    placeholder="e.g., North Side Route"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Date</label>
                  <input
                    type="date"
                    value={newRouteDate}
                    onChange={(e) => setNewRouteDate(e.target.value)}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Assigned Volunteer (optional)</label>
                  <select
                    value={newRouteVolunteerId || ""}
                    onChange={(e) => setNewRouteVolunteerId(Number(e.target.value) || null)}
                    className="w-full px-3 py-2 bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">No volunteer assigned</option>
                    {volunteersData?.volunteers?.filter(v => v.status === EntityStatus.ACTIVE).map((v) => (
                      <option key={v.id} value={v.id}>{v.user_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowRouteModal(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (newRouteName && newRouteDate) {
                      createRouteMutation.mutate({ name: newRouteName, date: newRouteDate, ...(newRouteVolunteerId ? { volunteerId: newRouteVolunteerId } : {}),})
                    } else {
                      toast.error("Please enter route name and date")
                    }
                  }}
                  disabled={createRouteMutation.isPending}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                >
                  Create Route
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
