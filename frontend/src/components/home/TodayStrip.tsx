/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import { Clock, Monitor, Calendar, HandHelping } from 'lucide-react'
import { getLabMap, type LabMapStation } from '@/api/computer-lab-map-api'
import type { Event } from '@/api/domains/services/events-api'
import type { IsOpenResponse } from '@/api/domains/content/homepage-content-api'
import { useTranslation } from '@/i18n/I18nContext'

interface TodayStripProps {
  openStatus: IsOpenResponse | null
  events: Event[] | null
  todayHoursLabel: string | null
}

function formatTo12Hour(time: string): string {
  // Expected "HH:MM" or "HH:MM:SS" — defensive.
  const parts = time.split(':').map(Number)
  const h = parts[0] ?? 0
  const m = parts[1] ?? 0
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return m === 0 ? `${hour12} ${suffix}` : `${hour12}:${String(m).padStart(2, '0')} ${suffix}`
}

function formatEventTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

function isToday(iso: string): boolean {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return false
  return d.toDateString() === new Date().toDateString()
}

function isCountedActive(s: LabMapStation): boolean {
  return s.status !== 'maintenance' && s.status !== 'offline'
}

interface Pill {
  key: string
  icon: React.ReactNode
  text: string
  serif?: boolean
}

export default function TodayStrip({
  openStatus,
  events,
  todayHoursLabel,
}: TodayStripProps): React.ReactElement | null {
  const { t } = useTranslation()

  // Shares query key with ComputerLabStatus — react-query dedupes the request.
  const { data: labData } = useQuery({
    queryKey: ['computer-lab-map'],
    queryFn: getLabMap,
    refetchInterval: 30_000,
    staleTime: 25_000,
  })

  const pills: Pill[] = []

  // --- Open / closed pill ---
  if (openStatus?.is_open && openStatus.closes_at) {
    pills.push({
      key: 'open',
      icon: <Clock className="w-4 h-4" aria-hidden="true" />,
      text: t('home.today.comeOnIn', 'Come on in'),
      serif: true,
    })
  } else if (openStatus && !openStatus.is_open && openStatus.opens_at) {
    pills.push({
      key: 'opens-at',
      icon: <Clock className="w-4 h-4" aria-hidden="true" />,
      text: t('home.today.backAt', { time: formatTo12Hour(openStatus.opens_at) }),
      serif: true,
    })
  } else if (todayHoursLabel) {
    pills.push({
      key: 'closed',
      icon: <Clock className="w-4 h-4" aria-hidden="true" />,
      text: t('home.today.closedToday', 'Closed today'),
    })
  }

  // --- Computers pill (only meaningful when library is open) ---
  if (openStatus?.is_open && labData && labData.stations.length > 0) {
    const inService = labData.stations.filter(isCountedActive)
    const free = inService.filter((s) => s.status === 'available').length
    if (inService.length > 0) {
      pills.push({
        key: 'computers',
        icon: <Monitor className="w-4 h-4" aria-hidden="true" />,
        text:
          free > 0
            ? t('home.today.computersFree', { count: String(free) })
            : t('home.today.computersAllBusy', 'All computers in use'),
      })
    }
  }

  // --- Next 1-2 events today ---
  const todaysEvents = (events ?? [])
    .filter((e) => isToday(e.start_time) && new Date(e.start_time).getTime() > Date.now())
    .slice(0, 2)
  todaysEvents.forEach((event) => {
    pills.push({
      key: `event-${event.id}`,
      icon: <Calendar className="w-4 h-4" aria-hidden="true" />,
      text: t('home.today.eventAt', {
        title: event.title,
        time: formatEventTime(event.start_time),
      }),
    })
  })

  // --- Walk-in services pill ---
  // TODO: replace with admin-configurable drop-in service list when backend lands.
  // No public "drop-in services" endpoint exists today; ComputerLabStatus and
  // walk-in-rooms-api are both staff-side. Placeholder shown only when library is open.
  if (openStatus?.is_open) {
    pills.push({
      key: 'walkin',
      icon: <HandHelping className="w-4 h-4" aria-hidden="true" />,
      text: t('home.today.walkInPlaceholder', 'Walk-in tech help this afternoon'),
    })
  }

  if (pills.length === 0) return null

  return (
    <section
      aria-labelledby="today-strip-heading"
      className="max-w-6xl mx-auto px-6"
    >
      <div className="rounded-2xl border border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-900 px-6 py-5 md:px-8 md:py-6">
        <h2
          id="today-strip-heading"
          className="font-mono text-xs uppercase tracking-[0.25em] text-earth-700 dark:text-earth-400 mb-3"
        >
          {t('home.today.title', 'Today at the library')}
        </h2>
        <ul className="flex flex-wrap gap-2 md:gap-3" role="list">
          {pills.map((pill) => (
            <li
              key={pill.key}
              className="inline-flex items-center gap-2 rounded-full bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 px-3 py-1.5 text-sm text-lsc-dark dark:text-lsc-cream"
            >
              <span className="text-sage-700 dark:text-lsc-rose">{pill.icon}</span>
              <span className={pill.serif ? 'font-serif italic' : undefined}>{pill.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
