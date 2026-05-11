/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import {
  BarChart3,
  FolderOpen,
  Layers,
  CheckCircle,
  DollarSign,
  ExternalLink,
  Download,
  History,
  RefreshCw,
} from 'lucide-react'
import { getMaterialCostDashboard } from '../../api/material-cost-admin-api'
import { StatCard } from './StatCard'

export function DashboardTab(): React.ReactElement {
  const { data: dashboard, isLoading } = useQuery({
    queryKey: ['material-cost-dashboard'],
    queryFn: getMaterialCostDashboard,
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-status-warning-600 motion-safe:animate-spin" />
      </div>
    )
  }

  if (!dashboard) {
    return (
      <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
        Unable to load dashboard data.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Categories"
          value={dashboard.total_categories}
          icon={FolderOpen}
          color="accent"
        />
        <StatCard
          title="Total Formats"
          value={dashboard.total_formats}
          icon={Layers}
          color="category"
        />
        <StatCard
          title="Active Formats"
          value={dashboard.active_formats}
          icon={CheckCircle}
          color="success"
        />
        <StatCard
          title="Avg Initial Cost"
          value={`$${parseFloat(dashboard.avg_total_initial_cost).toFixed(2)}`}
          icon={DollarSign}
          color="amber"
        />
      </div>

      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-status-warning-600" />
          Cost Distribution by Category
        </h3>
        <div className="space-y-4">
          {dashboard.formats_by_category.map((cat) => (
            <div key={cat.category_name} className="flex items-center gap-4">
              <div className="w-32 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {cat.category_name}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-earth-200 dark:bg-earth-700 rounded-full h-4">
                    <div
                      className="bg-status-warning-500 h-4 rounded-full"
                      style={{
                        width: `${Math.min((parseFloat(cat.avg_cost) / 100) * 100, 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream w-20 text-right">
                    ${parseFloat(cat.avg_cost).toFixed(2)}
                  </span>
                </div>
              </div>
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 w-16">
                {cat.format_count} formats
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Quick Actions
        </h3>
        <div className="flex flex-wrap gap-3">
          <a
            href="/transparency/material-costs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-earth-50 dark:bg-earth-800/20 text-lsc-rose dark:text-lsc-rose-light rounded-lg hover:bg-earth-100 dark:hover:bg-earth-800/30 transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            View Public Page
          </a>
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-status-success-50 dark:bg-status-success-900/20 text-status-success-700 dark:text-status-success-400 rounded-lg hover:bg-status-success-100 dark:hover:bg-status-success-900/30 transition-colors">
            <Download className="h-4 w-4" />
            Export Data
          </button>
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-category-50 dark:bg-category-900/20 text-category-700 dark:text-category-400 rounded-lg hover:bg-category-100 dark:hover:bg-category-900/30 transition-colors">
            <History className="h-4 w-4" />
            View Audit Log
          </button>
        </div>
      </div>

      <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        Last updated: {new Date(dashboard.last_updated).toLocaleDateString()}
      </div>
    </div>
  )
}
