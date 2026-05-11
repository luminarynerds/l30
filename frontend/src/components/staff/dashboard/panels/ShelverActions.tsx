/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { Coffee, HelpCircle, LogOut } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getMyPresence,
  updatePresenceStatus,
  requestHelp,
  type StaffStatus,
} from '@/api/domains/staff/staff-presence-api'

export default function ShelverActions() {
  const [status, setStatus] = useState<StaffStatus>('available')
  const [loading, setLoading] = useState<string | null>(null)

  useEffect(() => {
    getMyPresence()
      .then((res) => setStatus(res.status))
      .catch(() => {})
  }, [])

  const onBreak = status === 'on_break'

  const handleBreak = async () => {
    const target: StaffStatus = onBreak ? 'available' : 'on_break'
    setLoading('break')
    try {
      const res = await updatePresenceStatus(target)
      setStatus(res.status)
      toast.success(onBreak ? 'Welcome back!' : 'Break started. Take your time.')
    } catch {
      toast.error('Could not update status. Try again.')
    } finally {
      setLoading(null)
    }
  }

  const handleHelp = async () => {
    setLoading('help')
    try {
      const res = await requestHelp()
      if (res.notified_count > 1) {
        toast(`Help request sent to ${res.notified_count} supervisor(s).`, { icon: '✉️' })
      } else {
        toast('Your supervisor has been notified.', { icon: '✉️' })
      }
    } catch {
      toast.error('Could not send help request. Try again.')
    } finally {
      setLoading(null)
    }
  }

  const handleEndShift = async () => {
    setLoading('end')
    try {
      const res = await updatePresenceStatus('off_duty')
      setStatus(res.status)
      toast.success('Shift ended. Great work today!')
    } catch {
      toast.error('Could not end shift. Try again.')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="flex flex-wrap gap-2 pt-2">
      <button
        onClick={handleBreak}
        disabled={loading !== null}
        className={`flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98] transition-all disabled:opacity-50 ${
          onBreak
            ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-400'
            : 'bg-lsc-cream/70 dark:bg-earth-700/70 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700'
        }`}
      >
        <Coffee className="w-4 h-4" aria-hidden="true" />
        {onBreak ? "I'm back" : "I'm taking my break"}
      </button>
      <button
        onClick={handleHelp}
        disabled={loading !== null}
        className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-lsc-cream/70 dark:bg-earth-700/70 text-lsc-dark/70 dark:text-lsc-cream/70 motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98] hover:bg-lsc-cream dark:hover:bg-earth-700 transition-all disabled:opacity-50"
      >
        <HelpCircle className="w-4 h-4" aria-hidden="true" />
        Need help with something
      </button>
      <button
        onClick={handleEndShift}
        disabled={loading !== null}
        className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-lsc-cream/70 dark:bg-earth-700/70 text-lsc-dark/70 dark:text-lsc-cream/70 motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98] hover:bg-lsc-cream dark:hover:bg-earth-700 transition-all disabled:opacity-50"
      >
        <LogOut className="w-4 h-4" aria-hidden="true" />
        End shift
      </button>
    </div>
  )
}
