/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
interface StatCardProps {
  title: string
  value: number | string
  icon: React.ElementType
  color: 'green' | 'blue' | 'amber' | 'purple' | 'red' | 'accent' | 'success' | 'warning' | 'danger' | 'category'
}

export function StatCard({ title, value, icon: Icon, color }: StatCardProps): React.ReactElement {
  const colorClasses: Record<StatCardProps['color'], string> = {
    green: 'bg-status-success-50 dark:bg-status-success-900/20 text-status-success-600 dark:text-status-success-400',
    blue: 'bg-earth-50 dark:bg-earth-800/20 text-lsc-rose dark:text-lsc-rose-light',
    amber: 'bg-status-warning-50 dark:bg-status-warning-900/20 text-status-warning-600 dark:text-status-warning-400',
    purple: 'bg-category-50 dark:bg-category-900/20 text-category-600 dark:text-category-400',
    red: 'bg-status-danger-50 dark:bg-status-danger-900/20 text-status-danger-600 dark:text-status-danger-400',
    // Semantic aliases
    accent: 'bg-earth-50 dark:bg-earth-800/20 text-lsc-rose dark:text-lsc-rose-light',
    success: 'bg-status-success-50 dark:bg-status-success-900/20 text-status-success-600 dark:text-status-success-400',
    warning: 'bg-status-warning-50 dark:bg-status-warning-900/20 text-status-warning-600 dark:text-status-warning-400',
    danger: 'bg-status-danger-50 dark:bg-status-danger-900/20 text-status-danger-600 dark:text-status-danger-400',
    category: 'bg-category-50 dark:bg-category-900/20 text-category-600 dark:text-category-400',
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{title}</p>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{value}</p>
        </div>
      </div>
    </div>
  )
}
