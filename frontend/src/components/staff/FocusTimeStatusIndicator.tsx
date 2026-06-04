/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getUserFocusStatus, UserFocusStatus, FocusWorkType } from '@/api/focus-time-api'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface FocusTimeStatusIndicatorProps {
  userId: number
  variant?: 'compact' | 'expanded' | 'door-sign' | 'status-light'
}

const WORK_TYPE_COLORS: Record<FocusWorkType, string> = {
  cataloging: 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light',
  programming: 'bg-category-100 dark:bg-category-900/30 text-category-800 dark:text-category-300',
  writing: 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300',
  analysis: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300',
  research: 'bg-lsc-rose/10 dark:bg-lsc-rose/20 text-lsc-rose dark:text-lsc-rose-light',
  strategic_planning: 'bg-pink-100 dark:bg-pink-900/30 text-pink-800 dark:text-pink-300',
  collection_development: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-800 dark:text-cyan-300',
  training: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300',
  system_maintenance: 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-300',
  content_creation: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300',
  other: 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100',
}

/**
 * Compact status indicator - Show in staff directory or list
 */
const CompactIndicator: React.FC<{ status: UserFocusStatus }> = ({ status }) => {
  const [now] = useState(() => Date.now())
  if (!status.in_focus_time) {
    return <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Available</span>
  }

  const endTime = status.block?.end_time ? new Date(status.block.end_time) : null
  const minutesLeft = endTime ? Math.ceil((endTime.getTime() - now) / 60000) : 0

  return (
    <div className="flex items-center gap-1">
      <div className="w-2 h-2 bg-status-danger-600 rounded-full motion-safe:animate-pulse" />
      <span className="text-xs font-semibold text-status-danger-600">In Focus Time</span>
      <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">({minutesLeft}m)</span>
    </div>
  )
}

/**
 * Expanded status card - Show detailed information
 */
const ExpandedIndicator: React.FC<{ status: UserFocusStatus }> = ({ status }) => {
  const [now] = useState(() => Date.now())
  if (!status.in_focus_time) {
    return (
      <div className="p-3 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-status-success-600" />
          <span className="font-semibold text-status-success-900 dark:text-status-success-200">Available</span>
        </div>
      </div>
    )
  }

  const endTime = status.block?.end_time ? new Date(status.block.end_time) : null
  const minutesLeft = endTime ? Math.ceil((endTime.getTime() - now) / 60000) : 0
  const workType = status.block?.work_type || 'Focus Work'

  return (
    <div className="p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-300 dark:border-status-danger-700 rounded-lg space-y-2">
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 bg-status-danger-600 rounded-full motion-safe:animate-pulse" />
        <span className="font-bold text-status-danger-900 dark:text-status-danger-200">IN FOCUS TIME</span>
      </div>
      <div className="text-sm space-y-1">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className={WORK_TYPE_COLORS[workType as FocusWorkType]}>
            {workType}
          </Badge>
        </div>
        {endTime && (
          <div className="flex items-center gap-1 text-status-danger-800 dark:text-status-danger-300">
            <Clock className="w-4 h-4" />
            <span>
              {minutesLeft > 60 ? `${Math.floor(minutesLeft / 60)}h ` : ''}
              {minutesLeft % 60}m remaining
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Door sign style - Large, visible indicator
 */
const DoorSignIndicator: React.FC<{ status: UserFocusStatus }> = ({ status }) => {
  const { t } = useTranslation();
  if (!status.in_focus_time) {
    return (
      <div className="w-full p-6 bg-status-success-600 rounded-lg text-center text-white">
        <div className="text-2xl font-bold">AVAILABLE</div>
        <div className="text-sm opacity-90">{t('components.staff.focusTimeStatusIndicator.stopByToTalk')}</div>
      </div>
    )
  }

  const endTime = status.block?.end_time ? new Date(status.block.end_time) : null
  const workType = status.block?.work_type || 'Focus Work'

  return (
    <div className="w-full p-6 bg-status-danger-600 rounded-lg text-center text-white motion-safe:animate-pulse">
      <div className="text-4xl font-black mb-2">🚫</div>
      <div className="text-xl font-bold mb-2">IN FOCUS TIME</div>
      <div className="text-sm mb-1 opacity-90">{workType}</div>
      {endTime && (
        <div className="text-xs opacity-75">
          Available at{' '}
          {endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      )}
      <div className="text-xs mt-2 opacity-75">{t('components.staff.focusTimeStatusIndicator.emergencyContactBackupStaff')}</div>
    </div>
  )
}

/**
 * Status light - Simple LED-style indicator
 */
const StatusLight: React.FC<{ status: UserFocusStatus }> = ({ status }) => {
  return (
    <div className="relative">
      <div
        className={`w-6 h-6 rounded-full ${
          status.in_focus_time
            ? 'bg-status-danger-600 shadow-lg shadow-red-600/50 motion-safe:animate-pulse'
            : 'bg-status-success-600 shadow-lg shadow-green-600/50'
        }`}
      />
      <div
        className={`absolute -bottom-1 -right-1 w-2 h-2 rounded-full ${
          status.in_focus_time ? 'bg-status-danger-800' : 'bg-status-success-800'
        }`}
      />
    </div>
  )
}

export const FocusTimeStatusIndicator: React.FC<FocusTimeStatusIndicatorProps> = ({
  userId,
  variant = 'compact',
}) => {
  const { data: statusData, isLoading } = useQuery({
    queryKey: ['focusTimeStatus', userId],
    queryFn: () => getUserFocusStatus(userId),
    staleTime: 1000 * 15, // Refresh every 15 seconds for real-time feel
    refetchInterval: 1000 * 30, // Poll every 30 seconds
  })

  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional post-mount flag, flips false->true to defer first paint
    setMounted(true)
  }, [])

  if (!mounted || isLoading || !statusData) {
    if (variant === 'status-light') {
      return <div className="w-6 h-6 bg-earth-300 dark:bg-earth-600 rounded-full" />
    }
    return <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Loading...</span>
  }

  switch (variant) {
    case 'compact':
      return <CompactIndicator status={statusData} />
    case 'expanded':
      return <ExpandedIndicator status={statusData} />
    case 'door-sign':
      return <DoorSignIndicator status={statusData} />
    case 'status-light':
      return <StatusLight status={statusData} />
    default:
      return <CompactIndicator status={statusData} />
  }
}

/**
 * Embeddable status badge for staff directories
 */
export const FocusTimeStatusBadge: React.FC<{ userId: number }> = ({ userId }) => {
  const [now] = useState(() => Date.now())
  const { data: statusData } = useQuery({
    queryKey: ['focusTimeStatus', userId],
    queryFn: () => getUserFocusStatus(userId),
    staleTime: 1000 * 15,
  })

  if (!statusData?.in_focus_time) {
    return null
  }

  const endTime = statusData.block?.end_time ? new Date(statusData.block.end_time) : null
  const minutesLeft = endTime ? Math.ceil((endTime.getTime() - now) / 60000) : 0

  return (
    <Badge variant="destructive" className="motion-safe:animate-pulse">
      <AlertCircle className="w-3 h-3 mr-1" />
      Focus Time ({minutesLeft}m)
    </Badge>
  )
}
