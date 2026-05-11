/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useRef, useEffect, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  Bell, AlertTriangle, Clock, Award, TrendingUp, MessageCircle,
  CheckCheck, ExternalLink, Loader2, ShieldAlert
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import api from '../api/api'
import { t } from '@/i18n'

// Notification types and their corresponding icons/colors
const notificationConfig: Record<string, { icon: React.ElementType; colorClass: string; bgClass: string }> = {
  panic_alert: {
    icon: ShieldAlert,
    colorClass: 'text-status-danger-600 dark:text-status-danger-400',
    bgClass: 'bg-status-danger-100 dark:bg-status-danger-900/40',
  },
  goal_risk: {
    icon: AlertTriangle,
    colorClass: 'text-status-warning-600 dark:text-status-warning-400',
    bgClass: 'bg-status-warning-100 dark:bg-status-warning-900/30',
  },
  deadline: {
    icon: Clock,
    colorClass: 'text-status-warning-600 dark:text-status-warning-400',
    bgClass: 'bg-status-warning-100 dark:bg-status-warning-900/30',
  },
  milestone: {
    icon: Award,
    colorClass: 'text-status-success-600 dark:text-status-success-400',
    bgClass: 'bg-status-success-100 dark:bg-status-success-900/30',
  },
  progress: {
    icon: TrendingUp,
    colorClass: 'text-lsc-rose dark:text-lsc-rose-light',
    bgClass: 'bg-earth-100 dark:bg-earth-800/30',
  },
  comment: {
    icon: MessageCircle,
    colorClass: 'text-category-600 dark:text-category-400',
    bgClass: 'bg-category-100 dark:bg-category-900/30',
  },
}

export interface Notification {
  id: number | string
  type: string
  title: string
  message: string
  is_read: boolean
  created_at: string
  link_url?: string
  action_url?: string
  related_goal_id?: number
  related_milestone_id?: number
}

interface NotificationsDropdownProps {
  className?: string
  /** Render only for this viewport to avoid duplicate DOM nodes and polling. */
  variant?: 'desktop' | 'mobile'
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return t('notificationsDropdown.justNow')
  if (diffInSeconds < 3600) return t('notificationsDropdown.minutesAgo', { count: Math.floor(diffInSeconds / 60) })
  if (diffInSeconds < 86400) return t('notificationsDropdown.hoursAgo', { count: Math.floor(diffInSeconds / 3600) })
  if (diffInSeconds < 604800) return t('notificationsDropdown.daysAgo', { count: Math.floor(diffInSeconds / 86400) })
  return date.toLocaleDateString()
}

