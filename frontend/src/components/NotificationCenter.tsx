/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * NotificationCenter - Real-time notification panel and toast system.
 *
 * Displays a bell icon with unread badge, a dropdown panel showing recent
 * notifications with read/unread state, and floating toast notifications
 * for new incoming events.
 *
 * Powered by the useLibraryEvents hook and the patron WebSocket connection.
 */

import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell, BookOpen, Clock, DollarSign, Award, Library,
  X, Check, CheckCheck, Wifi, WifiOff,
} from 'lucide-react'
import useLibraryEvents, {
  type LibraryChannel,
  type LibraryNotification,
  type ToastNotification,
} from '../hooks/useLibraryEvents'
import { t } from '@/i18n'

// ==================== Channel config ====================

const channelConfig: Record<
  string,
  { icon: React.ElementType; colorClass: string; bgClass: string }
> = {
  holds: {
    icon: BookOpen,
    colorClass: 'text-status-success-600 dark:text-status-success-400',
    bgClass: 'bg-status-success-100 dark:bg-status-success-900/30',
  },
  checkouts: {
    icon: Clock,
    colorClass: 'text-status-warning-600 dark:text-status-warning-400',
    bgClass: 'bg-status-warning-100 dark:bg-status-warning-900/30',
  },
  fines: {
    icon: DollarSign,
    colorClass: 'text-status-danger-600 dark:text-status-danger-400',
    bgClass: 'bg-status-danger-100 dark:bg-status-danger-900/30',
  },
  programs: {
    icon: Award,
    colorClass: 'text-category-600 dark:text-category-400',
    bgClass: 'bg-category-100 dark:bg-category-900/30',
  },
  catalog: {
    icon: Library,
    colorClass: 'text-lsc-rose dark:text-lsc-rose-light',
    bgClass: 'bg-earth-100 dark:bg-earth-800/30',
  },
}

function getChannelInfo(channel: string) {
  return (
    channelConfig[channel] || {
      icon: Bell,
      colorClass: 'text-lsc-dark/70 dark:text-lsc-cream/70',
      bgClass: 'bg-earth-100 dark:bg-earth-900/30',
    }
  )
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  return `${Math.floor(diffInSeconds / 86400)}d ago`
}

