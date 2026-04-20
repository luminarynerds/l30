import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { API_BASE } from '@/api/types'
import {
  Bell, CheckCheck, Loader2, List, Eye, Maximize2, Minimize2,
  Settings, Trash2, Undo2
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import api from '../api/api'
import toast from 'react-hot-toast'
import { clsx } from '../utils/helpers'
import { EMPTY_STATE_KEYS } from '../constants/brandMessages'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'
import { NotificationsFiltersBar } from '../components/notifications/NotificationsFiltersBar'
import { FocusModeView } from '../components/notifications/FocusModeView'
import { NotificationListItem } from '../components/notifications/NotificationListItem'
import { KeyboardShortcutsHelp } from '../components/notifications/KeyboardShortcutsHelp'
import { groupNotificationsByDate } from '../components/notifications/notifications-data'
import ConfirmDialog from '../components/ConfirmDialog'
import type { Notification, ViewDensity, ViewMode, TypeFilter, ReadFilter } from '../components/notifications/notifications-data'

function formatRelativeTime(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000)
  if (seconds < 10) return 'Updated just now'
  if (seconds < 60) return `Updated ${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Updated ${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  return `Updated ${hours}h ago`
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
  const [showMarkAllConfirm, setShowMarkAllConfirm] = useState(false)
  const [lastRefreshed, setLastRefreshed] = useState<number | null>(null)
  const [, setRefreshTick] = useState(0)
  const perPage = 20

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

  // Update "last refreshed" display every 30s
  useEffect(() => {
    const interval = setInterval(() => setRefreshTick(t => t + 1), 30000)
    return () => clearInterval(interval)
  }, [])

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
      setLastRefreshed(Date.now())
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
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current)
    }

    setProcessingIds(prev => new Set(prev).add(notification.id))
    try {
      await api.delete(`${API_BASE}/strategic/notifications/${notification.id}`)
      setNotifications(prev => prev.filter(n => n.id !== notification.id))
      setTotalCount(prev => prev - 1)
      setDeletedNotification(notification)

      undoTimeoutRef.current = setTimeout(() => {
        setDeletedNotification(null)
      }, 12000)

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

    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current)
    }

    setNotifications(prev => {
      const restored = [...prev, deletedNotification]
      return restored.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    })
    setTotalCount(prev => prev + 1)
    setDeletedNotification(null)
    toast.success(t('toast.notifications.notificationRestored'))
  }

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
    if (!notification.is_read) {
      handleMarkAsRead(notification)
    }

    if (notification.link_url) {
      navigate(notification.link_url)
    } else if (notification.related_goal_id) {
      navigate(`/strategic-plan?goal=${notification.related_goal_id}`)
    } else if (notification.related_milestone_id) {
      navigate(`/strategic-plan?milestone=${notification.related_milestone_id}`)
    }
  }

  const handleFocusNavigation = (direction: 'prev' | 'next') => {
    if (direction === 'next' && focusIndex < notifications.length - 1) {
      setFocusIndex(prev => prev + 1)
    } else if (direction === 'prev' && focusIndex > 0) {
      setFocusIndex(prev => prev - 1)
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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

  useEffect(() => {
    setFocusIndex(0)
  }, [notifications.length])

  const unreadCount = notifications.filter(n => !n.is_read).length
  const groupedNotifications = groupNotificationsByDate(notifications)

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

            <div className="flex items-center gap-2">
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
                  onClick={() => setShowMarkAllConfirm(true)}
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

        <NotificationsFiltersBar
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          readFilter={readFilter}
          setReadFilter={setReadFilter}
          loading={loading}
          onRefresh={fetchNotifications}
          totalCount={totalCount}
          unreadCount={unreadCount}
        />

        {lastRefreshed && !loading && (
          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mb-3">
            {formatRelativeTime(lastRefreshed)}
          </p>
        )}

        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 overflow-hidden">
          {loading ? (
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
                  ? t(EMPTY_STATE_KEYS.notifications.noNotificationsWithFilters.message)
                  : t(EMPTY_STATE_KEYS.notifications.noNotifications.message)}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4 max-w-sm mx-auto leading-relaxed">
                {typeFilter !== 'all' || readFilter !== 'all'
                  ? t(EMPTY_STATE_KEYS.notifications.noNotificationsWithFilters.suggestion)
                  : t(EMPTY_STATE_KEYS.notifications.noNotifications.suggestion)}
              </p>
              {(typeFilter !== 'all' || readFilter !== 'all') && (
                <Button variant="primary"
                  onClick={() => { setTypeFilter('all'); setReadFilter('all'); }}
                >
                  Clear filters
                </Button>
              )}
            </div>
          ) : viewMode === 'focus' ? (
            <FocusModeView
              notifications={notifications}
              focusIndex={focusIndex}
              setFocusIndex={setFocusIndex}
              processingIds={processingIds}
              onMarkAsRead={handleMarkAsRead}
              onDelete={handleDelete}
              onNavigate={handleFocusNavigation}
              onNotificationClick={handleNotificationClick}
            />
          ) : (
            <div>
              {Array.from(groupedNotifications.entries()).map(([dateGroup, groupNotifications]) => (
                <div key={dateGroup}>
                  <div className="px-4 sm:px-6 py-3 bg-lsc-cream/50 dark:bg-earth-700/50 border-b border-lsc-border dark:border-earth-700">
                    <h2 className="text-sm font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                      {dateGroup}
                      <span className="ml-2 font-normal text-lsc-dark/70 dark:text-lsc-cream/70">
                        ({groupNotifications.length})
                      </span>
                    </h2>
                  </div>

                  <ul role="list" className="divide-y divide-lsc-border dark:divide-earth-700">
                    {groupNotifications.map((notification) => (
                      <NotificationListItem
                        key={notification.id}
                        notification={notification}
                        viewDensity={viewDensity}
                        isProcessing={processingIds.has(notification.id)}
                        onMarkAsRead={handleMarkAsRead}
                        onDelete={handleDelete}
                        onNotificationClick={handleNotificationClick}
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && viewMode === 'list' && (
            <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-t border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-800/50">
              <Button variant="secondary"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
              >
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
              </Button>
            </div>
          )}
        </div>

        <KeyboardShortcutsHelp />

        <p className="mt-4 text-xs text-center text-lsc-dark/60 dark:text-lsc-cream/70">
          Use Focus mode for a calmer, one-at-a-time view. Your preferences are saved automatically.
        </p>
      </div>

      <ConfirmDialog
        isOpen={showMarkAllConfirm}
        title="Mark all as read"
        message="This will mark all unread notifications as read. You won't be able to undo this."
        confirmText="Mark all read"
        confirmVariant="warning"
        onConfirm={() => {
          setShowMarkAllConfirm(false)
          handleMarkAllRead()
        }}
        onCancel={() => setShowMarkAllConfirm(false)}
        loading={markingAllRead}
      />
    </div>
  )
}
