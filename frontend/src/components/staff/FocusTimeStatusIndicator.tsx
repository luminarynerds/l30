import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getUserFocusStatus, UserFocusStatus, FocusWorkType } from '@/api/focus-time-api'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react'

interface FocusTimeStatusIndicatorProps {
  userId: number
  variant?: 'compact' | 'expanded' | 'door-sign' | 'status-light'
}

const WORK_TYPE_COLORS: Record<FocusWorkType, string> = {
  cataloging: 'bg-blue-100 text-blue-800',
  programming: 'bg-purple-100 text-purple-800',
  writing: 'bg-green-100 text-green-800',
  analysis: 'bg-orange-100 text-orange-800',
  research: 'bg-indigo-100 text-indigo-800',
  strategic_planning: 'bg-pink-100 text-pink-800',
  collection_development: 'bg-cyan-100 text-cyan-800',
  training: 'bg-yellow-100 text-yellow-800',
  system_maintenance: 'bg-red-100 text-red-800',
  content_creation: 'bg-emerald-100 text-emerald-800',
  other: 'bg-earth-100 text-earth-800',
}

/**
 * Compact status indicator - Show in staff directory or list
 */
const CompactIndicator: React.FC<{ status: UserFocusStatus }> = ({ status }) => {
  if (!status.in_focus_time) {
    return <span className="text-xs text-earth-600">Available</span>
  }

  const endTime = status.block?.end_time ? new Date(status.block.end_time) : null
  const minutesLeft = endTime ? Math.ceil((endTime.getTime() - Date.now()) / 60000) : 0

  return (
    <div className="flex items-center gap-1">
      <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
      <span className="text-xs font-semibold text-red-600">In Focus Time</span>
      <span className="text-xs text-earth-600">({minutesLeft}m)</span>
    </div>
  )
}

/**
 * Expanded status card - Show detailed information
 */
const ExpandedIndicator: React.FC<{ status: UserFocusStatus }> = ({ status }) => {
  if (!status.in_focus_time) {
    return (
      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          <span className="font-semibold text-green-900">Available</span>
        </div>
      </div>
    )
  }

  const endTime = status.block?.end_time ? new Date(status.block.end_time) : null
  const minutesLeft = endTime ? Math.ceil((endTime.getTime() - Date.now()) / 60000) : 0
  const workType = status.block?.work_type || 'Focus Work'

  return (
    <div className="p-4 bg-red-50 border border-red-300 rounded-lg space-y-2">
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse" />
        <span className="font-bold text-red-900">IN FOCUS TIME</span>
      </div>
      <div className="text-sm space-y-1">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className={WORK_TYPE_COLORS[workType as FocusWorkType]}>
            {workType}
          </Badge>
        </div>
        {endTime && (
          <div className="flex items-center gap-1 text-red-800">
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
  if (!status.in_focus_time) {
    return (
      <div className="w-full p-6 bg-green-600 rounded-lg text-center text-white">
        <div className="text-2xl font-bold">AVAILABLE</div>
        <div className="text-sm opacity-90">Stop by to talk</div>
      </div>
    )
  }

  const endTime = status.block?.end_time ? new Date(status.block.end_time) : null
  const workType = status.block?.work_type || 'Focus Work'

  return (
    <div className="w-full p-6 bg-red-600 rounded-lg text-center text-white animate-pulse">
      <div className="text-4xl font-black mb-2">🚫</div>
      <div className="text-xl font-bold mb-2">IN FOCUS TIME</div>
      <div className="text-sm mb-1 opacity-90">{workType}</div>
      {endTime && (
        <div className="text-xs opacity-75">
          Available at{' '}
          {endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      )}
      <div className="text-xs mt-2 opacity-75">Emergency? Contact backup staff</div>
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
            ? 'bg-red-600 shadow-lg shadow-red-600/50 animate-pulse'
            : 'bg-green-600 shadow-lg shadow-green-600/50'
        }`}
      />
      <div
        className={`absolute -bottom-1 -right-1 w-2 h-2 rounded-full ${
          status.in_focus_time ? 'bg-red-800' : 'bg-green-800'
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
    setMounted(true)
  }, [])

  if (!mounted || isLoading || !statusData) {
    if (variant === 'status-light') {
      return <div className="w-6 h-6 bg-earth-300 rounded-full" />
    }
    return <span className="text-xs text-earth-500">Loading...</span>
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
  const { data: statusData } = useQuery({
    queryKey: ['focusTimeStatus', userId],
    queryFn: () => getUserFocusStatus(userId),
    staleTime: 1000 * 15,
  })

  if (!statusData?.in_focus_time) {
    return null
  }

  const endTime = statusData.block?.end_time ? new Date(statusData.block.end_time) : null
  const minutesLeft = endTime ? Math.ceil((endTime.getTime() - Date.now()) / 60000) : 0

  return (
    <Badge variant="destructive" className="animate-pulse">
      <AlertCircle className="w-3 h-3 mr-1" />
      Focus Time ({minutesLeft}m)
    </Badge>
  )
}
