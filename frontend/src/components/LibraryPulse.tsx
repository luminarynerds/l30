/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { 
  Clock, MapPin, Phone, AlertCircle, Info, X, 
  ArrowRight, Calendar
} from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { useAuth } from '@/contexts/AuthContext'
import { API_BASE } from '@/api/types'
import api from '@/lib/api-client'
import { logger } from '@/utils/logger'
import type { Announcement } from '@/api/domains/notifications/announcements-api'



interface PulseData {
  checkouts_today: number
  next_event?: { id: number; title: string; start_time: string } | null
}

interface LibraryPulseProps {
  openStatus: { is_open: boolean; opens_at: string | null; closes_at: string | null } | null
  mainBranch: any
  todayHoursLabel: string | null
  announcements: Announcement[] | null
  upcomingEvent?: { id: number; title: string; start_time: string } | null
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
  const parts = time.split(':').map(Number)
  const h = parts[0] ?? 0
  const m = parts[1] ?? 0
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return m === 0 ? `${hour12} ${suffix}` : `${hour12}:${String(m).padStart(2, '0')} ${suffix}`
}

export default function LibraryPulse({ 
  openStatus, 
  mainBranch, 
  todayHoursLabel, 
  announcements,
  upcomingEvent 
}: LibraryPulseProps) {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  
  const [dismissedIds, setDismissedIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('dismissed-announcements') || '[]')
    } catch { return [] }
  })

  const { data: pulseData } = useQuery<PulseData | null>({
    queryKey: ['community-pulse'],
    queryFn: () => api.get(`${API_BASE}/stats/community-pulse`).catch((err) => {
      logger.error('Failed to fetch community pulse:', err)
      return null
    }) as Promise<PulseData | null>,
    refetchInterval: 60_000,
  })

  const dismissAnnouncement = (id: number) => {
    const updated = [...dismissedIds, id]
    setDismissedIds(updated)
    localStorage.setItem('dismissed-announcements', JSON.stringify(updated))
  }

  const activeAnnouncements = announcements?.filter(
    (a) => !a.ends_at || new Date(a.ends_at) > new Date()
  )?.filter((a) => {
    if (a.target_audience === 'staff' && !isAuthenticated) return false
    return true
  })?.filter((a) => !dismissedIds.includes(a.id))

  const event = upcomingEvent ?? pulseData?.next_event
  const countdown = event ? formatCountdown(event.start_time) : null
  const open = openStatus?.is_open ?? false

  // Today's full open-close range, inferred from openStatus when both times present.
  const todayRange = (openStatus?.opens_at && openStatus?.closes_at)
    ? `${formatTo12Hour(openStatus.opens_at)} - ${formatTo12Hour(openStatus.closes_at)}`
    : null

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6" aria-label={t('home.communityPulse.label')}>
      {/* 1. Visit Us Card (now dominant) */}
      <div className="lg:col-span-2">
        <div className="h-full bg-lsc-white dark:bg-earth-800/40 rounded-2xl border border-lsc-border dark:border-earth-700/50 p-6 flex flex-col motion-safe:hover:scale-[1.01] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-soft-sm hover:shadow-soft-md">
          <h2 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
            {t('home.visitUs.title')}
          </h2>
          
          <div className="space-y-6 flex-1">
            {mainBranch?.address_line1 && (
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-earth-50 dark:bg-earth-900/20 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-5 h-5 text-earth-700 dark:text-earth-400" />
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.15em] text-earth-700 dark:text-earth-400 mb-1">{t('home.libraryPulse.addressLabel', 'Address')}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mainBranch.address_line1)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-lsc-dark dark:text-lsc-cream hover:text-sage-600 transition-colors leading-relaxed"
                  >
                    {mainBranch.address_line1}<br/>
                    {mainBranch.city}, {mainBranch.state} {mainBranch.postal_code}
                  </a>
                </div>
              </div>
            )}

            {mainBranch?.phone && (
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-earth-50 dark:bg-earth-900/20 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-5 h-5 text-earth-700 dark:text-earth-400" />
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.15em] text-earth-700 dark:text-earth-400 mb-1">{t('home.libraryPulse.phoneLabel', 'Phone')}</p>
                  <a href={`tel:${mainBranch.phone}`} className="text-sm text-lsc-dark dark:text-lsc-cream hover:text-sage-600 transition-colors">
                    {mainBranch.phone}
                  </a>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/branches"
            className="mt-8 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-earth-50 dark:bg-earth-900/40 border border-earth-100 dark:border-earth-700/50 text-sm font-bold text-lsc-dark dark:text-lsc-cream hover:bg-earth-100 dark:hover:bg-earth-900 transition-colors"
          >
            {t('home.heartbeat.hoursAndLocation')}
          </Link>
        </div>
      </div>

      {/* 2. Status sidebar (open/closed + announcements + next event) */}
      <div className="lg:col-span-1 space-y-4">
        {/* Urgent/Important Announcements first */}
        {activeAnnouncements?.filter(a => a.priority !== 'normal').map((announcement) => (
          <div
            key={announcement.id}
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-status-danger-50 dark:bg-status-danger-900/30 border border-status-danger-200 dark:border-status-danger-800/50 motion-safe:transition-all duration-300 motion-safe:hover:translate-x-1 text-lsc-dark dark:text-lsc-cream"
          >
            <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0" aria-hidden="true" />
            <Link
              to="/announcements"
              className="min-w-0 flex-1 no-underline text-lsc-dark dark:text-lsc-cream"
            >
              <span className="text-sm font-semibold">{announcement.title}</span>
            </Link>
            <button
              onClick={() => dismissAnnouncement(announcement.id)}
              className="flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:ring-2 focus-visible:ring-sage-500 focus-visible:outline-none"
              aria-label={`Dismiss ${announcement.title}`}
            >
              <X className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" aria-hidden="true" />
            </button>
          </div>
        ))}

        {/* Main Status Hub */}
        <div className="bg-lsc-white dark:bg-earth-800/40 rounded-2xl border border-lsc-border dark:border-earth-700/50 overflow-hidden motion-safe:hover:scale-[1.01] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-soft-sm hover:shadow-soft-md">
          <div className="p-5 sm:p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${open ? 'bg-forest-50 dark:bg-forest-900/20' : 'bg-status-warning-50 dark:bg-status-warning-900/20'} transition-colors duration-500`}>
                <Clock className={`w-7 h-7 ${open ? 'text-forest-600 dark:text-forest-400' : 'text-status-warning-600 dark:text-status-warning-400'}`} />
              </div>
              <div>
                <h2 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {open ? t('home.heartbeat.open') : t('home.heartbeat.closed')}
                </h2>
                <p className="text-sm text-earth-700 dark:text-earth-400">
                  {openStatus?.is_open 
                    ? (openStatus.closes_at ? t('home.heartbeat.openUntil', { time: formatTo12Hour(openStatus.closes_at) }) : todayHoursLabel)
                    : (openStatus?.opens_at ? t('home.heartbeat.opensAt', { time: formatTo12Hour(openStatus.opens_at) }) : todayHoursLabel)
                  }
                </p>
                {todayRange && (
                  <p className="text-xs text-earth-700 dark:text-earth-400 mt-1">
                    {t('home.libraryPulse.hoursToday', { range: todayRange })}
                  </p>
                )}
              </div>
            </div>

            {/* Normal Announcements integrated as a list */}
            {activeAnnouncements?.filter(a => a.priority === 'normal').length ? (
              <div className="mt-4 pt-4 border-t border-earth-100 dark:border-earth-700/50 space-y-3">
                {activeAnnouncements.filter(a => a.priority === 'normal').map(announcement => (
                  <div key={announcement.id} className="flex items-start gap-3 group">
                    <Info className="w-4 h-4 mt-0.5 text-sage-600 dark:text-lsc-orange" />
                    <Link to="/announcements" className="flex-1 text-sm text-earth-700 dark:text-earth-300 hover:text-lsc-orange transition-colors line-clamp-1">
                      {announcement.title}
                    </Link>
                    <button
                      onClick={() => dismissAnnouncement(announcement.id)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity focus-visible:ring-2 focus-visible:ring-sage-500 focus-visible:outline-none"
                      aria-label={`Dismiss ${announcement.title}`}
                    >
                      <X className="w-3 h-3 text-earth-400" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            
            {/* Next Event snippet */}
            {event && countdown && (
              <Link 
                to={`/events/detail/${event.id}`} 
                className="mt-6 flex items-center justify-between p-4 rounded-xl bg-earth-50 dark:bg-earth-900/40 border border-earth-100 dark:border-earth-700/50 group hover:border-sage-400 transition-all duration-300"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-sage-600" />
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream line-clamp-1">
                    {event.title} <span className="text-earth-700 dark:text-earth-300 font-normal ml-1">{countdown}</span>
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-earth-400 group-hover:text-sage-600 motion-safe:group-hover:translate-x-1 transition-all duration-300" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
