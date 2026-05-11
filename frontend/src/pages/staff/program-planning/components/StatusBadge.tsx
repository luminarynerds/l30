/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
function StatusBadge({ status, colorMap }: { status: string; colorMap?: Record<string, string> }) {
  const defaultColors: Record<string, string> = {
    confirmed: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    completed: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    received: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    on_hand: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    paid: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
    requested: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
    needed: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
    ordered: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
    declined: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900 dark:text-status-danger-200',
    no_show: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900 dark:text-status-danger-200',
    overdue: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900 dark:text-status-danger-200',
    unavailable: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900 dark:text-status-danger-200',
    cancelled: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900 dark:text-status-danger-200',
  }
  const colors = { ...defaultColors, ...colorMap }
  const cls = colors[status] ?? 'bg-earth-100 text-earth-700 dark:bg-earth-700 dark:text-earth-200'
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

export default StatusBadge