export default function NotificationsDropdown({ className, variant }: NotificationsDropdownProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [markingAllRead, setMarkingAllRead] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const location = useLocation()

  // Close on route change
  useEffect(() => {
    setIsOpen(false)
  }, [location.pathname])

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Focus first menu item when dropdown opens via keyboard (ArrowDown)
  useEffect(() => {
    if (isOpen && !loading) {
      const menuContainer = dropdownRef.current?.querySelector('[role="menu"]')
      const firstItem = menuContainer?.querySelector('[role="menuitem"]') as HTMLElement | null
      if (firstItem && !menuContainer?.contains(document.activeElement)) {
        // Only auto-focus if focus is not already inside the menu
        // (e.g. user clicked to open, focus should stay on button)
      }
    }
  }, [isOpen, loading])

  // Fetch unread count periodically
  const fetchUnreadCount = useCallback(async () => {
    try {
      const data = await api.get('/api/v1/notifications/live/unread-count').catch(() => ({ count: 0 }))
      setUnreadCount(data.unread_count || 0)
    } catch {
      // Silently fail - user may not have access
    }
  }, [])

  // Fetch notifications when dropdown opens
  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.get('/api/v1/notifications/live?limit=10')
      setNotifications(data.items || data.notifications || data || [])
    } catch {
      setNotifications([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial fetch and polling for unread count (skip for mobile variant to avoid double polling)
  useEffect(() => {
    if (variant === 'mobile') return
    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 60000) // Poll every minute
    return () => clearInterval(interval)
  }, [fetchUnreadCount, variant])

  // Fetch notifications when dropdown opens
  useEffect(() => {
    if (isOpen) {
      fetchNotifications()
    }
  }, [isOpen, fetchNotifications])

  // Handle keyboard navigation
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (isOpen) {
      const menuContainer = dropdownRef.current?.querySelector('[role="menu"]')
      const items = menuContainer?.querySelectorAll('[role="menuitem"]') as NodeListOf<HTMLElement> | undefined
      if (items?.length) {
        const currentIndex = Array.from(items).indexOf(document.activeElement as HTMLElement)

        switch (event.key) {
          case 'ArrowDown':
            event.preventDefault()
            items[(currentIndex + 1) % items.length]!.focus()
            return
          case 'ArrowUp':
            event.preventDefault()
            items[(currentIndex - 1 + items.length) % items.length]!.focus()
            return
          case 'Home':
            event.preventDefault()
            items[0]!.focus()
            return
          case 'End':
            event.preventDefault()
            items[items.length - 1]!.focus()
            return
        }
      }
    }

    switch (event.key) {
      case 'Escape':
        setIsOpen(false)
        buttonRef.current?.focus()
        event.preventDefault()
        break
      case 'ArrowDown':
        if (!isOpen) {
          event.preventDefault()
          setIsOpen(true)
        }
        break
      case 'Tab':
        // Allow natural tab behavior but close on shift-tab from button
        if (event.shiftKey && document.activeElement === buttonRef.current) {
          setIsOpen(false)
        }
        break
    }
  }, [isOpen])

  const toggleDropdown = useCallback(() => {
    setIsOpen((prev) => !prev)
  }, [])

  const handleMarkAllRead = useCallback(async () => {
    setMarkingAllRead(true)
    try {
      await api.post('/api/v1/notifications/live/read-all')
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch {
      // Handle error silently
    } finally {
      setMarkingAllRead(false)
    }
  }, [])

  const handleNotificationClick = useCallback(async (notification: Notification) => {
    // Mark as read if unread
    if (!notification.is_read) {
      try {
        await api.post(`/api/v1/notifications/live/${notification.id}/read`)
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
        )
        setUnreadCount((prev) => Math.max(0, prev - 1))
      } catch {
        // Continue with navigation even if marking fails
      }
    }

    setIsOpen(false)

    // Navigate to related item
    const target = notification.link_url || notification.action_url
    if (target) {
      // action_url may be absolute (e.g. panic alert URLs from backend)
      if (/^https?:\/\//i.test(target)) {
        window.location.href = target
      } else {
        navigate(target)
      }
    } else if (notification.related_goal_id) {
      navigate(`/strategic-plan?goal=${notification.related_goal_id}`)
    } else if (notification.related_milestone_id) {
      navigate(`/strategic-plan?milestone=${notification.related_milestone_id}`)
    }
  }, [navigate])

  const getNotificationIcon = (type: string): { icon: React.ElementType; colorClass: string; bgClass: string } => {
    return notificationConfig[type] ?? notificationConfig['progress']!
  }

  return (
    <div ref={dropdownRef} className={clsx('relative', variant === 'desktop' && 'hidden lg:block', variant === 'mobile' && 'lg:hidden', className)} onKeyDown={handleKeyDown}>
      <button
        ref={buttonRef}
        onClick={toggleDropdown}
        className="relative p-2 rounded-full text-[#4D4D4A] dark:text-[#A8A8A2] hover:bg-[#F5F5F0] dark:hover:bg-earth-800/10 hover:text-[#111111] dark:hover:text-[#F5F5F0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={unreadCount > 0 ? t('notificationsDropdown.ariaLabelWithCount', { count: unreadCount }) : t('notificationsDropdown.ariaLabel')}
      >
        <Bell aria-hidden className="w-6 h-6" />
        {unreadCount > 0 && (
          <>
            {/* Ping animation for new notifications */}
            <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
              <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-lsc-rose opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-lsc-rose" />
            </span>
            {/* Badge with count */}
            <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-xs font-bold bg-lsc-rose text-white rounded-full shadow-sm">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          </>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={t('aria.notificationsDropdown.notifications')}
          className="absolute top-full mt-2 right-0 w-[calc(100vw-2rem)] max-w-sm sm:max-w-[384px] bg-lsc-white dark:bg-earth-900 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-800">
            <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{t('notificationsDropdown.notifications')}</h2>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                disabled={markingAllRead}
                className="flex items-center gap-1.5 text-sm text-lsc-rose hover:text-lsc-rose/80 transition-colors disabled:opacity-50"
              >
                {markingAllRead ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <CheckCheck className="w-4 h-4" />
                )}
                {t('notificationsDropdown.markAllRead')}
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-8 text-center">
                <Bell className="w-10 h-10 text-lsc-dark/20 dark:text-lsc-cream/20 mx-auto mb-2" />
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('notificationsDropdown.noNotificationsYet')}</p>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  {t('notificationsDropdown.allCaughtUp')}
                </p>
              </div>
            ) : (
              <ul role="list" className="divide-y divide-lsc-border dark:divide-earth-700">
                {notifications.map((notification) => {
                  const { icon: Icon, colorClass, bgClass } = getNotificationIcon(notification.type)
                  return (
                    <li key={notification.id} role="none">
                      <button
                        role="menuitem"
                        tabIndex={-1}
                        onClick={() => handleNotificationClick(notification)}
                        className={clsx(
                          'w-full text-left px-4 py-3 transition-colors focus-visible:outline-none focus-visible:bg-lsc-rose/10',
                          notification.is_read
                            ? 'bg-lsc-white dark:bg-earth-900 hover:bg-lsc-cream/50 dark:hover:bg-earth-800'
                            : 'bg-lsc-cream/30 dark:bg-earth-800/50 hover:bg-lsc-cream/60 dark:hover:bg-earth-800'
                        )}
                      >
                        <div className="flex gap-3">
                          <div
                            className={clsx(
                              'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
                              bgClass
                            )}
                          >
                            <Icon className={clsx('w-5 h-5', colorClass)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={clsx(
                                  'text-sm font-medium truncate',
                                  notification.is_read
                                    ? 'text-lsc-dark/80 dark:text-lsc-cream/80'
                                    : 'text-lsc-dark dark:text-lsc-cream'
                                )}
                                title={notification.title}
                              >
                                {notification.title}
                              </p>
                              {!notification.is_read && (
                                <span className="w-2 h-2 rounded-full bg-lsc-rose flex-shrink-0 mt-1.5" />
                              )}
                            </div>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-2 mt-0.5" title={notification.message}>
                              {notification.message}
                            </p>
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                              {formatTimeAgo(notification.created_at)}
                            </p>
                          </div>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-lsc-border dark:border-earth-700 px-4 py-2 bg-lsc-cream/30 dark:bg-earth-800/50">
            <Link
              to="/notifications"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-2 text-sm font-medium text-lsc-rose hover:text-lsc-rose/80 transition-colors rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-earth-700"
            >
              {t('notificationsDropdown.viewAllNotifications')}
              <ExternalLink className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
