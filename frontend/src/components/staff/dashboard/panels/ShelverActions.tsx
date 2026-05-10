/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Coffee, HelpCircle, LogOut } from 'lucide-react'
import toast from 'react-hot-toast'

export default function ShelverActions() {
  const [onBreak, setOnBreak] = useState(false)

  const handleBreak = () => {
    setOnBreak(!onBreak)
    toast.success(onBreak ? 'Welcome back!' : 'Break started. Take your time.')
  }

  const handleHelp = () => {
    toast('Your supervisor has been notified.', { icon: '\u2709\uFE0F' })
  }

  const handleEndShift = () => {
    toast.success('Shift ended. Great work today!')
  }

  return (
    <div className="flex flex-wrap gap-2 pt-2">
      <button
        onClick={handleBreak}
        className={`flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl transition-colors ${
          onBreak
            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
            : 'bg-lsc-cream/70 dark:bg-earth-700/70 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700'
        }`}
      >
        <Coffee className="w-4 h-4" aria-hidden="true" />
        {onBreak ? "I'm back" : "I'm taking my break"}
      </button>
      <button
        onClick={handleHelp}
        className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-lsc-cream/70 dark:bg-earth-700/70 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
      >
        <HelpCircle className="w-4 h-4" aria-hidden="true" />
        Need help with something
      </button>
      <button
        onClick={handleEndShift}
        className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-lsc-cream/70 dark:bg-earth-700/70 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
      >
        <LogOut className="w-4 h-4" aria-hidden="true" />
        End shift
      </button>
    </div>
  )
}
