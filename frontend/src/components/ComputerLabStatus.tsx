/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { getLabMap, type LabMapStation } from '@/api/computer-lab-map-api'
import { useTranslation } from '@/i18n/I18nContext'

function minutesUntil(iso: string | null): number | null {
  if (!iso) return null
  const ms = new Date(iso).getTime() - Date.now()
  if (Number.isNaN(ms)) return null
  return Math.max(0, Math.round(ms / 60_000))
}

function isCountedActive(s: LabMapStation): boolean {
  // Treat maintenance/offline as "not in service" — don't include in availability totals.
  return s.status !== 'maintenance' && s.status !== 'offline'
}

export default function ComputerLabStatus(): React.ReactElement | null {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['computer-lab-map'],
    queryFn: getLabMap,
    refetchInterval: 30_000,
    staleTime: 25_000,
  })

  const summary = useMemo(() => {
    if (!data) return null
    const inService = data.stations.filter(isCountedActive)
    const total = inService.length
    if (total === 0) return null
    const free = inService.filter(s => s.status === 'available').length
    const busy = total - free
    const nextFreeMin = busy === 0
      ? null
      : (() => {
          const candidates = inService
            .filter(s => s.status !== 'available')
            .map(s => minutesUntil(s.available_at))
            .filter((m): m is number => m !== null)
          return candidates.length ? Math.min(...candidates) : null
        })()
    return { total, free, busy, nextFreeMin }
  }, [data])

  if (isLoading || isError || !summary) return null

  const { total, free, busy, nextFreeMin } = summary

  const headline =
    free === total
      ? t('computerLab.headline.allFree', { total: String(total) })
      : free === 0
        ? t('computerLab.headline.allBusy', { total: String(total) })
        : t('computerLab.headline.mixed', { free: String(free), total: String(total) })

  const subtitle = (() => {
    if (busy === 0) return null
    if (free === 0 && nextFreeMin !== null) {
      return t('computerLab.subtitle.nextFreeMin', { minutes: String(nextFreeMin) })
    }
    if (nextFreeMin !== null) {
      return t('computerLab.subtitle.busyAndNextFree', {
        busy: String(busy),
        minutes: String(nextFreeMin),
      })
    }
    return t('computerLab.subtitle.busyUnknown', { busy: String(busy) })
  })()

  return (
    <section
      aria-labelledby="computer-lab-status-heading"
      className="max-w-6xl mx-auto px-6"
    >
      <div className="rounded-2xl border border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-900 px-8 py-10 md:px-12 md:py-14 space-y-6">
        <h2
          id="computer-lab-status-heading"
          className="font-mono text-xs uppercase tracking-[0.25em] text-earth-500 dark:text-earth-400"
        >
          {t('computerLab.title')}
        </h2>
        <div className="space-y-2">
          <p className="font-serif text-4xl md:text-5xl font-bold text-lsc-dark dark:text-lsc-cream leading-tight">
            {headline}
          </p>
          {subtitle && (
            <p className="text-base md:text-lg text-earth-600 dark:text-earth-400">
              {subtitle}
            </p>
          )}
        </div>
        <Link
          to="/computers"
          className="inline-flex items-center gap-2 text-sm font-bold text-sage-600 dark:text-lsc-rose hover:text-sage-700 transition-colors"
        >
          {t('computerLab.cta')}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  )
}
