import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { API_BASE } from '@/api/types';
import {
  Bell, AlertTriangle, Clock, Award, TrendingUp, MessageCircle,
  Check, Trash2, Filter, ChevronLeft, ChevronRight, Loader2,
  CheckCheck, Circle, RefreshCw, Settings, Undo2, Eye, List,
  Maximize2, Minimize2
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import api from '../api/api'
import toast from 'react-hot-toast'
import { clsx } from '../utils/helpers'
import { EMPTY_STATE_MESSAGES } from '../constants/brandMessages'
import { Button } from '@/components/ui/Button'
import { useTranslation} from '@/i18n'

// View density options for different user preferences
type ViewDensity = 'comfortable' | 'compact'

// Focus mode shows one notification at a time to reduce overwhelm
type ViewMode = 'list' | 'focus'

// Notification types and their corresponding icons/colors
const notificationConfig: Record<string, { icon: React.ElementType; colorClass: string; bgClass: string; label: string }> = {
  goal_risk: {
    icon: AlertTriangle,
    colorClass: 'text-yellow-600 dark:text-yellow-400',
    bgClass: 'bg-yellow-100 dark:bg-yellow-900/30',
    label: 'Goal Risk',
  },
  deadline: {
    icon: Clock,
    colorClass: 'text-orange-600 dark:text-orange-400',
    bgClass: 'bg-orange-100 dark:bg-orange-900/30',
    label: 'Deadline',
  },
  milestone: {
    icon: Award,
    colorClass: 'text-green-600 dark:text-green-400',
    bgClass: 'bg-green-100 dark:bg-green-900/30',
    label: 'Milestone',
  },
  progress: {
    icon: TrendingUp,
    colorClass: 'text-lsc-orange dark:text-lsc-orange-light',
    bgClass: 'bg-earth-100 dark:bg-earth-800/30',
    label: 'Progress',
  },
  comment: {
    icon: MessageCircle,
    colorClass: 'text-purple-600 dark:text-purple-400',
    bgClass: 'bg-purple-100 dark:bg-purple-900/30',
    label: 'Comment',
  },
}

interface Notification {
  id: number
  type: string
  title: string
  message: string
  is_read: boolean
  created_at: string
  link_url?: string
  related_goal_id?: number
  related_milestone_id?: number
}

type TypeFilter = 'all' | 'goals' | 'milestones' | 'deadlines'
type ReadFilter = 'all' | 'read' | 'unread'

const typeFilterOptions: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: 'goals', label: 'Goals' },
  { value: 'milestones', label: 'Milestones' },
  { value: 'deadlines', label: 'Deadlines' },
]

const readFilterOptions: { value: ReadFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
]

function formatDateTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))

  if (diffInDays === 0) {
    return `Today at ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
  } else if (diffInDays === 1) {
    return `Yesterday at ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
  } else if (diffInDays < 7) {
    return date.toLocaleDateString([], { weekday: 'long', hour: 'numeric', minute: '2-digit' })
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

// Group notifications by date for easier scanning
function getDateGroup(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))

  if (diffInDays === 0) return 'Today'
  if (diffInDays === 1) return 'Yesterday'
  if (diffInDays < 7) return 'This Week'
  if (diffInDays < 30) return 'This Month'
  return 'Earlier'
}

// Group notifications by their date group
function groupNotificationsByDate(notifications: Notification[]): Map<string, Notification[]> {
  const groups = new Map<string, Notification[]>()
  const order = ['Today', 'Yesterday', 'This Week', 'This Month', 'Earlier']

  // Initialize groups in order
  order.forEach(group => groups.set(group, []))

  notifications.forEach(notification => {
    const group = getDateGroup(notification.created_at)
    const existing = groups.get(group) || []
    existing.push(notification)
    groups.set(group, existing)
  })

  // Remove empty groups
  order.forEach(group => {
    if (groups.get(group)?.length === 0) {
      groups.delete(group)
    }
  })

  return groups
}

