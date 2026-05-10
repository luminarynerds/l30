/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { getTodaySchedule, ScheduleItem } from '@/api/staff-api/desk-state'

export default function FrontDeskSchedule() {
  const { token } = useAuth()
  const [items, setItems] = useState<ScheduleItem[]>([])

  useEffect(() => {
    if (!token) return
    getTodaySchedule(token).then(r => setItems(r.items)).catch(() => {})
  }, [token])

  if (items.length === 0) return null

  return (
    <div>
      <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">Today on the desk</p>
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm divide-y divide-lsc-border dark:divide-earth-700">
        {items.map(item => (
          <div key={item.id} className="flex items-center gap-3 px-4 py-3">
            <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 min-w-[56px]">{item.time}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{item.title}</p>
              {(item.location || item.desk_note) && (
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                  {[item.location, item.desk_note].filter(Boolean).join(' -- ')}
                </p>
              )}
            </div>
            {item.relative_time && (
              <span className="text-[11px] text-lsc-dark/40 dark:text-lsc-cream/40">{item.relative_time}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
