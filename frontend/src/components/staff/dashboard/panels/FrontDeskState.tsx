/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useMemo } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useTone } from '@/contexts/ToneContext'
import { getDeskState, DeskState } from '@/api/staff-api/desk-state'
import { useQuery } from '@tanstack/react-query'
import { fairSchedulingApi } from '@/api/fair-scheduling-api'

const LIBRARY_TIMEZONE = 'America/New_York'
const HANDOFF_WINDOW_MIN = 30

function useNearShiftEnd(): boolean {
  const { data } = useQuery({
    queryKey: ['fair-scheduling', 'me', 'shifts'],
    queryFn: () => fairSchedulingApi.getMyShifts({ days_ahead: 1, include_today: true }),
    staleTime: 4 * 60 * 1000,
  })

  const [isNear, setIsNear] = useState(false)

  const todayShift = useMemo(() => {
    if (!data?.shifts?.length) return null
    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: LIBRARY_TIMEZONE })
    return data.shifts.find(s => s.shift_date === todayStr) ?? null
  }, [data])

  useEffect(() => {
    if (!todayShift) { setIsNear(false); return }

    const check = () => {
      const nowStr = new Date().toLocaleString('en-US', { timeZone: LIBRARY_TIMEZONE })
      const now = new Date(nowStr)
      const [hh, mm, ss] = todayShift.scheduled_end.split(':').map(Number)
      const end = new Date(now)
      end.setHours(hh, mm, ss || 0, 0)
      const diffMin = (end.getTime() - now.getTime()) / 60000
      setIsNear(diffMin > 0 && diffMin <= HANDOFF_WINDOW_MIN)
    }

    check()
    const id = setInterval(check, 60_000)
    return () => clearInterval(id)
  }, [todayShift])

  return isNear
}

export default function FrontDeskStatePanel() {
  const { token } = useAuth()
  const { tone, showUrgencyColors, showCountBadges } = useTone()
  const [state, setState] = useState<DeskState | null>(null)
  const isNearShiftEnd = useNearShiftEnd()

  useEffect(() => {
    if (!token) return
    getDeskState(token).then(setState).catch(() => {})
  }, [token])

  if (!state) return null

  const holdsPullWarn = state.holds_to_pull > 20
  const holdsExpireWarn = state.holds_expiring_today > 0
  const shelfExpireWarn = state.holds_expiring_tonight > 0

  const stats = [
    {
      label: 'Holds to pull',
      value: state.holds_to_pull,
      sub: tone === 'calm' ? null : `${state.holds_expiring_today} expire today`,
      warn: holdsExpireWarn,
      valueWarn: showCountBadges && holdsPullWarn,
    },
    {
      label: 'Book drop',
      value: state.book_drop_estimate > 0 ? `~${state.book_drop_estimate}` : '--',
      sub: state.book_drop_last_cleared ? `Last cleared ${state.book_drop_last_cleared}` : tone === 'calm' ? null : 'No data',
    },
    {
      label: 'Holds shelf',
      value: state.holds_shelf_count,
      sub: tone === 'calm' ? null : `${state.holds_expiring_tonight} expire tonight`,
      warn: shelfExpireWarn,
    },
    {
      label: 'Cash drawer',
      value: state.cash_drawer_open ? 'Open' : 'Closed',
      sub: state.cash_drawer_open ? `$${state.cash_drawer_total.toFixed(2)}` : tone === 'calm' ? null : '--',
      success: state.cash_drawer_open,
    },
  ]

  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 rounded-xl ${isNearShiftEnd ? 'motion-safe:animate-glow-breathe' : ''}`}>
      {stats.map(s => (
        <div
          key={s.label}
          className={`bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm ${
            showUrgencyColors && s.warn ? 'ring-1 ring-status-warning-400/50' : ''
          }`}
        >
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 mb-1">{s.label}</p>
          <p className={`text-xl font-semibold ${
            showUrgencyColors && (s.warn || s.valueWarn) ? 'text-status-warning-600 dark:text-status-warning-400' :
            s.success ? 'text-status-success-600 dark:text-status-success-400' :
            'text-lsc-dark dark:text-lsc-cream'
          }`}>
            {s.value}
          </p>
          {s.sub && (
            <p className={`text-[11px] mt-1 ${
              showUrgencyColors && s.warn ? 'text-status-warning-600/80 dark:text-status-warning-400/80 font-medium' : 'text-lsc-dark/50 dark:text-lsc-cream/50'
            }`}>{s.sub}</p>
          )}
        </div>
      ))}
    </div>
  )
}