/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  AlertTriangle,
  Clock,
  Award,
  TrendingUp,
  MessageCircle,
} from 'lucide-react'

export type ViewDensity = 'comfortable' | 'compact'
export type ViewMode = 'list' | 'focus'
export type TypeFilter = 'all' | 'goals' | 'milestones' | 'deadlines'
export type ReadFilter = 'all' | 'read' | 'unread'

export interface Notification {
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

export const notificationConfig: Record<string, { icon: React.ElementType; colorClass: string; bgClass: string; label: string }> = {
  goal_risk: {
    icon: AlertTriangle,
    colorClass: 'text-status-warning-600 dark:text-status-warning-400',
    bgClass: 'bg-status-warning-100 dark:bg-status-warning-900/30',
    label: 'Goal Risk',
  },
  deadline: {
    icon: Clock,
    colorClass: 'text-status-warning-600 dark:text-status-warning-400',
    bgClass: 'bg-status-warning-100 dark:bg-status-warning-900/30',
    label: 'Deadline',
  },
  milestone: {
    icon: Award,
    colorClass: 'text-status-success-600 dark:text-status-success-400',
    bgClass: 'bg-status-success-100 dark:bg-status-success-900/30',
    label: 'Milestone',
  },
  progress: {
    icon: TrendingUp,
    colorClass: 'text-lsc-rose dark:text-lsc-rose-light',
    bgClass: 'bg-earth-100 dark:bg-earth-800/30',
    label: 'Progress',
  },
  comment: {
    icon: MessageCircle,
    colorClass: 'text-category-600 dark:text-category-400',
    bgClass: 'bg-category-100 dark:bg-category-900/30',
    label: 'Comment',
  },
}

export const typeFilterOptions: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: 'goals', label: 'Goals' },
  { value: 'milestones', label: 'Milestones' },
  { value: 'deadlines', label: 'Deadlines' },
]

export const readFilterOptions: { value: ReadFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
]

export function formatDateTime(dateString: string): string {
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

export function groupNotificationsByDate(notifications: Notification[]): Map<string, Notification[]> {
  const groups = new Map<string, Notification[]>()
  const order = ['Today', 'Yesterday', 'This Week', 'This Month', 'Earlier']

  order.forEach(group => groups.set(group, []))

  notifications.forEach(notification => {
    const group = getDateGroup(notification.created_at)
    const existing = groups.get(group) || []
    existing.push(notification)
    groups.set(group, existing)
  })

  order.forEach(group => {
    if (groups.get(group)?.length === 0) {
      groups.delete(group)
    }
  })

  return groups
}

export function getNotificationIcon(type: string): { icon: React.ElementType; colorClass: string; bgClass: string; label: string } {
  return notificationConfig[type] ?? notificationConfig['progress']!
}
