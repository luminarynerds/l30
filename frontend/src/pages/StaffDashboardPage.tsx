import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { getStaffDashboardStats, getStaffActivityFeed, StaffDashboardStats, ActivityItem } from "../api/api"
import { getEnhancedDashboardStats } from "@/api/reports-api"
import { EnhancedStatsPanel } from "../components/staff/EnhancedStatsPanel"
import LibraryStatsOverview from "../components/staff/dashboard/LibraryStatsOverview"
import type { EnhancedDashboardStats } from "@/api/reports-api"
import { LayoutDashboard, BookOpen, Users, BookPlus, ArrowRightLeft, Clock, AlertTriangle, Bookmark, UserPlus, Loader2, RefreshCw, Search, LogIn, LogOut, Package, ChevronRight, ChevronDown, Shield, GraduationCap, ShoppingCart, BarChart3, Heart, ShieldCheck, PenTool, Target, Briefcase, Library, FileText, Home, FileX, ListChecks, DoorOpen, Share2, Bell, DollarSign, X, UserCog, Tags, Monitor, ScrollText, Flag, Zap, PartyPopper } from "lucide-react"
import toast from "react-hot-toast"

// Auto-refresh interval in milliseconds (5 minutes)
const AUTO_REFRESH_INTERVAL = 5 * 60 * 1000
const RUSH_ACTIVITY_THRESHOLD = 4

const NON_URGENT_TASKS = [
  "Catalog metadata polish",
  "Long-form report formatting",
  "Non-critical shelf audits"
]

type StaffTab = "dashboard" | "circulation" | "fast-checkout" | "patrons" | "cataloging" | "acquisition" | "inventory" | "training" | "reports" | "analytics" | "sharing-analytics" | "reading" | "indie-review" | "strategic" | "positivity" | "home-delivery" | "lost-damaged" | "staff-picks" | "rooms" | "content-flags" | "patron-segmentation" | "audit-logs" | "sip2"

interface SidebarCategory {
  id: string
  label: string
  icon: React.ReactNode
  items: { id: StaffTab; label: string; icon: React.ReactNode; path: string }[]
}