export default function NotificationsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [readFilter, setReadFilter] = useState<ReadFilter>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set())
  const [markingAllRead, setMarkingAllRead] = useState(false)
  const perPage = 20

  // Neurodivergent-friendly features
  const [viewDensity, setViewDensity] = useState<ViewDensity>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('notifications-density') as ViewDensity) || 'comfortable'
    }
    return 'comfortable'
  })
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('notifications-view-mode') as ViewMode) || 'list'
    }
    return 'list'
  })
  const [focusIndex, setFocusIndex] = useState(0)
  const [deletedNotification, setDeletedNotification] = useState<Notification | null>(null)
  const undoTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Persist preferences
  useEffect(() => {
    localStorage.setItem('notifications-density', viewDensity)
  }, [viewDensity])

  useEffect(() => {
    localStorage.setItem('notifications-view-mode', viewMode)
  }, [viewMode])

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('page', page.toString())
      params.append('limit', perPage.toString())

      if (typeFilter !== 'all') {
        // Map filter to notification types
        const typeMap: Record<string, string[]> = {
          goals: ['goal_risk', 'progress'],
          milestones: ['milestone'],
          deadlines: ['deadline'],
        }
        const types = typeMap[typeFilter]
        if (types) {
          types.forEach(t => params.append('type', t))
        }
      }

      if (readFilter !== 'all') {
        params.append('is_read', readFilter === 'read' ? 'true' : 'false')
      }

      const data = await api.get(`${API_BASE}/strategic/notifications?${params.toString()}`)
      setNotifications(data.notifications || data || [])
      setTotalPages(data.total_pages || 1)
      setTotalCount(data.total || (data.notifications || data || []).length)
    } catch {
      toast.error(t('notifications.failedToLoadNotifications'))
      setNotifications([])
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, typeFilter, readFilter])

  useEffect(() => {
    if (isAuthenticated) {
      fetchNotifications()
    }
  }, [isAuthenticated, fetchNotifications])

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1)
  }, [typeFilter, readFilter])

  const handleMarkAsRead = async (notification: Notification) => {
    setProcessingIds(prev => new Set(prev).add(notification.id))
    try {
      await api.put(`${API_BASE}/strategic/notifications/${notification.id}/read`, { is_read: !notification.is_read })
      setNotifications(prev =>
        prev.map(n => (n.id === notification.id ? { ...n, is_read: !n.is_read } : n))
      )
      toast.success(notification.is_read ? t('toast.notifications.markedAsUnread') : t('toast.notifications.markedAsRead'))
    } catch {
      toast.error(t('notifications.failedToUpdateNotification'))
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev)
        next.delete(notification.id)
        return next
      })
    }
  }

  const handleDelete = async (notification: Notification) => {
    // Clear any existing undo timeout
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current)
    }

    setProcessingIds(prev => new Set(prev).add(notification.id))
    try {
      await api.delete(`${API_BASE}/strategic/notifications/${notification.id}`)
      setNotifications(prev => prev.filter(n => n.id !== notification.id))
      setTotalCount(prev => prev - 1)
      setDeletedNotification(notification)

      // Clear undo option after 8 seconds (generous time for decision-making)
      undoTimeoutRef.current = setTimeout(() => {
        setDeletedNotification(null)
      }, 8000)

      toast.success(
        <div className="flex items-center gap-2">
          <span>Notification deleted</span>
        </div>,
        { duration: 5000 }
      )
    } catch {
      toast.error(t('notifications.failedToDeleteNotification'))
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev)
        next.delete(notification.id)
        return next
      })
    }
  }

  const handleUndoDelete = async () => {
    if (!deletedNotification) return

    // Clear the timeout
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current)
    }

    // Restore the notification to the list (optimistic)
    setNotifications(prev => {
      const restored = [...prev, deletedNotification]
      // Sort by created_at descending
      return restored.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    })
    setTotalCount(prev => prev + 1)
    setDeletedNotification(null)
    toast.success(t('toast.notifications.notificationRestored'))
  }

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current)
      }
    }
  }, [])

  const handleMarkAllRead = async () => {
    setMarkingAllRead(true)
    try {
      await api.post(`${API_BASE}/strategic/notifications/mark-all-read`)
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      toast.success(t('notifications.allNotificationsMarkedAsRead'))
    } catch {
      toast.error(t('notifications.failedToMarkAllAs'))
    } finally {
      setMarkingAllRead(false)
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    // Mark as read if unread
    if (!notification.is_read) {
      handleMarkAsRead(notification)
    }

    // Navigate to related item
    if (notification.link_url) {
      navigate(notification.link_url)
    } else if (notification.related_goal_id) {
      navigate(`/strategic-plan?goal=${notification.related_goal_id}`)
    } else if (notification.related_milestone_id) {
      navigate(`/strategic-plan?milestone=${notification.related_milestone_id}`)
    }
  }

  const getNotificationIcon = (type: string): { icon: React.ElementType; colorClass: string; bgClass: string; label: string } => {
    return notificationConfig[type] ?? notificationConfig['progress']!
  }

  const unreadCount = notifications.filter(n => !n.is_read).length
  const groupedNotifications = groupNotificationsByDate(notifications)

  // Focus mode navigation
  const handleFocusNavigation = (direction: 'prev' | 'next') => {
    if (direction === 'next' && focusIndex < notifications.length - 1) {
      setFocusIndex(prev => prev + 1)
    } else if (direction === 'prev' && focusIndex > 0) {
      setFocusIndex(prev => prev - 1)
    }
  }

  // Keyboard shortcuts for accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle if not in an input field
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }

      if (viewMode === 'focus' && notifications.length > 0) {
        const currentNotification = notifications[focusIndex]

        switch (e.key) {
          case 'j':
          case 'ArrowDown':
            e.preventDefault()
            handleFocusNavigation('next')
            break
          case 'k':
          case 'ArrowUp':
            e.preventDefault()
            handleFocusNavigation('prev')
            break
          case 'x':
            if (currentNotification) {
              handleMarkAsRead(currentNotification)
            }
            break
          case 'Enter':
            if (currentNotification) {
              handleNotificationClick(currentNotification)
            }
            break
        }
      }

      // Global shortcuts
      if (e.key === 'r' && !e.metaKey && !e.ctrlKey) {
        fetchNotifications()
      }
      if (e.key === 'z' && (e.metaKey || e.ctrlKey) && deletedNotification) {
        e.preventDefault()
        handleUndoDelete()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, focusIndex, notifications, deletedNotification])

  // Reset focus index when notifications change
  useEffect(() => {
    setFocusIndex(0)
  }, [notifications.length])

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen py-12 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <Bell className="w-16 h-16 text-lsc-dark/20 dark:text-lsc-cream/20 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            Sign in to view notifications
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Please sign in to access your strategic planning notifications.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-xl flex items-center justify-center">
                <Bell className="w-6 h-6 text-lsc-orange" />
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Notifications
                </h1>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Strategic planning updates and alerts
                </p>
              </div>
            </div>

            {/* Settings and View Controls */}
            <div className="flex items-center gap-2">
              {/* View Mode Toggle */}
              <div className="flex items-center bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-1">
                <Button variant="secondary"
                  onClick={() => setViewMode('list')}
                  aria-label={t('aria.notifications.listView')}
                  title={t('notifications.listViewSeeAllNotifications')}
                >
                  <List className="w-4 h-4" />
                  <span className="hidden sm:inline">List</span>
                </Button>
                <Button variant="secondary"
                  onClick={() => setViewMode('focus')}
                  aria-label={t('aria.notifications.focusView')}
                  title={t('notifications.focusViewOneNotificationAt')}
                >
                  <Eye className="w-4 h-4" />
                  <span className="hidden sm:inline">Focus</span>
                </Button>
              </div>

              {/* Density Toggle */}
              <Button variant="secondary" size="sm"
                onClick={() => setViewDensity(prev => prev === 'comfortable' ? 'compact' : 'comfortable')}
                aria-label={viewDensity === 'comfortable' ? 'Switch to compact view' : 'Switch to comfortable view'}
                title={viewDensity === 'comfortable' ? 'Compact view (less spacing)' : 'Comfortable view (more spacing)'}
              >
                {viewDensity === 'comfortable' ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </Button>

              {/* Settings Link */}
              <Link
                to="/account?tab=notifications"
                className="p-2 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
                aria-label={t('aria.notifications.notificationSettings')}
                title="Manage notification preferences"
              >
                <Settings className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Progress Summary - Clear feedback on what needs attention */}
          {!loading && unreadCount > 0 && (
            <div className="mt-4 p-4 bg-lsc-orange/5 dark:bg-lsc-orange/10 border border-lsc-orange/20 rounded-xl">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-lsc-orange/20 rounded-lg flex items-center justify-center">
                    <span className="text-lg font-bold text-lsc-orange">{unreadCount}</span>
                  </div>
                  <div>
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {unreadCount === 1 ? '1 unread notification' : `${unreadCount} unread notifications`}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {viewMode === 'focus' ? 'Use arrow keys or j/k to navigate' : 'Review at your own pace'}
                    </p>
                  </div>
                </div>
                <Button variant="primary"
                  onClick={handleMarkAllRead}
                  disabled={markingAllRead}
                >
                  {markingAllRead ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <CheckCheck className="w-4 h-4" />
                  )}
                  Clear all
                </Button>
              </div>
            </div>
          )}

          {/* Undo Delete Bar */}
          {deletedNotification && (
            <div className="mt-4 p-3 bg-earth-100 dark:bg-earth-700 border border-earth-200 dark:border-earth-500 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                <Trash2 className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                <span>Notification deleted</span>
              </div>
              <Button variant="secondary"
                onClick={handleUndoDelete}
              >
                <Undo2 className="w-4 h-4" />
                Undo
                <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">(Ctrl+Z)</span>
              </Button>
            </div>
          )}
        </div>

        {/* Filters Bar - Simplified and clear */}
        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Filters with clear labels */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
                <label htmlFor="type-filter" className="sr-only">Filter by type</label>
                <select
                  id="type-filter"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                  className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                >
                  {typeFilterOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <label htmlFor="read-filter" className="sr-only">{t('notifications.filterByReadStatus2')}</label>
              <select
                id="read-filter"
                value={readFilter}
                onChange={(e) => setReadFilter(e.target.value as ReadFilter)}
                className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              >
                {readFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <Button variant="secondary"
                onClick={fetchNotifications}
                disabled={loading}
                aria-label={t('aria.notifications.refreshNotifications')}
                title="Refresh (R)"
              >
                <RefreshCw className={clsx('w-4 h-4', loading && 'motion-safe:animate-spin')} />
                <span className="text-sm">Refresh</span>
              </Button>
            </div>

            {/* Count indicator */}
            <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <span>{totalCount} total</span>
              {unreadCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-lsc-orange font-medium">{unreadCount} unread</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 overflow-hidden">
          {loading ? (
            // Skeleton loading for reduced anxiety while waiting
            <div className="divide-y divide-lsc-border dark:divide-earth-700">
              {[1, 2, 3].map((i) => (
                <div key={i} className={clsx('p-4 sm:p-6', viewDensity === 'compact' && 'p-3 sm:p-4')}>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-lsc-cream dark:bg-earth-700 motion-safe:animate-pulse" />
                    <div className="flex-1 space-y-3">
                      <div className="h-4 bg-lsc-cream dark:bg-earth-700 rounded w-3/4 motion-safe:animate-pulse" />
                      <div className="h-3 bg-lsc-cream dark:bg-earth-700 rounded w-1/2 motion-safe:animate-pulse" />
                      <div className="h-3 bg-lsc-cream dark:bg-earth-700 rounded w-1/4 motion-safe:animate-pulse" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <Bell className="w-16 h-16 text-lsc-dark/10 dark:text-lsc-cream/10 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                {typeFilter !== 'all' || readFilter !== 'all'
                  ? EMPTY_STATE_MESSAGES.notifications.noNotificationsWithFilters.message
                  : EMPTY_STATE_MESSAGES.notifications.noNotifications.message}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4 max-w-sm mx-auto leading-relaxed">
                {typeFilter !== 'all' || readFilter !== 'all'
                  ? EMPTY_STATE_MESSAGES.notifications.noNotificationsWithFilters.suggestion
                  : EMPTY_STATE_MESSAGES.notifications.noNotifications.suggestion}
              </p>
              {(typeFilter !== 'all' || readFilter !== 'all') && (
                <Button variant="primary"
                  onClick={() => { setTypeFilter('all'); setReadFilter('all'); }}
                >
                  {EMPTY_STATE_MESSAGES.notifications.noNotificationsWithFilters.ctaText}
                </Button>
              )}
            </div>
          ) : viewMode === 'focus' ? (
            // Focus mode - one notification at a time
            <div className="p-6 sm:p-8">
              {notifications.length > 0 && (
                <>
                  {/* Progress indicator */}
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {focusIndex + 1} of {notifications.length}
                    </span>
                    <div className="flex items-center gap-1">
                      {notifications.map((_, idx) => (
                        <Button variant="primary"
                          key={idx}
                          onClick={() => setFocusIndex(idx)}
                          aria-label={`Go to notification ${idx + 1}`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Current notification */}
                  {(() => {
                    const notification = notifications[focusIndex]
                    if (!notification) return null
                    const { icon: Icon, colorClass, bgClass, label } = getNotificationIcon(notification.type)
                    const isProcessing = processingIds.has(notification.id)

                    return (
                      <div
                        className={clsx(
                          'p-6 rounded-xl border-2 transition-colors',
                          notification.is_read
                            ? 'border-lsc-border dark:border-earth-500 bg-white dark:bg-earth-800'
                            : 'border-lsc-orange/30 bg-lsc-orange/5 dark:bg-lsc-orange/10'
                        )}
                      >
                        <div className="flex items-start gap-4 mb-4">
                          <div className={clsx('w-12 h-12 rounded-xl flex items-center justify-center', bgClass)}>
                            <Icon className={clsx('w-6 h-6', colorClass)} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={clsx('px-2 py-0.5 rounded text-xs font-medium', bgClass, colorClass)}>
                                {label}
                              </span>
                              {!notification.is_read && (
                                <span className="px-2 py-0.5 rounded text-xs font-medium bg-lsc-orange/20 text-lsc-orange">
                                  Unread
                                </span>
                              )}
                            </div>
                            <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream leading-relaxed">
                              {notification.title}
                            </h3>
                          </div>
                        </div>

                        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed mb-4 text-base">
                          {notification.message}
                        </p>

                        <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
                          {formatDateTime(notification.created_at)}
                        </div>

                        {/* Actions - clear labels */}
                        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                          {(notification.link_url || notification.related_goal_id || notification.related_milestone_id) && (
                            <Button variant="primary"
                              onClick={() => handleNotificationClick(notification)}
                            >
                              View details
                            </Button>
                          )}
                          <Button variant="primary"
                            onClick={() => handleMarkAsRead(notification)}
                            disabled={isProcessing}
                          >
                            {isProcessing ? (
                              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                            ) : notification.is_read ? (
                              <>
                                <Circle className="w-4 h-4" />
                                Mark unread
                              </>
                            ) : (
                              <>
                                <Check className="w-4 h-4" />
                                Mark as read
                              </>
                            )}
                          </Button>
                          <Button variant="danger"
                            onClick={() => handleDelete(notification)}
                            disabled={isProcessing}
                          >
                            {isProcessing ? (
                              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                            ) : (
                              <>
                                <Trash2 className="w-4 h-4" />
                                Delete
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    )
                  })()}

                  {/* Navigation */}
                  <div className="flex items-center justify-between mt-6">
                    <Button variant="secondary"
                      onClick={() => handleFocusNavigation('prev')}
                      disabled={focusIndex === 0}
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Previous
                      <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">(↑/k)</span>
                    </Button>
                    <Button variant="secondary"
                      onClick={() => handleFocusNavigation('next')}
                      disabled={focusIndex === notifications.length - 1}
                    >
                      Next
                      <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">(↓/j)</span>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          ) : (
            // List mode with date grouping
            <div>
              {Array.from(groupedNotifications.entries()).map(([dateGroup, groupNotifications]) => (
                <div key={dateGroup}>
                  {/* Date group header */}
                  <div className="px-4 sm:px-6 py-3 bg-lsc-cream/50 dark:bg-earth-700/50 border-b border-lsc-border dark:border-earth-700">
                    <h2 className="text-sm font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                      {dateGroup}
                      <span className="ml-2 font-normal text-lsc-dark/70 dark:text-lsc-cream/70">
                        ({groupNotifications.length})
                      </span>
                    </h2>
                  </div>

                  <ul role="list" className="divide-y divide-lsc-border dark:divide-earth-700">
                    {groupNotifications.map((notification) => {
                      const { icon: Icon, colorClass, bgClass, label } = getNotificationIcon(notification.type)
                      const isProcessing = processingIds.has(notification.id)

                      return (
                        <li
                          key={notification.id}
                          className={clsx(
                            'relative transition-colors',
                            notification.is_read
                              ? 'bg-white dark:bg-earth-800'
                              : 'bg-lsc-cream/30 dark:bg-earth-700/30'
                          )}
                        >
                          <div className={clsx(
                            'flex items-start gap-4',
                            viewDensity === 'comfortable' ? 'p-4 sm:p-6' : 'p-3 sm:p-4'
                          )}>
                            {/* Icon */}
                            <div
                              className={clsx(
                                'rounded-lg flex items-center justify-center flex-shrink-0',
                                viewDensity === 'comfortable' ? 'w-10 h-10' : 'w-8 h-8',
                                bgClass
                              )}
                            >
                              <Icon className={clsx(viewDensity === 'comfortable' ? 'w-5 h-5' : 'w-4 h-4', colorClass)} />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                  <Button variant="secondary"
                                    onClick={() => handleNotificationClick(notification)}
                                  >
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h3
                                        className={clsx(
                                          'font-medium group-hover:text-lsc-orange transition-colors leading-snug',
                                          viewDensity === 'comfortable' ? 'text-base' : 'text-sm',
                                          notification.is_read
                                            ? 'text-lsc-dark/80 dark:text-lsc-cream/80'
                                            : 'text-lsc-dark dark:text-lsc-cream'
                                        )}
                                      >
                                        {notification.title}
                                      </h3>
                                      {!notification.is_read && (
                                        <span className="w-2 h-2 rounded-full bg-lsc-orange flex-shrink-0" aria-label={t('aria.notifications.unread')} />
                                      )}
                                    </div>
                                  </Button>
                                  <p className={clsx(
                                    'text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 leading-relaxed',
                                    viewDensity === 'comfortable' ? 'text-sm' : 'text-xs'
                                  )}>
                                    {notification.message}
                                  </p>
                                  <div className={clsx(
                                    'flex items-center gap-3',
                                    viewDensity === 'comfortable' ? 'mt-2' : 'mt-1.5'
                                  )}>
                                    <span
                                      className={clsx(
                                        'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium',
                                        bgClass,
                                        colorClass
                                      )}
                                    >
                                      {label}
                                    </span>
                                    <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                      {formatDateTime(notification.created_at)}
                                    </span>
                                  </div>
                                </div>

                                {/* Actions with labels on hover */}
                                <div className="flex items-center gap-1">
                                  <Button variant="primary" size="sm"
                                    onClick={() => handleMarkAsRead(notification)}
                                    disabled={isProcessing}
                                    aria-label={notification.is_read ? 'Mark as unread' : 'Mark as read (x)'}
                                    title={notification.is_read ? 'Mark as unread' : 'Mark as read (x)'}
                                  >
                                    {isProcessing ? (
                                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                    ) : notification.is_read ? (
                                      <Circle className="w-4 h-4" />
                                    ) : (
                                      <Check className="w-4 h-4" />
                                    )}
                                  </Button>
                                  <Button variant="danger" size="sm"
                                    onClick={() => handleDelete(notification)}
                                    disabled={isProcessing}
                                    aria-label={t('aria.notifications.deleteNotification')}
                                    title="Delete notification"
                                  >
                                    {isProcessing ? (
                                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                    ) : (
                                      <Trash2 className="w-4 h-4" />
                                    )}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && viewMode === 'list' && (
            <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-t border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-800/50">
              <Button variant="secondary"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>

              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Page {page} of {totalPages}
              </span>

              <Button variant="secondary"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages || loading}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>

        {/* Keyboard Shortcuts Help - collapsible for those who want it */}
        <details className="mt-6 bg-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 overflow-hidden">
          <summary className="px-4 py-3 cursor-pointer text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors list-none flex items-center gap-2">
            <span className="text-xs bg-lsc-cream dark:bg-earth-700 px-2 py-0.5 rounded font-mono">?</span>
            Keyboard shortcuts
          </summary>
          <div className="px-4 pb-4 pt-2 border-t border-lsc-border dark:border-earth-700">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">Navigation</h4>
                <div className="space-y-1 text-lsc-dark/70 dark:text-lsc-cream/70">
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">↑</kbd>
                    <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">k</kbd>
                    <span>{t('notifications.previousNotificationFocusMode')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">↓</kbd>
                    <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">j</kbd>
                    <span>{t('notifications.nextNotificationFocusMode')}</span>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">Actions</h4>
                <div className="space-y-1 text-lsc-dark/70 dark:text-lsc-cream/70">
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">x</kbd>
                    <span>{t('notifications.toggleReadStatusFocusMode')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">Enter</kbd>
                    <span>{t('notifications.viewDetailsFocusMode')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">r</kbd>
                    <span>Refresh notifications</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">Ctrl</kbd>
                    <span>+</span>
                    <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">z</kbd>
                    <span>Undo delete</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </details>

        {/* Accessibility note */}
        <p className="mt-4 text-xs text-center text-lsc-dark/60 dark:text-lsc-cream/70">
          Use Focus mode for a calmer, one-at-a-time view. Your preferences are saved automatically.
        </p>
      </div>
    </div>
  )
}