// ==================== Toast component ====================

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastNotification
  onDismiss: (id: string) => void
}) {
  const info = getChannelInfo(toast.channel)
  const Icon = info.icon

  return (
    <div
      role="alert"
      className="pointer-events-auto flex items-start gap-3 rounded-lg border border-lsc-border bg-lsc-white p-4 shadow-lg dark:border-earth-700 dark:bg-earth-800 animate-in slide-in-from-right"
      style={{ maxWidth: 380 }}
    >
      <div className={`mt-0.5 rounded-full p-1.5 ${info.bgClass}`}>
        <Icon aria-hidden="true" className={`h-4 w-4 ${info.colorClass}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
          {toast.title}
        </p>
        <p className="mt-0.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-2" title={toast.message}>
          {toast.message}
        </p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="mt-0.5 rounded p-1 text-earth-600 hover:bg-earth-100 dark:bg-earth-700 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:bg-earth-700 dark:hover:text-earth-300"
        aria-label={t('aria.notificationCenter.dismissNotification')}
      >
        <X aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  )
}

// ==================== Notification item ====================

function NotificationItem({
  notification,
  onMarkRead,
}: {
  notification: LibraryNotification
  onMarkRead: (id: string) => void
}) {
  const info = getChannelInfo(notification.channel)
  const Icon = info.icon

  return (
    <div
      className={`flex items-start gap-3 border-b border-earth-100 px-4 py-3 dark:border-earth-700 ${
        notification.read
          ? 'bg-lsc-white dark:bg-earth-800'
          : 'bg-earth-50/50 dark:bg-earth-800/10'
      }`}
    >
      <div className={`mt-0.5 flex-shrink-0 rounded-full p-1.5 ${info.bgClass}`}>
        <Icon aria-hidden="true" className={`h-4 w-4 ${info.colorClass}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p
            className={`text-sm ${
              notification.read
                ? 'text-lsc-dark/70 dark:text-lsc-cream/70'
                : 'font-medium text-lsc-dark dark:text-lsc-cream'
            }`}
          >
            {notification.title}
          </p>
          <span className="flex-shrink-0 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            {formatTimeAgo(notification.timestamp)}
          </span>
        </div>
        <p className="mt-0.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-2" title={notification.message}>
          {notification.message}
        </p>
      </div>
      {!notification.read && (
        <button
          onClick={() => onMarkRead(notification.id)}
          className="mt-1 flex-shrink-0 rounded p-1 text-earth-600 hover:bg-earth-100 dark:bg-earth-700 hover:text-lsc-rose dark:text-earth-300 dark:hover:bg-earth-700"
          aria-label={t('aria.notificationCenter.markAsRead')}
          title="Mark as read"
        >
          <Check aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

// ==================== Main component ====================

interface NotificationCenterProps {
  /** Which channels to subscribe to */
  channels?: LibraryChannel[]
  /** Additional CSS classes for the root element */
  className?: string
}

export default function NotificationCenter({
  channels = ['holds', 'checkouts', 'fines', 'programs', 'catalog'],
  className = '',
}: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  const {
    notifications,
    unreadCount,
    toasts,
    markRead,
    markAllRead,
    dismissToast,
    isConnected,
    connectionState,
    reconnect,
  } = useLibraryEvents(channels)

  // Close panel on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false)
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  return (
    <>
      {/* Toast container - fixed top-right */}
      {toasts.length > 0 && (
        <div
          className="pointer-events-none fixed right-4 top-4 z-50 flex flex-col gap-2"
          aria-live="polite"
        >
          {toasts.map(toast => (
            <ToastItem
              key={toast.id}
              toast={toast}
              onDismiss={dismissToast}
            />
          ))}
        </div>
      )}

      {/* Bell button + dropdown */}
      <div ref={panelRef} className={`relative ${className}`}>
        <button
          onClick={() => setIsOpen(prev => !prev)}
          className="relative rounded-full p-2 text-earth-600 hover:bg-earth-100 dark:bg-earth-700 hover:text-earth-900 dark:text-earth-300 dark:hover:bg-earth-700 dark:hover:text-earth-100"
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <Bell aria-hidden="true" className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-status-danger-500 text-xs font-bold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
          {/* Connection indicator dot */}
          <span
            className={`absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full border border-white dark:border-earth-800 ${
              isConnected ? 'bg-status-success-500' : 'bg-earth-400'
            }`}
            title={isConnected ? 'Connected' : 'Disconnected'}
          />
        </button>

        {/* Dropdown panel */}
        {isOpen && (
          <div className="absolute right-0 top-full z-40 mt-2 w-96 rounded-lg border border-lsc-border bg-lsc-white shadow-lg dark:border-earth-700 dark:bg-earth-800">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-lsc-border px-4 py-3 dark:border-earth-700">
              <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                Notifications
              </h3>
              <div className="flex items-center gap-2">
                {/* Connection status */}
                <span
                  className={`flex items-center gap-1 text-xs ${
                    isConnected
                      ? 'text-status-success-600 dark:text-status-success-400'
                      : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                  }`}
                  title={`WebSocket: ${connectionState}`}
                >
                  {isConnected ? (
                    <Wifi aria-hidden="true" className="h-3 w-3" />
                  ) : (
                    <button
                      onClick={reconnect}
                      className="flex items-center gap-1 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-300"
                      aria-label={t('aria.notificationCenter.reconnectToNotifications')}
                    >
                      <WifiOff aria-hidden="true" className="h-3 w-3" />
                      <span>Reconnect</span>
                    </button>
                  )}
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="flex items-center gap-1 rounded px-2 py-1 text-xs text-lsc-rose dark:text-lsc-rose-light hover:bg-earth-50 dark:bg-earth-800/20 dark:text-lsc-rose-light dark:hover:bg-earth-800/20"
                    title={'Mark all as read'}
                  >
                    <CheckCheck aria-hidden="true" className="h-3 w-3" />
                    Mark all read
                  </button>
                )}
                <Link
                  to="/notifications/preferences"
                  className="flex items-center gap-1 rounded px-2 py-1 text-xs text-lsc-rose hover:bg-lsc-rose/10"
                  title="Manage notification preferences"
                >
                  Preferences
                </Link>
              </div>
            </div>

            {/* Notification list */}
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  <Bell className="mx-auto mb-2 h-8 w-8 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
                  <p>No notifications yet</p>
                  <p className="mt-1 text-xs">
                    You'll see updates about holds, checkouts, and more here.
                  </p>
                </div>
              ) : (
                notifications.map(notification => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onMarkRead={markRead}
                  />
                ))
              )}
            </div>

            {/* View all link */}
            <div className="border-t border-lsc-border dark:border-earth-700 px-4 py-2">
              <Link
                to="/notifications"
                className="block text-center text-sm font-medium text-lsc-rose hover:text-lsc-rose/80"
                onClick={() => setIsOpen(false)}
              >
                View all notifications
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