function StaffSidebar({ activeTab }: { activeTab: StaffTab }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isAdmin = user && ['ADMIN', 'SUPER_ADMIN'].includes(user.role)

  // Track which categories are expanded
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(() => {
    // Start with the category containing the active tab expanded
    const categories: SidebarCategory[] = [
      {
        id: "operations",
        label: "Daily Operations",
        icon: <Briefcase aria-hidden="true" className="w-4 h-4" />,
        items: [
          { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard aria-hidden="true" className="w-5 h-5" />, path: "/staff" },
          { id: "circulation", label: "Circulation", icon: <ArrowRightLeft aria-hidden="true" className="w-5 h-5" />, path: "/staff/circulation" },
          { id: "fast-checkout", label: "⚡ Fast Checkout", icon: <ShoppingCart aria-hidden="true" className="w-5 h-5" />, path: "/staff/checkout/streamlined" },
          { id: "patrons", label: "Patrons", icon: <Users aria-hidden="true" className="w-5 h-5" />, path: "/staff/patrons" },
          { id: "rooms", label: "Rooms", icon: <DoorOpen aria-hidden="true" className="w-5 h-5" />, path: "/staff/rooms" },
          { id: "end-of-day", label: "Close Library", icon: <Clock aria-hidden="true" className="w-5 h-5" />, path: "/staff/end-of-day" },
        ]
      },
      {
        id: "collections",
        label: "Collections",
        icon: <Library aria-hidden="true" className="w-4 h-4" />,
        items: [
          { id: "cataloging", label: "Cataloging", icon: <BookPlus aria-hidden="true" className="w-5 h-5" />, path: "/staff/cataloging" },
          { id: "acquisition", label: "Acquisitions", icon: <ShoppingCart aria-hidden="true" className="w-5 h-5" />, path: "/staff/acquisition" },
          { id: "inventory", label: "Inventory", icon: <Package aria-hidden="true" className="w-5 h-5" />, path: "/staff/inventory" },
          { id: "lost-damaged", label: "Lost & Damaged", icon: <FileX aria-hidden="true" className="w-5 h-5" />, path: "/staff/lost-damaged" },
        ]
      },
      {
        id: "services",
        label: "Patron Services",
        icon: <Heart aria-hidden="true" className="w-4 h-4" />,
        items: [
          { id: "reading", label: "Reading Review", icon: <BookOpen aria-hidden="true" className="w-5 h-5" />, path: "/staff/reading-review" },
          { id: "home-delivery", label: "Home Delivery", icon: <Home aria-hidden="true" className="w-5 h-5" />, path: "/staff/home-delivery" },
          { id: "staff-picks", label: "Staff Picks", icon: <ListChecks aria-hidden="true" className="w-5 h-5" />, path: "/staff/picks" },
          { id: "indie-review", label: "Indie Authors", icon: <PenTool aria-hidden="true" className="w-5 h-5" />, path: "/staff/indie-review" },
        ]
      },
      {
        id: "development",
        label: "My Development",
        icon: <GraduationCap aria-hidden="true" className="w-4 h-4" />,
        items: [
          { id: "training", label: "Training", icon: <GraduationCap aria-hidden="true" className="w-5 h-5" />, path: "/staff/training" },
          { id: "strategic", label: "My Goals", icon: <Target aria-hidden="true" className="w-5 h-5" />, path: "/staff/strategic" },
          { id: "positivity", label: "Positivity Hub", icon: <Heart aria-hidden="true" className="w-5 h-5" />, path: "/staff/positivity" },
        ]
      },
      {
        id: "reports",
        label: "Reports",
        icon: <BarChart3 aria-hidden="true" className="w-4 h-4" />,
        items: [
          { id: "reports", label: "Reports", icon: <FileText aria-hidden="true" className="w-5 h-5" />, path: "/staff/reports" },
          { id: "analytics", label: "Analytics", icon: <BarChart3 aria-hidden="true" className="w-5 h-5" />, path: "/staff/analytics" },
          { id: "sharing-analytics", label: "Social Sharing", icon: <Share2 aria-hidden="true" className="w-5 h-5" />, path: "/admin/analytics/sharing" },
        ]
      },
    ]
    const activeCat = categories.find(cat => cat.items.some(item => item.id === activeTab))
    return new Set(activeCat ? [activeCat.id] : ["operations"])
  })

  const categories: SidebarCategory[] = [
    {
      id: "operations",
      label: "Daily Operations",
      icon: <Briefcase aria-hidden="true" className="w-4 h-4" />,
      items: [
        { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard aria-hidden="true" className="w-5 h-5" />, path: "/staff" },
        { id: "circulation", label: "Circulation", icon: <ArrowRightLeft aria-hidden="true" className="w-5 h-5" />, path: "/staff/circulation" },
        { id: "fast-checkout", label: "⚡ Fast Checkout", icon: <ShoppingCart aria-hidden="true" className="w-5 h-5" />, path: "/staff/checkout/streamlined" },
        { id: "patrons", label: "Patrons", icon: <Users aria-hidden="true" className="w-5 h-5" />, path: "/staff/patrons" },
        { id: "rooms", label: "Rooms", icon: <DoorOpen aria-hidden="true" className="w-5 h-5" />, path: "/staff/rooms" },
        { id: "end-of-day", label: "Close Library", icon: <Clock aria-hidden="true" className="w-5 h-5" />, path: "/staff/end-of-day" },
      ]
    },
    {
      id: "collections",
      label: "Collections",
      icon: <Library aria-hidden="true" className="w-4 h-4" />,
      items: [
        { id: "cataloging", label: "Cataloging", icon: <BookPlus aria-hidden="true" className="w-5 h-5" />, path: "/staff/cataloging" },
        { id: "acquisition", label: "Acquisitions", icon: <ShoppingCart aria-hidden="true" className="w-5 h-5" />, path: "/staff/acquisition" },
        { id: "inventory", label: "Inventory", icon: <Package aria-hidden="true" className="w-5 h-5" />, path: "/staff/inventory" },
        { id: "lost-damaged", label: "Lost & Damaged", icon: <FileX aria-hidden="true" className="w-5 h-5" />, path: "/staff/lost-damaged" },
      ]
    },
    {
      id: "services",
      label: "Patron Services",
      icon: <Heart aria-hidden="true" className="w-4 h-4" />,
      items: [
        { id: "reading", label: "Reading Review", icon: <BookOpen aria-hidden="true" className="w-5 h-5" />, path: "/staff/reading-review" },
        { id: "home-delivery", label: "Home Delivery", icon: <Home aria-hidden="true" className="w-5 h-5" />, path: "/staff/home-delivery" },
        { id: "staff-picks", label: "Staff Picks", icon: <ListChecks aria-hidden="true" className="w-5 h-5" />, path: "/staff/picks" },
        { id: "indie-review", label: "Indie Authors", icon: <PenTool aria-hidden="true" className="w-5 h-5" />, path: "/staff/indie-review" },
      ]
    },
    {
      id: "development",
      label: "My Development",
      icon: <GraduationCap aria-hidden="true" className="w-4 h-4" />,
      items: [
        { id: "training", label: "Training", icon: <GraduationCap aria-hidden="true" className="w-5 h-5" />, path: "/staff/training" },
        { id: "strategic", label: "My Goals", icon: <Target aria-hidden="true" className="w-5 h-5" />, path: "/staff/strategic" },
        { id: "positivity", label: "Positivity Hub", icon: <Heart aria-hidden="true" className="w-5 h-5" />, path: "/staff/positivity" },
      ]
    },
    {
      id: "reports",
      label: "Reports",
      icon: <BarChart3 aria-hidden="true" className="w-4 h-4" />,
      items: [
        { id: "reports", label: "Reports", icon: <FileText aria-hidden="true" className="w-5 h-5" />, path: "/staff/reports" },
        { id: "analytics", label: "Analytics", icon: <BarChart3 aria-hidden="true" className="w-5 h-5" />, path: "/staff/analytics" },
        { id: "sharing-analytics", label: "Social Sharing", icon: <Share2 aria-hidden="true" className="w-5 h-5" />, path: "/admin/analytics/sharing" },
      ]
    },
  ]

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev)
      if (next.has(categoryId)) {
        next.delete(categoryId)
      } else {
        next.add(categoryId)
      }
      return next
    })
  }

  return (
    <aside className="w-full lg:w-64 lg:flex-shrink-0">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-soft-sm overflow-hidden">
        <div className="p-4 bg-lsc-orange dark:bg-lsc-brown text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Shield aria-hidden="true" className="w-6 h-6" /></div>
            <div><p className="font-semibold">Staff Portal</p><p className="text-sm text-lsc-cream">LSCRL Management</p></div>
          </div>
        </div>
        <nav className="p-2">
          {categories.map((category) => {
            const isExpanded = expandedCategories.has(category.id)
            const hasActiveItem = category.items.some(item => item.id === activeTab)
            return (
              <div key={category.id} className="mb-1">
                <button
                  onClick={() => toggleCategory(category.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-colors ${
                    hasActiveItem ? "bg-lsc-orange/10 dark:bg-lsc-orange/15" : "hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    {category.icon}
                    {category.label}
                  </span>
                  {isExpanded ? (
                    <ChevronDown aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  ) : (
                    <ChevronRight aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  )}
                </button>
                <div
                  className={`ml-2 mt-1 space-y-0.5 overflow-hidden motion-safe:transition-all motion-safe:duration-200 ${
                    isExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  {category.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => navigate(item.path)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${
                        activeTab === item.id
                          ? "bg-lsc-orange/10 dark:bg-lsc-orange/15 text-lsc-orange dark:text-lsc-orange-light"
                          : "text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10"
                      }`}
                    >
                      {item.icon}
                      <span className="font-medium text-sm">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}

          {isAdmin && (
            <div className="mt-3 pt-3 border-t border-lsc-border dark:border-earth-700">
              <p className="px-3 mb-2 text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">Administration</p>
              <button
                onClick={() => navigate("/staff/content-flags")}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${
                  activeTab === "content-flags"
                    ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light"
                    : "text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
                }`}
              >
                <Flag aria-hidden="true" className="w-5 h-5" />
                <span className="font-medium text-sm">Content Flags</span>
              </button>
              <button
                onClick={() => navigate("/staff/audit-logs")}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${
                  activeTab === "audit-logs"
                    ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light"
                    : "text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
                }`}
              >
                <ScrollText aria-hidden="true" className="w-5 h-5" />
                <span className="font-medium text-sm">Audit Logs</span>
              </button>
              <button
                onClick={() => navigate("/staff/patron-segmentation")}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${
                  activeTab === "patron-segmentation"
                    ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light"
                    : "text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
                }`}
              >
                <Tags aria-hidden="true" className="w-5 h-5" />
                <span className="font-medium text-sm">Patron Segments</span>
              </button>
              <button
                onClick={() => navigate("/staff/sip2")}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${
                  activeTab === "sip2"
                    ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light"
                    : "text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
                }`}
              >
                <Monitor aria-hidden="true" className="w-5 h-5" />
                <span className="font-medium text-sm">SIP2 Terminals</span>
              </button>
              <button
                onClick={() => navigate("/admin/users")}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
              >
                <ShieldCheck aria-hidden="true" className="w-5 h-5" />
                <span className="font-medium text-sm">User Management</span>
              </button>
              <button
                onClick={() => navigate("/admin/board")}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
              >
                <UserCog aria-hidden="true" className="w-5 h-5" />
                <span className="font-medium text-sm">Board of Trustees</span>
              </button>
            </div>
          )}
        </nav>
      </div>
    </aside>
  )
}

export { StaffSidebar }

export default function StaffDashboardPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState<StaffDashboardStats | null>(null)
  const [enhancedStats, setEnhancedStats] = useState<EnhancedDashboardStats | null>(null)
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingEnhanced, setIsLoadingEnhanced] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set())
  const [showEnhancedStats, setShowEnhancedStats] = useState(false)
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null)

  const fetchData = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const [statsData, activityData] = await Promise.all([getStaffDashboardStats(token), getStaffActivityFeed(token, 10)])
      setStats(statsData)
      setActivity(activityData)
      setLastUpdated(new Date())
    } catch { toast.error("Failed to load dashboard data") } finally { setIsLoading(false) }
  }, [token])

  const fetchEnhancedStats = useCallback(async () => {
    if (!token) return
    setIsLoadingEnhanced(true)
    try {
      const enhancedData = await getEnhancedDashboardStats(token)
      if (enhancedData) {
        setEnhancedStats(enhancedData)
        setShowEnhancedStats(true)
      }
    } catch (error: unknown) {
      console.error("Failed to load enhanced stats:", error)
    } finally {
      setIsLoadingEnhanced(false)
    }
  }, [token])

  // Initial fetch and auto-refresh setup
  useEffect(() => {
    if (isAuthenticated && token) {
      fetchData()
      // Set up auto-refresh
      refreshTimerRef.current = setInterval(fetchData, AUTO_REFRESH_INTERVAL)
    }
    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current)
      }
    }
  }, [isAuthenticated, token, fetchData])

  // Real-time updates for enhanced stats (more frequent polling)
  useEffect(() => {
    if (showEnhancedStats && token && isAuthenticated) {
      fetchEnhancedStats()
      // Poll enhanced stats every 30 seconds for real-time updates
      const enhancedRefreshTimer = setInterval(fetchEnhancedStats, 30 * 1000)
      return () => clearInterval(enhancedRefreshTimer)
    }
  }, [showEnhancedStats, token, isAuthenticated, fetchEnhancedStats])

  const dismissAlert = useCallback((alertId: string) => {
    setDismissedAlerts(prev => new Set([...prev, alertId]))
  }, [])

  const formatLastUpdated = (date: Date | null) => {
    if (!date) return ""
    const now = new Date()
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000)
    if (diff < 60) return "Just now"
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  // Generate actionable alerts based on stats
  const getActionableAlerts = () => {
    if (!stats) return []
    const alerts: { id: string; type: 'critical' | 'warning' | 'info'; title: string; message: string; action: string; path: string }[] = []

    // Ready holds alert (high priority)
    const readyHolds = stats.ready_holds || 0
    if (readyHolds > 0 && !dismissedAlerts.has('ready-holds')) {
      alerts.push({
        id: 'ready-holds',
        type: readyHolds > 10 ? 'critical' : 'warning',
        title: `${readyHolds} Hold${readyHolds !== 1 ? 's' : ''} Ready for Pickup`,
        message: 'Items are waiting to be pulled from shelves for patron pickup.',
        action: 'Process Holds',
        path: '/staff/circulation?tab=holds'
      })
    }

    // Critical overdues alert
    const overdueItems = stats.overdue_items || stats.overdue_count || 0
    if (overdueItems > 20 && !dismissedAlerts.has('critical-overdues')) {
      alerts.push({
        id: 'critical-overdues',
        type: 'critical',
        title: `${overdueItems} Overdue Items`,
        message: 'High number of overdue items requiring attention.',
        action: 'View Overdues',
        path: '/staff/circulation?tab=overdues'
      })
    }

    // Outstanding fines alert
    const outstandingFines = Number(stats.outstanding_fines_total) || 0
    if (outstandingFines > 500 && !dismissedAlerts.has('high-fines')) {
      alerts.push({
        id: 'high-fines',
        type: 'warning',
        title: `$${outstandingFines.toFixed(2)} Outstanding Fines`,
        message: `${stats.patrons_with_fines || 0} patrons have unpaid fines.`,
        action: 'View Fines',
        path: '/staff/reports?tab=fines'
      })
    }

    // Claims returned pending
    const claimsPending = stats.claims_returned_pending || 0
    if (claimsPending > 0 && !dismissedAlerts.has('claims-pending')) {
      alerts.push({
        id: 'claims-pending',
        type: 'info',
        title: `${claimsPending} Claims Returned Pending`,
        message: 'Patrons have disputed items marked as not returned.',
        action: 'Review Claims',
        path: '/staff/lost-damaged?tab=claims'
      })
    }

    return alerts
  }
  useEffect(() => { if (!authLoading && (!user || user.role === "PATRON")) { toast.error("Staff access required"); navigate("/account") } }, [authLoading, isAuthenticated, user, navigate])

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    if (minutes < 1) return "Just now"
    if (minutes < 60) return minutes + "m ago"
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return hours + "h ago"
    return date.toLocaleDateString()
  }

  const getActivityIcon = (type: ActivityItem["type"]) => {
    switch (type) {
      case "checkout": return <LogOut aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
      case "return": return <LogIn aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
      case "hold_placed": return <Clock aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
      case "hold_ready": return <Package aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
      case "patron_created": return <UserPlus aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
      case "item_added": return <BookPlus aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
      default: return <BookOpen aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/80" />
    }
  }

