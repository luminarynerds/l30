/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Mail, MessageSquare, Megaphone, Sparkles } from 'lucide-react'

type ChannelType = 'email' | 'sms' | 'campaign' | 'ai'

interface ChannelBadgeProps {
  channel: ChannelType
  className?: string
}

const CONFIG: Record<ChannelType, { icon: typeof Mail; label: string; classes: string }> = {
  email: {
    icon: Mail,
    label: 'Email channel',
    classes: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800',
  },
  sms: {
    icon: MessageSquare,
    label: 'Text message channel',
    classes: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800',
  },
  campaign: {
    icon: Megaphone,
    label: 'Campaign tool',
    classes: 'bg-status-warning-50 text-status-warning-700 border-status-warning-200 dark:bg-status-warning-900/20 dark:text-status-warning-300 dark:border-status-warning-800',
  },
  ai: {
    icon: Sparkles,
    label: 'AI-powered tool',
    classes: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800',
  },
}

export type { ChannelType }

export function ChannelBadge({ channel, className = '' }: ChannelBadgeProps) {
  const { icon: Icon, label, classes } = CONFIG[channel]
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium border rounded-full ${classes} ${className}`}
      aria-label={label}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {label}
    </span>
  )
}
