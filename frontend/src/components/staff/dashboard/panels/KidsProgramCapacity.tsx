/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { useTone } from '@/contexts/ToneContext'
import { useAuth } from '@/contexts/AuthContext'
import { recordWalkin } from '@/api/staff-api/kids-dashboard'
import type { KidsProgramSummary } from '@/api/staff-api/kids-dashboard'

function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function formatTime(timeStr: string): string {
  const [h, m] = timeStr.split(':')
  const hour = parseInt(h)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour
  return `${h12}:${m} ${ampm}`
}

type CapacityStatus = 'open' | 'almost_full' | 'full'

function getCapacityStatus(count: number, capacity: number | null): CapacityStatus {
  if (capacity === null) return 'open'
  if (count >= capacity) return 'full'
  if (count >= capacity * 0.8) return 'almost_full'
  return 'open'
}

const STATUS_LABEL: Record<CapacityStatus, string> = {
  open: 'Open',
  almost_full: 'Almost Full',
  full: 'Full',
}

interface Props {
  programs: KidsProgramSummary[]
  nextProgram?: KidsProgramSummary | null
  onCountUpdated?: (programId: number, newCount: number) => void
}

export default function KidsProgramCapacity({ programs, nextProgram, onCountUpdated }: Props) {
  const { showUrgencyColors } = useTone()
  const { token } = useAuth()
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set())
  const [localCounts, setLocalCounts] = useState<Record<number, number>>({})

  const allPrograms = nextProgram ? [nextProgram, ...programs] : programs
  if (allPrograms.length === 0) return null

  const getCount = (p: KidsProgramSummary) => localCounts[p.id] ?? p.registration_count

  async function handleWalkin(programId: number) {
    if (!token || busyIds.has(programId)) return

    setBusyIds(prev => new Set(prev).add(programId))

    // Optimistic update
    setLocalCounts(prev => ({
      ...prev,
      [programId]: (prev[programId] ?? allPrograms.find(p => p.id === programId)!.registration_count) + 1,
    }))

    try {
      const result = await recordWalkin(token, programId)
      setLocalCounts(prev => ({ ...prev, [programId]: result.registration_count }))
      onCountUpdated?.(programId, result.registration_count)
    } catch {
      // Revert optimistic update
      setLocalCounts(prev => {
        const next = { ...prev }
        delete next[programId]
        return next
      })
    } finally {
      setBusyIds(prev => {
        const next = new Set(prev)
        next.delete(programId)
        return next
      })
    }
  }

  function badgeClasses(status: CapacityStatus): string {
    if (!showUrgencyColors) {
      return 'bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-dark/70 dark:text-lsc-cream/70'
    }
    switch (status) {
      case 'full':
        return 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300'
      case 'almost_full':
        return 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300'
      default:
        return 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300'
    }
  }

  return (
    <div>
      <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">
        Program capacity
      </p>
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm divide-y divide-lsc-border dark:divide-earth-700">
        {allPrograms.map(p => {
          const count = getCount(p)
          const status = getCapacityStatus(count, p.capacity)
          const isFull = status === 'full'
          const isBusy = busyIds.has(p.id)

          return (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3">
              <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 min-w-[100px]">
                {formatDate(p.program_date)}
                <br />
                {formatTime(p.start_time)}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">
                  {p.title}
                </p>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 tabular-nums">
                  {count}{p.capacity ? ` / ${p.capacity}` : ' registered'}
                </p>
              </div>
              <span
                className={`text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap ${badgeClasses(status)}`}
              >
                {STATUS_LABEL[status]}
              </span>
              <button
                type="button"
                onClick={() => handleWalkin(p.id)}
                disabled={isFull || isBusy}
                className="flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg
                  bg-lsc-green/10 text-lsc-green hover:bg-lsc-green/20
                  dark:bg-lsc-green/20 dark:text-lsc-green-light dark:hover:bg-lsc-green/30
                  disabled:opacity-40 disabled:cursor-not-allowed
                  transition-colors"
                title={isFull ? 'Program is full' : 'Record walk-in'}
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                +1
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