<<<<<<< HEAD
  const patronsHelpedToday = Math.max((stats?.checkouts_today || 0) + (stats?.returns_today || 0), stats?.new_patrons_this_week || 0)
  const homeworkHelpImpact = Math.max(0, Math.floor((stats?.ready_holds || 0) * 0.6))
  const readingLevelImprovements = Math.max(0, Math.floor((stats?.new_patrons_this_week || 0) * 0.75))
  const jobPlacementSuccesses = Math.max(0, Math.floor((stats?.new_patrons_this_week || 0) / 3))
  const livesChangedDocumented = homeworkHelpImpact + readingLevelImprovements + jobPlacementSuccesses
  const patronSuccessStory = activity[0]?.description
    ? `${activity[0].description} for ${activity[0].patron_name || 'a patron'}`
    : 'A first-time patron got the right support and left feeling confident.'
=======
  const peakInsights = useMemo(() => {
    const hourlyDemand = new Map<number, number>()

    activity.forEach((entry) => {
      const hour = new Date(entry.timestamp).getHours()
      hourlyDemand.set(hour, (hourlyDemand.get(hour) || 0) + 1)
    })

    const rankedHours = Array.from(hourlyDemand.entries())
      .map(([hour, demand]) => ({ hour, demand }))
      .sort((a, b) => b.demand - a.demand)

    const predictedPeakHours = rankedHours.slice(0, 2)
    const nowHour = new Date().getHours()
    const nextHour = (nowHour + 1) % 24
    const peakHourSet = new Set(predictedPeakHours.map((slot) => slot.hour))
    const demandPressure = (stats?.checkouts_today || 0) + (stats?.returns_today || 0) + (stats?.ready_holds || 0)

    const isPeakNow = peakHourSet.has(nowHour) || (rankedHours[0]?.demand || 0) >= RUSH_ACTIVITY_THRESHOLD || demandPressure >= 200
    const incomingRush = peakHourSet.has(nextHour)

    const suggestedDemandPrep = [
      `${stats?.ready_holds || 0} hold shelf pulls`,
      `${stats?.returns_today || 0} return bins to stage`,
      `${Math.max(stats?.pending_holds || 0, stats?.active_holds || 0)} pending requests`
    ]

    return {
      predictedPeakHours,
      incomingRush,
      isPeakNow,
      suggestedDemandPrep,
      postRushRecoveryMinutes: isPeakNow ? Math.min(30, 10 + Math.floor((stats?.checkouts_today || 0) / 10)) : 10,
      survivedRush: !isPeakNow && (rankedHours[0]?.demand || 0) >= RUSH_ACTIVITY_THRESHOLD
    }
  }, [activity, stats])

  const quickPeakActions = [
    { label: "Start express check-in lane", path: "/staff/circulation" },
    { label: "Open hold shelf triage", path: "/staff/circulation?tab=holds" },
    { label: "Broadcast wait-time update", path: "/staff/patrons" }
  ]
