/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { Calculator, Key, AlertCircle, LogOut } from 'lucide-react'

const ACTIONS = [
  { label: 'Reconcile drawer', icon: <Calculator className="w-4 h-4" aria-hidden="true" />, to: '/staff/circulation' },
  { label: 'Lost & found', icon: <Key className="w-4 h-4" aria-hidden="true" />, to: '/staff/circulation' },
  { label: 'Damaged item', icon: <AlertCircle className="w-4 h-4" aria-hidden="true" />, to: '/staff/circulation' },
  { label: 'End shift', icon: <LogOut className="w-4 h-4" aria-hidden="true" />, to: '/staff' },
]

export default function FrontDeskLessCommon() {
  return (
    <div>
      <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">Less common</p>
      <div className="grid grid-cols-4 gap-2">
        {ACTIONS.map(a => (
          <Link
            key={a.label}
            to={a.to}
            className="flex items-center justify-center gap-2 py-2 px-2 text-xs font-medium rounded-xl bg-lsc-white dark:bg-earth-800 shadow-sm text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98] hover:ring-1 hover:ring-lsc-border dark:hover:ring-earth-600 transition-all"
          >
            {a.icon}
            {a.label}
          </Link>
        ))}
      </div>
    </div>
  )
}
