import { useState, useEffect, useCallback } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { getStaffDashboardStats, getStaffActivityFeed, StaffDashboardStats, ActivityItem } from "../services/api"
import { LayoutDashboard, BookOpen, Users, BookPlus, ArrowRightLeft, Clock, AlertTriangle, Bookmark, UserPlus, Loader2, RefreshCw, Search, LogIn, LogOut, Package, ChevronRight, ChevronDown, Shield, GraduationCap, ShoppingCart, BarChart3, Heart, ShieldCheck, PenTool, Target, Briefcase, Library, FileText, Home, FileX, ListChecks, DoorOpen, Share2 } from "lucide-react"
import toast from "react-hot-toast"

type StaffTab = "dashboard" | "circulation" | "patrons" | "cataloging" | "acquisition" | "inventory" | "training" | "reports" | "analytics" | "sharing-analytics" | "reading" | "indie-review" | "strategic" | "homebound" | "lost-damaged" | "staff-picks" | "rooms"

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
          { id: "patrons", label: "Patrons", icon: <Users aria-hidden="true" className="w-5 h-5" />, path: "/staff/patrons" },
          { id: "rooms", label: "Rooms", icon: <DoorOpen aria-hidden="true" className="w-5 h-5" />, path: "/staff/rooms" },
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
          { id: "indie-review", label: "Indie Authors", icon: <PenTool aria-hidden="true" className="w-5 h-5" />, path: "/staff/indie-review" },
        ]
      },
      {
        id: "programs",
        label: "Programs",
        icon: <Heart aria-hidden="true" className="w-4 h-4" />,
        items: [
          { id: "reading", label: "Reading Review", icon: <BookOpen aria-hidden="true" className="w-5 h-5" />, path: "/staff/reading-review" },
          { id: "training", label: "Training", icon: <GraduationCap aria-hidden="true" className="w-5 h-5" />, path: "/staff/training" },
          { id: "strategic", label: "My Goals", icon: <Target aria-hidden="true" className="w-5 h-5" />, path: "/staff/strategic" },
          { id: "homebound", label: "Homebound", icon: <Home aria-hidden="true" className="w-5 h-5" />, path: "/staff/homebound" },
          { id: "staff-picks", label: "Staff Picks", icon: <ListChecks aria-hidden="true" className="w-5 h-5" />, path: "/staff/picks" },
        ]
      },
      {
        id: "analytics",
        label: "Analytics",
        icon: <BarChart3 aria-hidden="true" className="w-4 h-4" />,
        items: [
          { id: "reports", label: "Reports", icon: <FileText aria-hidden="true" className="w-5 h-5" />, path: "/staff/reports" },
          { id: "analytics", label: "Analytics Dashboard", icon: <BarChart3 aria-hidden="true" className="w-5 h-5" />, path: "/staff/analytics" },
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
        { id: "patrons", label: "Patrons", icon: <Users aria-hidden="true" className="w-5 h-5" />, path: "/staff/patrons" },
        { id: "rooms", label: "Rooms", icon: <DoorOpen aria-hidden="true" className="w-5 h-5" />, path: "/staff/rooms" },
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
        { id: "indie-review", label: "Indie Authors", icon: <PenTool aria-hidden="true" className="w-5 h-5" />, path: "/staff/indie-review" },
      ]
    },
    {
      id: "programs",
      label: "Programs",
      icon: <Heart aria-hidden="true" className="w-4 h-4" />,
      items: [
        { id: "reading", label: "Reading Review", icon: <BookOpen aria-hidden="true" className="w-5 h-5" />, path: "/staff/reading-review" },
        { id: "training", label: "Training", icon: <GraduationCap aria-hidden="true" className="w-5 h-5" />, path: "/staff/training" },
        { id: "strategic", label: "My Goals", icon: <Target aria-hidden="true" className="w-5 h-5" />, path: "/staff/strategic" },
        { id: "homebound", label: "Homebound", icon: <Home aria-hidden="true" className="w-5 h-5" />, path: "/staff/homebound" },
        { id: "staff-picks", label: "Staff Picks", icon: <ListChecks aria-hidden="true" className="w-5 h-5" />, path: "/staff/picks" },
      ]
    },
    {
      id: "analytics",
      label: "Analytics",
      icon: <BarChart3 aria-hidden="true" className="w-4 h-4" />,
      items: [
        { id: "reports", label: "Reports", icon: <FileText aria-hidden="true" className="w-5 h-5" />, path: "/staff/reports" },
        { id: "analytics", label: "Analytics Dashboard", icon: <BarChart3 aria-hidden="true" className="w-5 h-5" />, path: "/staff/analytics" },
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
    <aside className="w-64 flex-shrink-0">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 bg-lsc-orange dark:bg-lsc-brown text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center"><Shield aria-hidden="true" className="w-6 h-6" /></div>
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
                    hasActiveItem ? "bg-lsc-cream/50 dark:bg-lsc-brown/20" : "hover:bg-lsc-cream/30 dark:hover:bg-lsc-brown/30"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    {category.icon}
                    {category.label}
                  </span>
                  {isExpanded ? (
                    <ChevronDown aria-hidden="true" className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" />
                  ) : (
                    <ChevronRight aria-hidden="true" className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" />
                  )}
                </button>
                {isExpanded && (
                  <div className="ml-2 mt-1 space-y-0.5">
                    {category.items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => navigate(item.path)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${
                          activeTab === item.id
                            ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light"
                            : "text-lsc-dark/60 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
                        }`}
                      >
                        {item.icon}
                        <span className="font-medium text-sm">{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}

          {isAdmin && (
            <div className="mt-3 pt-3 border-t border-lsc-border dark:border-earth-700">
              <button
                onClick={() => navigate("/admin/users")}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-lsc-dark/60 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
              >
                <ShieldCheck aria-hidden="true" className="w-5 h-5" />
                <span className="font-medium">Admin Panel</span>
                <ChevronRight aria-hidden="true" className="w-4 h-4 ml-auto" />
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
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchData = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const [statsData, activityData] = await Promise.all([getStaffDashboardStats(token), getStaffActivityFeed(token, 10)])
      setStats(statsData)
      setActivity(activityData)
    } catch { toast.error("Failed to load dashboard data") } finally { setIsLoading(false) }
  }, [token])

  useEffect(() => { if (isAuthenticated && token) fetchData() }, [isAuthenticated, token, fetchData])
  useEffect(() => { if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) { toast.error("Staff access required"); navigate("/account") } }, [authLoading, isAuthenticated, user, navigate])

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

  if (authLoading || isLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" /></div>
  if (!isAuthenticated || !user || user.role === "PATRON") return <></>

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="dashboard" />
        <section className="flex-1 min-w-0 space-y-6">
          <div className="flex items-center justify-between">
            <div><h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Staff Dashboard</h1><p className="text-lsc-dark/60 dark:text-lsc-cream/80">Welcome back, {user.first_name}!</p></div>
            <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange300 dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-2xl transition-colors"><RefreshCw aria-hidden="true" className="w-4 h-4" />Refresh</button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm"><LogOut aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats?.checkouts_today || 0}</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">Checkouts Today</p></div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm"><LogIn aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats?.returns_today || 0}</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">Returns Today</p></div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm"><AlertTriangle aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">{stats?.overdue_items || 0}</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">Overdue Items</p></div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm"><Bookmark aria-hidden="true" className="w-8 h-8 text-lsc-dark/60 dark:text-lsc-cream/80 mb-3" /><p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats?.active_holds || 0}</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">Active Holds</p></div>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Link to="/staff/circulation" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-earth-800/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-orange rounded-2xl flex items-center justify-center"><ArrowRightLeft aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Check Out / In</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">Process circulation</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/50 ml-auto" /></Link>
              <Link to="/staff/patrons" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-orange rounded-2xl flex items-center justify-center"><Search aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Search Patron</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">Find patron records</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/50 ml-auto" /></Link>
              <Link to="/staff/cataloging" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-brown rounded-2xl flex items-center justify-center"><BookPlus aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Add Item</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">Catalog new items</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/50 ml-auto" /></Link>
              <Link to="/staff/reports" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-dark/70 dark:bg-lsc-cream/20 rounded-2xl flex items-center justify-center"><BarChart3 aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">View Reports</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">Circulation analytics</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/50 ml-auto" /></Link>
              <Link to="/staff/reading-review" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-brown/20 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-red-400 dark:bg-red-500/80 rounded-2xl flex items-center justify-center"><Heart aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Reading Review</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">Approve reading logs</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/50 ml-auto" /></Link>
              <Link to="/staff/training" className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-lsc-dark/20 hover:bg-lsc-cream dark:hover:bg-lsc-dark/30 rounded-xl transition-colors"><div className="w-12 h-12 bg-lsc-orange rounded-2xl flex items-center justify-center"><GraduationCap aria-hidden="true" className="w-6 h-6 text-white" /></div><div><p className="font-semibold text-lsc-dark dark:text-lsc-cream">Staff Training</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">View training dashboard</p></div><ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/50 ml-auto" /></Link>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Recent Activity</h2>
              {activity.length === 0 ? <p className="text-lsc-dark/60 dark:text-lsc-cream/80 text-center py-8">No recent activity</p> : (
                <div className="space-y-3">{activity.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-2xl">
                    <div className="w-8 h-8 bg-white dark:bg-lsc-brown rounded-full flex items-center justify-center flex-shrink-0">{getActivityIcon(item.type)}</div>
                    <div className="flex-1 min-w-0"><p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{item.description}</p><p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">{item.patron_name}{item.patron_name && item.item_title && " - "}{item.item_title}</p></div>
                    <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">{formatTime(item.timestamp)}</span>
                  </div>
                ))}</div>
              )}
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Library Statistics</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-2xl"><div className="flex items-center gap-3"><Users aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" /><span className="text-lsc-dark dark:text-lsc-cream/80">Total Patrons</span></div><span className="font-semibold text-lsc-dark dark:text-lsc-cream">{stats?.total_patrons || 0}</span></div>
                <div className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-2xl"><div className="flex items-center gap-3"><UserPlus aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/50" /><span className="text-lsc-dark dark:text-lsc-cream/80">New This Week</span></div><span className="font-semibold text-lsc-dark dark:text-lsc-cream">{stats?.new_patrons_this_week || 0}</span></div>
                <div className="flex items-center justify-between p-3 bg-lsc-cream dark:bg-lsc-dark/20 rounded-2xl"><div className="flex items-center gap-3"><AlertTriangle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" /><span className="text-lsc-dark dark:text-lsc-cream/80">Overdue Items</span></div><span className="font-semibold text-lsc-orange dark:text-lsc-orange-light">{stats?.overdue_items || 0}</span></div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