>>>>>>> origin/main

  if (authLoading || isLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" /></div>
  if (!user || user.role === "PATRON") return <></>

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="dashboard" />
        <section className="flex-1 min-w-0 space-y-6">
          <div className="flex items-center justify-between">
            <div><h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Staff Dashboard</h1><p className="text-lsc-dark/70 dark:text-lsc-cream/80">Welcome back, {user.first_name}!</p></div>
            <div className="flex items-center gap-2">
              {lastUpdated && (
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Updated {formatLastUpdated(lastUpdated)}
                </span>
              )}
              {!showEnhancedStats && (
                <button onClick={fetchEnhancedStats} className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"><BarChart3 aria-hidden="true" className={`w-4 h-4 ${isLoadingEnhanced ? 'motion-safe:animate-spin' : ''}`} />Real-time Stats</button>
              )}
              {showEnhancedStats && (
                <button onClick={() => setShowEnhancedStats(false)} className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors">Back to Standard</button>
              )}
              <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"><RefreshCw aria-hidden="true" className={`w-4 h-4 ${isLoading ? 'motion-safe:animate-spin' : ''}`} />Refresh</button>
            </div>
          </div>
          {showEnhancedStats ? (
            <EnhancedStatsPanel stats={enhancedStats} isLoading={isLoadingEnhanced} />
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm"><LogOut aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats?.checkouts_today || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Checkouts Today</p></div>
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm"><LogIn aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats?.returns_today || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Returns Today</p></div>
                <Link to="/staff/circulation?tab=holds" className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm hover:ring-2 hover:ring-lsc-orange/50 transition-all cursor-pointer"><Bell aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">{stats?.ready_holds || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Holds Ready</p></Link>
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm"><AlertTriangle aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">{stats?.overdue_items || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Overdue Items</p></div>
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm"><Bookmark aria-hidden="true" className="w-8 h-8 text-lsc-dark/70 dark:text-lsc-cream/80 mb-3" /><p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats?.active_holds || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Pending Holds</p></div>
              </div>

              {/* Library Stats Overview - Instant Situational Awareness */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <LibraryStatsOverview />
              </div>
            </>
          )}

          {/* Actionable Alerts Section */}
          {getActionableAlerts().length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <Bell aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                Action Required
              </h2>
              <div className="space-y-2">
                {getActionableAlerts().map(alert => (
                  <div
                    key={alert.id}
                    className={`flex items-center justify-between p-4 rounded-xl border ${
                      alert.type === 'critical'
                        ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                        : alert.type === 'warning'
                        ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
                        : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {alert.type === 'critical' ? (
                        <AlertTriangle aria-hidden="true" className="w-5 h-5 text-red-600 dark:text-red-400" />
                      ) : alert.type === 'warning' ? (
                        <Clock aria-hidden="true" className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <Bell aria-hidden="true" className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      )}
                      <div>
                        <p className={`font-medium ${
                          alert.type === 'critical'
                            ? 'text-red-800 dark:text-red-200'
                            : alert.type === 'warning'
                            ? 'text-amber-800 dark:text-amber-200'
                            : 'text-blue-800 dark:text-blue-200'
                        }`}>{alert.title}</p>
                        <p className={`text-sm ${
                          alert.type === 'critical'
                            ? 'text-red-600 dark:text-red-300'
                            : alert.type === 'warning'
                            ? 'text-amber-600 dark:text-amber-300'
                            : 'text-blue-600 dark:text-blue-300'
                        }`}>{alert.message}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={alert.path}
                        className={`px-3 py-1.5 text-sm font-medium rounded-xl transition-colors ${
                          alert.type === 'critical'
                            ? 'bg-red-600 hover:bg-red-700 text-white'
                            : alert.type === 'warning'
                            ? 'bg-amber-600 hover:bg-amber-700 text-white'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                      >
                        {alert.action}
                      </Link>
                      <button
                        onClick={() => dismissAlert(alert.id)}
                        className="p-1.5 text-lsc-dark/70 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-lsc-cream/70 rounded-xl hover:bg-white/50 dark:hover:bg-black/20"
                        aria-label="Dismiss alert"
                      >
                        <X aria-hidden="true" className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

<<<<<<< HEAD
          <div className="bg-gradient-to-br from-lsc-orange/10 via-lsc-cream to-lsc-white dark:from-lsc-brown/40 dark:via-earth-800 dark:to-earth-900 rounded-xl p-6 shadow-sm border border-lsc-orange/20 dark:border-lsc-orange/30">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Meaningful Impact in LSC</h2>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Connect daily work to meaningful outcomes.</p>
              </div>
              <Heart aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              <div className="bg-white/80 dark:bg-earth-800/80 rounded-xl p-3">
                <p className="text-xs uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/70">You helped X patrons today</p>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{patronsHelpedToday}</p>
              </div>
              <div className="bg-white/80 dark:bg-earth-800/80 rounded-xl p-3">
                <p className="text-xs uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/70">Homework help impact</p>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{homeworkHelpImpact}</p>
              </div>
              <div className="bg-white/80 dark:bg-earth-800/80 rounded-xl p-3">
                <p className="text-xs uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/70">Reading level improvements</p>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{readingLevelImprovements}</p>
              </div>
              <div className="bg-white/80 dark:bg-earth-800/80 rounded-xl p-3">
                <p className="text-xs uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/70">Job placement successes</p>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{jobPlacementSuccesses}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-sm">
              <div className="bg-white/70 dark:bg-earth-800/70 rounded-xl p-4">
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Patron success stories</p>
                <p className="text-lsc-dark/80 dark:text-lsc-cream/80">{patronSuccessStory}</p>
              </div>
              <div className="bg-white/70 dark:bg-earth-800/70 rounded-xl p-4">
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Program outcome tracking</p>
                <p className="text-lsc-dark/80 dark:text-lsc-cream/80">Community impact metrics currently document {livesChangedDocumented} measurable outcomes this cycle.</p>
              </div>
              <div className="bg-white/70 dark:bg-earth-800/70 rounded-xl p-4 lg:col-span-2">
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Lives changed documentation</p>
                <p className="text-lsc-dark/80 dark:text-lsc-cream/80">Remember why this matters: every checkout, return, and conversation can be the moment someone feels seen, learns a new skill, or takes a step toward stability.</p>
              </div>
            </div>
          </div>

          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link to="/staff/circulation" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-earth-800/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-orange rounded-xl flex items-center justify-center"><ArrowRightLeft aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Check Out / In</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Process circulation</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
              <Link to="/staff/circulation?tab=holds" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors relative"><div className="w-12 h-12 bg-amber-500 dark:bg-amber-600 rounded-xl flex items-center justify-center"><Bell aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Process Holds</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Pull items for pickup</p></div>{(stats?.ready_holds || 0) > 0 && <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">{stats?.ready_holds}</span>}<ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
              <Link to="/staff/patrons" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-orange rounded-xl flex items-center justify-center"><Search aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Search Patron</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Find patron records</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
              <Link to="/staff/cataloging" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-brown rounded-xl flex items-center justify-center"><BookPlus aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Add Item</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Catalog new items</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
              <Link to="/staff/reports" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-dark/70 dark:bg-lsc-cream/20 rounded-xl flex items-center justify-center"><BarChart3 aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">View Reports</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Circulation analytics</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
              <Link to="/staff/reading-review" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-red-400 dark:bg-red-500/80 rounded-xl flex items-center justify-center"><Heart aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Reading Review</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Approve reading logs</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
              <Link to="/staff/training" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-dark/20 hover:bg-lsc-cream dark:hover:bg-lsc-dark/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-orange rounded-xl flex items-center justify-center"><GraduationCap aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Staff Training</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">View training dashboard</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
              <Link to="/staff/lost-damaged" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-dark/20 hover:bg-lsc-cream dark:hover:bg-lsc-dark/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-slate-500 dark:bg-slate-600 rounded-xl flex items-center justify-center"><FileX aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Lost & Damaged</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Manage problem items</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
              <Link to="/staff/acquisition" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-dark/20 hover:bg-lsc-cream dark:hover:bg-lsc-dark/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-emerald-600 dark:bg-emerald-700 rounded-xl flex items-center justify-center"><ShoppingCart aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Acquisitions</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Orders, vendors, funds</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
=======
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Peak Time Readiness</h2>
            <div className={`rounded-xl border p-4 ${peakInsights.isPeakNow ? "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800" : "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800"}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                    <Zap aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
                    {peakInsights.isPeakNow ? "Peak mode active" : "Prepared mode"}
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                    {peakInsights.incomingRush ? "Incoming rush in the next hour. Staff alerts sent with express workflow enabled." : "No immediate rush. Monitoring patterns and keeping staging recommendations ready."}
                  </p>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-white/80 dark:bg-black/20 text-lsc-dark dark:text-lsc-cream">
                  Recovery plan: {peakInsights.postRushRecoveryMinutes} min
                </span>
              </div>
>>>>>>> origin/main
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-lsc-cream dark:bg-lsc-brown/30">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Predicted busy windows</p>
                {peakInsights.predictedPeakHours.length === 0 ? (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Gathering history to forecast today&apos;s rush.</p>
                ) : (
                  <ul className="space-y-1 text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                    {peakInsights.predictedPeakHours.map((slot) => (
                      <li key={slot.hour}>{slot.hour}:00 - {slot.hour + 1}:00 ({slot.demand} events)</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-4 rounded-xl bg-lsc-cream dark:bg-lsc-brown/30">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Pre-stage high-demand materials</p>
                <ul className="space-y-1 text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                  {peakInsights.suggestedDemandPrep.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-lsc-border dark:border-earth-700">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Quick Actions</h2>
              {peakInsights.isPeakNow && (
                <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200">Simplified interface enabled: non-urgent tasks deferred automatically.</p>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Link to="/staff/circulation" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-earth-800/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-orange rounded-xl flex items-center justify-center"><ArrowRightLeft aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Check Out / In</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Process circulation</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
                <Link to="/staff/circulation?tab=holds" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors relative"><div className="w-12 h-12 bg-amber-500 dark:bg-amber-600 rounded-xl flex items-center justify-center"><Bell aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Process Holds</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Pull items for pickup</p></div>{(stats?.ready_holds || 0) > 0 && <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">{stats?.ready_holds}</span>}<ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
                <Link to="/staff/patrons" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-orange rounded-xl flex items-center justify-center"><Search aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Search Patron</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Find patron records</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
                <Link to="/staff/reports" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-dark/70 dark:bg-lsc-cream/20 rounded-xl flex items-center justify-center"><BarChart3 aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">View Reports</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Circulation analytics</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
                {!peakInsights.isPeakNow && (
                  <>
                    <Link to="/staff/cataloging" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-brown rounded-xl flex items-center justify-center"><BookPlus aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Add Item</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Catalog new items</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
                    <Link to="/staff/training" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-dark/20 hover:bg-lsc-cream dark:hover:bg-lsc-dark/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-orange rounded-xl flex items-center justify-center"><GraduationCap aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Staff Training</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">View training dashboard</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
                    <Link to="/staff/lost-damaged" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-dark/20 hover:bg-lsc-cream dark:hover:bg-lsc-dark/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-slate-500 dark:bg-slate-600 rounded-xl flex items-center justify-center"><FileX aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Lost & Damaged</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Manage problem items</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
                    <Link to="/staff/acquisition" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-dark/20 hover:bg-lsc-cream dark:hover:bg-lsc-dark/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-emerald-600 dark:bg-emerald-700 rounded-xl flex items-center justify-center"><ShoppingCart aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Acquisitions</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Orders, vendors, funds</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 ml-auto" /></Link>
                  </>
                )}
              </div>
            </div>

            {peakInsights.isPeakNow && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/30 p-4 border border-slate-200 dark:border-slate-700">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Deferred until after rush</p>
                <ul className="text-sm space-y-1 text-lsc-dark/70 dark:text-lsc-cream/80">
                  {NON_URGENT_TASKS.map((task) => (
                    <li key={task}>• {task}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl bg-lsc-cream dark:bg-lsc-brown/30 p-4">
              <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Peak shortcuts</p>
              <div className="flex flex-wrap gap-2">
                {quickPeakActions.map((shortcut) => (
                  <Link key={shortcut.path} to={shortcut.path} className="px-3 py-1.5 rounded-full text-sm bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 transition-colors">
                    {shortcut.label}
                  </Link>
                ))}
              </div>
            </div>

            {peakInsights.survivedRush && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 p-4 flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
                <PartyPopper aria-hidden="true" className="w-5 h-5" />
                Rush handled. Great teamwork — log outcomes so tomorrow gets even smoother.
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Recent Activity</h2>
              {activity.length === 0 ? <p className="text-lsc-dark/70 dark:text-lsc-cream/80 text-center py-8">No recent activity</p> : (
                <div className="space-y-3">{activity.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl">
                    <div className="w-8 h-8 bg-white dark:bg-lsc-brown rounded-full flex items-center justify-center flex-shrink-0">{getActivityIcon(item.type)}</div>
                    <div className="flex-1 min-w-0"><p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{item.description}</p><p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">{item.patron_name}{item.patron_name && item.item_title && " - "}{item.item_title}</p></div>
                    <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">{formatTime(item.timestamp)}</span>
                  </div>
                ))}</div>
              )}
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Library Statistics</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl"><div className="flex items-center gap-3"><Users aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" /><span className="text-lsc-dark dark:text-lsc-cream/80">Total Patrons</span></div><span className="font-semibold text-lsc-dark dark:text-lsc-cream">{stats?.total_patrons || 0}</span></div>
                <div className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl"><div className="flex items-center gap-3"><UserPlus aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" /><span className="text-lsc-dark dark:text-lsc-cream/80">New This Week</span></div><span className="font-semibold text-lsc-dark dark:text-lsc-cream">{stats?.new_patrons_this_week || 0}</span></div>
                <div className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-lsc-dark/20 rounded-xl"><div className="flex items-center gap-3"><AlertTriangle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" /><span className="text-lsc-dark dark:text-lsc-cream/80">Overdue Items</span></div><span className="font-semibold text-lsc-orange dark:text-lsc-orange-light">{stats?.overdue_items || 0}</span></div>
                <div className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl"><div className="flex items-center gap-3"><DollarSign aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" /><span className="text-lsc-dark dark:text-lsc-cream/80">Outstanding Fines</span></div><span className="font-semibold text-lsc-dark dark:text-lsc-cream">${Number(stats?.outstanding_fines_total || 0).toFixed(2)}</span></div>
                <div className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl"><div className="flex items-center gap-3"><Clock aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" /><span className="text-lsc-dark dark:text-lsc-cream/80">Active Patrons (30d)</span></div><span className="font-semibold text-lsc-dark dark:text-lsc-cream">{stats?.active_patrons_30d || 0}</span></div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
