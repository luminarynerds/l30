/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { API_BASE } from '@/api/types'
import api from '@/lib/api-client'
import { useTranslation } from '@/i18n/I18nContext'
import { logger } from '@/utils/logger'

interface HeartbeatData {
  checkouts_today: number
  next_event?: { id: number; title: string; start_time: string } | null
}

function formatCountdown(startTime: string): string | null {
  const diff = new Date(startTime).getTime() - Date.now()
  if (diff <= 0) return null
  const totalMinutes = Math.floor(diff / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours > 24) return `in ${Math.floor(hours / 24)}d`
  if (hours > 0) return `in ${hours}h`
  return `in ${minutes}m`
}

function formatTo12Hour(time: string): string {
  const parts = time.split(":").map(Number)
  const h = parts[0] ?? 0
  const m = parts[1] ?? 0
  const suffix = h >= 12 ? "PM" : "AM"
  const hour12 = h % 12 || 12
  return m === 0 ? `${hour12} ${suffix}` : `${hour12}:${String(m).padStart(2, "0")} ${suffix}`
}

interface CommunityHeartbeatProps {
  openStatus: { is_open: boolean; opens_at: string | null; closes_at: string | null } | null
  upcomingEvent?: { id: number; title: string; start_time: string } | null
}

export default function CommunityHeartbeat({ openStatus, upcomingEvent }: CommunityHeartbeatProps) {
  const { t } = useTranslation()

  const { data } = useQuery<HeartbeatData | null>({
    queryKey: ['community-pulse'],
    queryFn: () => api.get(`${API_BASE}/stats/community-pulse`).catch((err) => {
      logger.error('Failed to fetch community pulse:', err)
      return null
    }) as Promise<HeartbeatData | null>,
    refetchInterval: 60_000,
  })

  const checkouts = data?.checkouts_today ?? 0
  const event = upcomingEvent ?? data?.next_event
  const countdown = event ? formatCountdown(event.start_time) : null
  const open = openStatus?.is_open ?? false

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 rounded-xl bg-lsc-white dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700/30 text-sm text-earth-600 dark:text-earth-400">
      {/* Open/Closed status */}
      <span className="inline-flex items-center gap-2">
        {open ? (
          <>
            <span className="w-2 h-2 rounded-full bg-forest-500 motion-safe:animate-pulse" aria-hidden="true" />
            <span className="text-forest-800 dark:text-forest-400 font-medium">
              {openStatus?.closes_at
                ? t('home.heartbeat.openUntil', { time: formatTo12Hour(openStatus.closes_at) })
                : t('home.heartbeat.open')}
            </span>
          </>
        ) : (
          <>
            <span className="w-2 h-2 rounded-full bg-status-warning-500" aria-hidden="true" />
            <span className="text-status-warning-600 dark:text-status-warning-400 font-medium">
              {openStatus?.opens_at
                ? t('home.heartbeat.opensAt', { time: formatTo12Hour(openStatus.opens_at) })
                : t('home.heartbeat.closed')}
            </span>
          </>
        )}
      </span>

      <span className="text-earth-300 dark:text-earth-600" aria-hidden="true">|</span>

      {/* Checkouts today */}
      <span>
        <span className="font-semibold text-lsc-dark dark:text-lsc-cream">{checkouts.toLocaleString()}</span>
        {' '}{checkouts === 1 ? t('home.heartbeat.checkedOutTodaySingular') : t('home.heartbeat.checkedOutToday')}
      </span>

      {/* Next event countdown */}
      {event && countdown && (
        <>
          <span className="text-earth-300 dark:text-earth-600" aria-hidden="true">|</span>
          <Link to={`/events/detail/${event.id}`} className="underline decoration-lsc-rose/40 underline-offset-2 hover:text-lsc-rose transition-colors">
            <span className="font-medium text-lsc-dark dark:text-lsc-cream">{event.title}</span>
            {' '}{countdown}
          </Link>
        </>
      )}

      {/* Hours link */}
      <span className="text-earth-300 dark:text-earth-600 hidden sm:inline" aria-hidden="true">|</span>
      <Link to="/branches" className="hidden sm:inline underline decoration-lsc-rose/40 underline-offset-2 hover:text-lsc-rose transition-colors font-medium">
        {t('home.heartbeat.hoursAndLocation')}
      </Link>
    </div>
  )
}
