/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { AdminShell } from "../components/shells/AdminShell"
import { ActivityItem } from "../api/api"
import { EnhancedStatsPanel } from "../components/staff/EnhancedStatsPanel"
import LibraryStatsOverview from "../components/staff/dashboard/LibraryStatsOverview"
import ItemLifecyclePipeline from "../components/staff/dashboard/ItemLifecyclePipeline"
import { BookOpen, BookPlus, Clock, AlertTriangle, Bookmark, UserPlus, Loader2, RefreshCw, LogIn, LogOut, Package, BarChart3, Bell, X, Monitor, EyeOff, MoreVertical, Zap, Shield } from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'
import { usePreferences } from "../contexts/PreferencesContext"
import { useOrganizationFeatures } from "../contexts/OrganizationFeaturesContext"
import DeskModePanel from "../components/staff/dashboard/DeskModePanel"
import DashboardSection from "../components/staff/dashboard/DashboardSection"
import PanicAlertTracking from "../components/staff/dashboard/PanicAlertTracking"
import MyShiftsTile from "../components/staff/dashboard/MyShiftsTile"
import { useStaffDashboardData } from "../hooks/useStaffDashboardData"

export default function StaffDashboardPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [showMoreToolbar, setShowMoreToolbar] = useState(false)
  const moreMenuRef = useRef<HTMLDivElement | null>(null)

  const { isFeatureEnabled } = useOrganizationFeatures()
  const emergencyServicesEnabled = isFeatureEnabled('emergency_services_enabled')
  const staffSchedulingEnabled = isFeatureEnabled('staff_scheduling_enabled')

  const { preferences, updatePreferences } = usePreferences()
  const isDeskMode = !!preferences.dashboard_layout?.desk_mode
  const toggleDeskMode = () => updatePreferences({ dashboard_layout: { ...preferences.dashboard_layout, desk_mode: !isDeskMode } })

  const collapsedSections: string[] = (preferences.dashboard_layout?.collapsed_sections as string[] | undefined) || []
  const hiddenSections: string[] = (preferences.dashboard_layout?.hidden_sections as string[] | undefined) || []
  const isSectionCollapsed = (id: string) => collapsedSections.includes(id)
  const isSectionHidden = (id: string) => hiddenSections.includes(id)
  const toggleCollapse = (id: string) => {
    const next = isSectionCollapsed(id) ? collapsedSections.filter(s => s !== id) : [...collapsedSections, id]
    updatePreferences({ dashboard_layout: { ...preferences.dashboard_layout, collapsed_sections: next } })
  }
  const hideSection = (id: string) => {
    updatePreferences({ dashboard_layout: { ...preferences.dashboard_layout, hidden_sections: [...hiddenSections, id] } })
  }
  const restoreAllSections = () => {
    updatePreferences({ dashboard_layout: { ...preferences.dashboard_layout, hidden_sections: [], collapsed_sections: [] } })
  }

  const {
    stats,
    enhancedStats,
    activity,
    isLoading,
    isLoadingEnhanced,
    lastUpdated,
    showEnhancedStats,
    setShowEnhancedStats,
    fetchData,
    fetchEnhancedStats,
    dismissAlert,
    formatLastUpdated,
    getActionableAlerts,
    peakInsights,
  } = useStaffDashboardData({ token, isAuthenticated })

  useEffect(() => { if (!authLoading && (!user || (user.role === "patron" && !user.is_board_member))) { toast.error(t('toast.acquisitionManagement.staffAccessRequired')); navigate("/account") } }, [authLoading, isAuthenticated, user, navigate, t])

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
      default: return <BookOpen aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
    }
  }



  if (authLoading || isLoading) return <div className="flex items-center justify-center min-h-[400px]" role="status" aria-live="polite"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" /><span className="sr-only">Loading dashboard…</span></div>
  if (!user || (user.role === "patron" && !user.is_board_member)) return <></>

  return (
    <AdminShell title="Staff Dashboard" subtitle={`Welcome back, ${user.first_name}!`}>
        <div className="space-y-6">
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <div className="flex items-center gap-2 flex-wrap">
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
              <button onClick={toggleDeskMode} className={`hidden md:flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${isDeskMode ? "bg-lsc-orange text-white hover:bg-lsc-orange/90" : "text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20"}`} aria-pressed={isDeskMode}><Monitor aria-hidden="true" className="w-4 h-4" /><span className="hidden sm:inline">Desk Mode</span></button>
              {/* Mobile overflow menu */}
              <div className="relative md:hidden" ref={moreMenuRef}>
                <button onClick={() => setShowMoreToolbar(!showMoreToolbar)} className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors border border-lsc-border dark:border-earth-700" aria-label="More actions"><MoreVertical aria-hidden="true" className="w-4 h-4" /></button>
                {showMoreToolbar && (
                  <div className="absolute right-0 top-full mt-1 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl shadow-lg py-1 z-50 min-w-[180px]">
                    <button onClick={() => { toggleDeskMode(); setShowMoreToolbar(false) }} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/20"><Monitor aria-hidden="true" className="w-4 h-4" />Desk Mode</button>
                    {hiddenSections.length > 0 && (
                      <button onClick={() => { restoreAllSections(); setShowMoreToolbar(false) }} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/20"><EyeOff aria-hidden="true" className="w-4 h-4" />{hiddenSections.length} Hidden</button>
                    )}
                    <Link to="/staff/end-of-day" className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/20" onClick={() => setShowMoreToolbar(false)}><Clock aria-hidden="true" className="w-4 h-4" />Close Library</Link>
                  </div>
                )}
              </div>
              {hiddenSections.length > 0 && (
                <button onClick={restoreAllSections} className="hidden md:flex items-center gap-2 px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors border border-lsc-border dark:border-earth-700"><EyeOff aria-hidden="true" className="w-4 h-4" /><span className="hidden sm:inline">{hiddenSections.length} Hidden</span><span className="sm:hidden">{hiddenSections.length}</span></button>
              )}
              <Link to="/staff/end-of-day" className="hidden md:flex items-center gap-2 px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 border border-lsc-border dark:border-earth-700 rounded-xl transition-colors"><Clock aria-hidden="true" className="w-4 h-4" />Close Library</Link>
            </div>
          </div>
          {isDeskMode ? (
            <>
              <DeskModePanel stats={stats} />
              {peakInsights.isPeakNow && (
                <div className="rounded-xl border p-3 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 flex items-center gap-2">
                  <Zap aria-hidden="true" className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="text-sm font-medium text-amber-800 dark:text-amber-200">Peak mode active</span>
                </div>
              )}
            </>
          ) : showEnhancedStats ? (
            <EnhancedStatsPanel stats={enhancedStats} isLoading={isLoadingEnhanced} />
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
                <Link to="/staff/circulation?tab=checkout" className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm hover:ring-2 hover:ring-lsc-orange/50 transition-all cursor-pointer"><LogOut aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats?.checkouts_today || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Checkouts Today</p></Link>
                <Link to="/staff/circulation?tab=checkin" className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm hover:ring-2 hover:ring-lsc-orange/50 transition-all cursor-pointer"><LogIn aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats?.returns_today || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Returns Today</p></Link>
                <Link to="/staff/circulation?tab=holds" className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm hover:ring-2 hover:ring-lsc-orange/50 transition-all cursor-pointer"><Bell aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">{stats?.ready_holds || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Holds Ready</p></Link>
                <Link to="/staff/circulation?tab=overdues" className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm hover:ring-2 hover:ring-lsc-orange/50 transition-all cursor-pointer"><AlertTriangle aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mb-3" /><p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">{stats?.overdue_count || stats?.overdue_items || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Overdue Items</p></Link>
                <Link to="/staff/circulation?tab=holds" className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm hover:ring-2 hover:ring-lsc-orange/50 transition-all cursor-pointer"><Bookmark aria-hidden="true" className="w-8 h-8 text-lsc-dark/70 dark:text-lsc-cream/70 mb-3" /><p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats?.pending_holds || stats?.active_holds || 0}</p><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Pending Holds</p></Link>
              </div>

              {staffSchedulingEnabled && !isSectionHidden("my-shifts") && (
                <DashboardSection id="my-shifts" title="My Shifts" collapsed={isSectionCollapsed("my-shifts")} onToggleCollapse={toggleCollapse} onHide={hideSection}>
                  <MyShiftsTile />
                </DashboardSection>
              )}

              {!isSectionHidden("library-stats") && (
                <DashboardSection id="library-stats" title="Library Stats Overview" collapsed={isSectionCollapsed("library-stats")} onToggleCollapse={toggleCollapse} onHide={hideSection}>
                  <LibraryStatsOverview />
                </DashboardSection>
              )}
            </>
          )}

          {!isDeskMode && !isSectionHidden("item-lifecycle") && (
            <DashboardSection id="item-lifecycle" title="Item Lifecycle Pipeline" collapsed={isSectionCollapsed("item-lifecycle")} onToggleCollapse={toggleCollapse} onHide={hideSection}>
              <ItemLifecyclePipeline />
            </DashboardSection>
          )}

          {!isDeskMode && emergencyServicesEnabled && !isSectionHidden("panic-alerts") && (
            <DashboardSection id="panic-alerts" title="Panic Alert Tracking" icon={<Shield aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />} collapsed={isSectionCollapsed("panic-alerts")} onToggleCollapse={toggleCollapse} onHide={hideSection}>
              <PanicAlertTracking />
            </DashboardSection>
          )}

          {/* Actionable Alerts Section */}
          {getActionableAlerts().length > 0 && (
            <div className="space-y-3">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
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
                        : 'bg-earth-50 dark:bg-earth-800/20 border-lsc-border dark:border-earth-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {alert.type === 'critical' ? (
                        <AlertTriangle aria-hidden="true" className="w-5 h-5 text-red-600 dark:text-red-400" />
                      ) : alert.type === 'warning' ? (
                        <Clock aria-hidden="true" className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <Bell aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                      )}
                      <div>
                        <p className={`font-medium ${
                          alert.type === 'critical'
                            ? 'text-red-800 dark:text-red-200'
                            : alert.type === 'warning'
                            ? 'text-amber-800 dark:text-amber-200'
                            : 'text-earth-800 dark:text-lsc-orange-light/80'
                        }`}>{alert.title}</p>
                        <p className={`text-sm ${
                          alert.type === 'critical'
                            ? 'text-red-600 dark:text-red-300'
                            : alert.type === 'warning'
                            ? 'text-amber-600 dark:text-amber-300'
                            : 'text-lsc-orange dark:text-lsc-orange-light'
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
                            : 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                        }`}
                      >
                        {alert.action}
                      </Link>
                      <button
                        onClick={() => dismissAlert(alert.id)}
                        className="p-1.5 text-lsc-dark/70 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-lsc-cream/70 rounded-xl hover:bg-lsc-white dark:bg-earth-800/50 dark:hover:bg-black/20"
                        aria-label={t('aria.staff.dismissAlert')}
                      >
                        <X aria-hidden="true" className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}



          {!isDeskMode && !isSectionHidden("peak-readiness") && (
            <DashboardSection id="peak-readiness" title="Peak Time Readiness" icon={<Zap aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />} collapsed={isSectionCollapsed("peak-readiness")} onToggleCollapse={toggleCollapse} onHide={hideSection}>
              <div className="space-y-4">
                <div className={`rounded-xl border p-4 ${peakInsights.isPeakNow ? "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800" : "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                        <Zap aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
                        {peakInsights.isPeakNow ? "Peak mode active" : "Prepared mode"}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        {peakInsights.incomingRush ? "Incoming rush in the next hour." : "No immediate rush. Monitoring patterns."}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-lsc-cream dark:bg-lsc-brown/30">
                    <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Predicted busy windows</p>
                    {peakInsights.predictedPeakHours.length === 0 ? (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('staffDashboard.gatheringHistoryToForecastToday')}</p>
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
              </div>
            </DashboardSection>
          )}
          {!isDeskMode && !isSectionHidden("recent-activity") && (
            <DashboardSection id="recent-activity" title="Recent Activity" collapsed={isSectionCollapsed("recent-activity")} onToggleCollapse={toggleCollapse} onHide={hideSection}>
              {activity.length === 0 ? <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-8">No recent activity</p> : (
                <div className="space-y-3">{activity.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl">
                    <div className="w-8 h-8 bg-lsc-white dark:bg-lsc-brown rounded-full flex items-center justify-center flex-shrink-0">{getActivityIcon(item.type)}</div>
                    <div className="flex-1 min-w-0"><p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{item.description}</p><p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{item.item_title}</p></div>
                    <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">{formatTime(item.timestamp)}</span>
                  </div>
                ))}</div>
              )}
            </DashboardSection>
          )}
      </div>
    </AdminShell>
  )
}
