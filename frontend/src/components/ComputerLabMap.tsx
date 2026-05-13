/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getLabMap, type LabMapStation } from '@/api/computer-lab-map-api'
import { useTranslation } from '@/i18n/I18nContext'

const STATUS_FILL: Record<LabMapStation['status'], string> = {
  available: '#22c55e',
  in_use: '#ef4444',
  reserved: '#f59e0b',
  maintenance: '#9ca3af',
  offline: '#374151',
}

function minutesUntil(iso: string | null): number | null {
  if (!iso) return null
  const ms = new Date(iso).getTime() - Date.now()
  if (Number.isNaN(ms)) return null
  return Math.max(0, Math.round(ms / 60_000))
}

export default function ComputerLabMap(): React.ReactElement | null {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['computer-lab-map'],
    queryFn: getLabMap,
    refetchInterval: 30_000,
    staleTime: 25_000,
  })

  const labEstWaitMin = useMemo(() => {
    if (!data?.stations.length) return null
    if (data.stations.some(s => s.status === 'available')) return 0
    const candidates = data.stations
      .map(s => minutesUntil(s.available_at))
      .filter((m): m is number => m !== null)
    return candidates.length ? Math.min(...candidates) : null
  }, [data])

  if (isLoading || isError || !data || data.stations.length === 0) return null

  return (
    <section
      aria-labelledby="computer-lab-map-heading"
      className="max-w-6xl mx-auto px-6 space-y-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="computer-lab-map-heading" className="font-serif text-2xl md:text-3xl text-lsc-dark dark:text-lsc-cream">
          {t('computerLabMap.title')}
        </h2>
        <p data-testid="lab-est-wait" className="text-sm font-mono text-earth-600 dark:text-earth-400">
          {labEstWaitMin === 0
            ? t('computerLabMap.freeNow')
            : labEstWaitMin !== null
              ? t('computerLabMap.estWaitMin', { minutes: String(labEstWaitMin) })
              : t('computerLabMap.unknownWait')}
        </p>
      </div>
      <div className="relative w-full aspect-[2/1] rounded-lg border border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-900 overflow-hidden">
        <svg viewBox="0 0 100 50" className="absolute inset-0 w-full h-full" role="img" aria-label={t('computerLabMap.title')}>
          {data.stations.map(s => {
            if (s.map_x == null || s.map_y == null) return null
            const wait = minutesUntil(s.available_at)
            const cx = s.map_x * 100
            const cy = s.map_y * 50
            return (
              <g key={s.id} data-testid={`station-${s.computer_number}`}>
                <title>
                  {s.name}
                  {s.status === 'in_use' && wait != null
                    ? ` -- ${t('computerLabMap.freeInMin', { minutes: String(wait) })}`
                    : s.status === 'available'
                      ? ` -- ${t('computerLabMap.available')}`
                      : ` -- ${t(`computerLabMap.status.${s.status}`)}`}
                </title>
                <rect x={cx - 2} y={cy - 1.5} width={4} height={3} rx={0.5} fill={STATUS_FILL[s.status]} />
                <text x={cx} y={cy + 4.5} fontSize="1.8" textAnchor="middle" fill="currentColor">
                  {s.computer_number}
                </text>
                {s.status === 'in_use' && wait != null && (
                  <text x={cx} y={cy + 0.6} fontSize="1.4" textAnchor="middle" fill="#fff">
                    {wait} min
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-earth-600 dark:text-earth-400" aria-label={t('computerLabMap.legend')}>
        {(['available', 'in_use', 'reserved', 'maintenance', 'offline'] as const).map(k => (
          <li key={k} className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-sm" style={{ background: STATUS_FILL[k] }} />
            {t(`computerLabMap.status.${k}`)}
          </li>
        ))}
      </ul>
    </section>
  )
}
