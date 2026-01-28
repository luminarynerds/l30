import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell, AlertTriangle, Clock, Award, TrendingUp, MessageCircle,
  Check, Trash2, Filter, ChevronLeft, ChevronRight, Loader2,
  CheckCheck, Circle, RefreshCw
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import toast from 'react-hot-toast'
import { clsx } from '../utils/helpers'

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
    colorClass: 'text-blue-600 dark:text-blue-400',
    bgClass: 'bg-blue-100 dark:bg-blue-900/30',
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

export default function NotificationsPage(): React.ReactElement {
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

      const data = await api.get(`/api/v1/strategic/notifications?${params.toString()}`)
      setNotifications(data.notifications || data || [])
      setTotalPages(data.total_pages || 1)
      setTotalCount(data.total || (data.notifications || data || []).length)
    } catch {
      toast.error('Failed to load notifications')
      setNotifications([])
    } finally {
      setLoading(false)
    }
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
      await api.put(`/api/v1/strategic/notifications/${notification.id}/read`, { is_read: !notification.is_read })
      setNotifications(prev =>
        prev.map(n => (n.id === notification.id ? { ...n, is_read: !n.is_read } : n))
      )
      toast.success(notification.is_read ? 'Marked as unread' : 'Marked as read')
    } catch {
      toast.error('Failed to update notification')
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev)
        next.delete(notification.id)
        return next
      })
    }
  }

  const handleDelete = async (notification: Notification) => {
    setProcessingIds(prev => new Set(prev).add(notification.id))
    try {
      await api.delete(`/api/v1/strategic/notifications/${notification.id}`)
      setNotifications(prev => prev.filter(n => n.id !== notification.id))
      setTotalCount(prev => prev - 1)
      toast.success('Notification deleted')
    } catch {
      toast.error('Failed to delete notification')
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev)
        next.delete(notification.id)
        return next
      })
    }
  }

  const handleMarkAllRead = async () => {
    setMarkingAllRead(true)
    try {
      await api.post('/api/v1/strategic/notifications/mark-all-read')
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      toast.success('All notifications marked as read')
    } catch {
      toast.error('Failed to mark all as read')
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

  const getNotificationIcon = (type: string) => {
    return notificationConfig[type] || notificationConfig.progress
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/50 dark:text-lsc-cream/50" />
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
          <p className="text-lsc-dark/60 dark:text-lsc-cream/60">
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
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-xl flex items-center justify-center">
              <Bell className="w-6 h-6 text-lsc-orange" />
            </div>
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Notifications
              </h1>
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                Strategic planning updates and alerts
              </p>
            </div>
          </div>
        </div>

        {/* Filters and Actions Bar */}
        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                  className="px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                >
                  {typeFilterOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <select
                value={readFilter}
                onChange={(e) => setReadFilter(e.target.value as ReadFilter)}
                className="px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              >
                {readFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <button
                onClick={fetchNotifications}
                disabled={loading}
                className="p-1.5 rounded-lg text-lsc-dark/50 dark:text-lsc-cream/50 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
                aria-label="Refresh"
              >
                <RefreshCw className={clsx('w-4 h-4', loading && 'motion-safe:animate-spin')} />
              </button>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  disabled={markingAllRead}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-lsc-orange hover:text-lsc-orange/80 transition-colors disabled:opacity-50"
                >
                  {markingAllRead ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <CheckCheck className="w-4 h-4" />
                  )}
                  Mark all as read
                </button>
              )}
              <span className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50">
                {totalCount} notification{totalCount !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/50 dark:text-lsc-cream/50" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-16 text-center">
              <Bell className="w-16 h-16 text-lsc-dark/10 dark:text-lsc-cream/10 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                No notifications
              </h3>
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                {typeFilter !== 'all' || readFilter !== 'all'
                  ? 'No notifications match your current filters'
                  : 'Strategic planning updates will appear here'}
              </p>
            </div>
          ) : (
            <ul role="list" className="divide-y divide-lsc-border dark:divide-earth-700">
              {notifications.map((notification) => {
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
                    <div className="flex items-start gap-4 p-4 sm:p-6">
                      {/* Icon */}
                      <div
                        className={clsx(
                          'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                          bgClass
                        )}
                      >
                        <Icon className={clsx('w-5 h-5', colorClass)} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <button
                              onClick={() => handleNotificationClick(notification)}
                              className="text-left group"
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3
                                  className={clsx(
                                    'font-medium group-hover:text-lsc-orange transition-colors',
                                    notification.is_read
                                      ? 'text-lsc-dark/80 dark:text-lsc-cream/80'
                                      : 'text-lsc-dark dark:text-lsc-cream'
                                  )}
                                >
                                  {notification.title}
                                </h3>
                                {!notification.is_read && (
                                  <span className="w-2 h-2 rounded-full bg-lsc-orange flex-shrink-0" />
                                )}
                              </div>
                            </button>
                            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
                              {notification.message}
                            </p>
                            <div className="flex items-center gap-3 mt-2">
                              <span
                                className={clsx(
                                  'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium',
                                  bgClass,
                                  colorClass
                                )}
                              >
                                {label}
                              </span>
                              <span className="text-xs text-lsc-dark/40 dark:text-lsc-cream/40">
                                {formatDateTime(notification.created_at)}
                              </span>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleMarkAsRead(notification)}
                              disabled={isProcessing}
                              className={clsx(
                                'p-2 rounded-lg transition-colors',
                                notification.is_read
                                  ? 'text-lsc-dark/40 dark:text-lsc-cream/40 hover:bg-lsc-cream dark:hover:bg-earth-700'
                                  : 'text-lsc-orange hover:bg-lsc-orange/10'
                              )}
                              aria-label={notification.is_read ? 'Mark as unread' : 'Mark as read'}
                              title={notification.is_read ? 'Mark as unread' : 'Mark as read'}
                            >
                              {isProcessing ? (
                                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              ) : notification.is_read ? (
                                <Circle className="w-4 h-4" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              onClick={() => handleDelete(notification)}
                              disabled={isProcessing}
                              className="p-2 rounded-lg text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                              aria-label="Delete notification"
                              title="Delete notification"
                            >
                              {isProcessing ? (
                                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-t border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-800/50">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
                className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>

              <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                Page {page} of {totalPages}
              </span>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages || loading}
                className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
