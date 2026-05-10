/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Coffee, HelpCircle, LogOut } from 'lucide-react'

export default function ShelverActions() {
  return (
    <div className="flex flex-wrap gap-2 pt-2">
      <button className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-lsc-cream/70 dark:bg-earth-700/70 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors">
        <Coffee className="w-4 h-4" aria-hidden="true" />
        I&apos;m taking my break
      </button>
      <button className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-lsc-cream/70 dark:bg-earth-700/70 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors">
        <HelpCircle className="w-4 h-4" aria-hidden="true" />
        Need help with something
      </button>
      <button className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-lsc-cream/70 dark:bg-earth-700/70 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors">
        <LogOut className="w-4 h-4" aria-hidden="true" />
        End shift
      </button>
    </div>
  )
}
