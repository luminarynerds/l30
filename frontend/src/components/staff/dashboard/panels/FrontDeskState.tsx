/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useTone } from '@/contexts/ToneContext'
import { getDeskState, DeskState } from '@/api/staff-api/desk-state'

export default function FrontDeskStatePanel() {
  const { token } = useAuth()
  const { showUrgencyColors } = useTone()
  const [state, setState] = useState<DeskState | null>(null)

  useEffect(() => {
    if (!token) return
    getDeskState(token).then(setState).catch(() => {})
  }, [token])

  if (!state) return null

  const stats = [
    { label: 'Holds to pull', value: state.holds_to_pull, sub: `${state.holds_expiring_today} expire today`, warn: state.holds_expiring_today > 0 },
    { label: 'Book drop', value: state.book_drop_estimate > 0 ? `~${state.book_drop_estimate}` : '--', sub: state.book_drop_last_cleared ? `Last cleared ${state.book_drop_last_cleared}` : 'No data' },
    { label: 'Holds shelf', value: state.holds_shelf_count, sub: `${state.holds_expiring_tonight} expire tonight`, warn: state.holds_expiring_tonight > 0 },
    { label: 'Cash drawer', value: state.cash_drawer_open ? 'Open' : 'Closed', sub: state.cash_drawer_open ? `$${state.cash_drawer_total.toFixed(2)}` : '--', success: state.cash_drawer_open },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {stats.map(s => (
        <div key={s.label} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 mb-1">{s.label}</p>
          <p className={`text-xl font-semibold ${
            showUrgencyColors && s.warn ? 'text-amber-600 dark:text-amber-400' :
            'success' in s && s.success ? 'text-emerald-600 dark:text-emerald-400' :
            'text-lsc-dark dark:text-lsc-cream'
          }`}>
            {s.value}
          </p>
          <p className="text-[11px] text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">{s.sub}</p>
        </div>
      ))}
    </div>
  )
}
