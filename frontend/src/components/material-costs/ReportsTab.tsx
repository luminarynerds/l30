/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart3,
  Download,
  FileText,
  TrendingUp,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  generateComparisonReport,
  exportCostData,
  getCostTrends,
  formatCostRange,
  VALUE_RATING_COLORS,
} from '../../api/material-cost-admin-api'
import { t } from '@/i18n'

export function ReportsTab(): React.ReactElement {
  const [selectedReport, setSelectedReport] = useState<'comparison' | 'trends' | null>(null)

  const { data: comparisonReport, isLoading: comparisonLoading } = useQuery({
    queryKey: ['material-cost-comparison-report'],
    queryFn: () => generateComparisonReport(),
    enabled: selectedReport === 'comparison',
  })

  const { data: trendsData, isLoading: trendsLoading } = useQuery({
    queryKey: ['material-cost-trends'],
    queryFn: () => getCostTrends(),
    enabled: selectedReport === 'trends',
  })

  const handleExport = async (format: 'csv' | 'xlsx' | 'json') => {
    try {
      const blob = await exportCostData(format)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `material-costs.${format}`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(t('toast.adminMaterialCosts.exportedAsTouppercase', { toUpperCase: format.toUpperCase() }))
    } catch {
      toast.error(t('toast.adminMaterialCosts.exportFailed'))
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Download className="h-5 w-5 text-status-warning-600" />
          Export Data
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Download material cost data in various formats for external analysis or backup.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => handleExport('csv')}
            className="px-4 py-2 bg-status-success-600 hover:bg-status-success-700 text-white rounded-lg flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={() => handleExport('xlsx')}
            className="px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export Excel
          </button>
          <button
            onClick={() => handleExport('json')}
            className="px-4 py-2 bg-category-600 hover:bg-category-700 text-white rounded-lg flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-status-warning-600" />
          Generate Reports
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => setSelectedReport('comparison')}
            className={`p-4 rounded-lg border-2 text-left transition-colors ${
              selectedReport === 'comparison'
                ? 'border-status-warning-500 bg-status-warning-50 dark:bg-status-warning-900/20'
                : 'border-lsc-border dark:border-earth-700 hover:border-status-warning-300 dark:hover:border-status-warning-700'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <FileText className="h-5 w-5 text-status-warning-600" />
              <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
                Cost Comparison Report
              </h4>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Compare costs across all formats with value ratings and cost-per-use estimates.
            </p>
          </button>

          <button
            onClick={() => setSelectedReport('trends')}
            className={`p-4 rounded-lg border-2 text-left transition-colors ${
              selectedReport === 'trends'
                ? 'border-status-warning-500 bg-status-warning-50 dark:bg-status-warning-900/20'
                : 'border-lsc-border dark:border-earth-700 hover:border-status-warning-300 dark:hover:border-status-warning-700'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="h-5 w-5 text-status-warning-600" />
              <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">Cost Trends</h4>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Track cost changes over time by category and format type.
            </p>
          </button>
        </div>
      </div>

      {selectedReport === 'comparison' && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 overflow-hidden">
          <div className="p-4 border-b border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Cost Comparison Report
            </h3>
            {comparisonReport && (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Generated: {new Date(comparisonReport.generated_at).toLocaleString()}
              </p>
            )}
          </div>

          {comparisonLoading ? (
            <div className="flex justify-center py-12">
              <RefreshCw className="h-8 w-8 text-status-warning-600 motion-safe:animate-spin" />
            </div>
          ) : comparisonReport ? (
            <table className="w-full">
              <thead className="bg-earth-50 dark:bg-earth-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Format
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Category
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Total Cost Range
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Cost/Use Est.
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">
                    Value Rating
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                {comparisonReport.data.map((item, idx) => (
                  <tr key={idx} className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {item.format_name}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        {item.format_type}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {item.category}
                    </td>
                    <td className="px-4 py-3 text-sm text-lsc-dark dark:text-lsc-cream">
                      {formatCostRange(item.total_cost_low, item.total_cost_high)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-status-warning-600 dark:text-status-warning-400">
                      ${parseFloat(item.cost_per_use_estimate).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-1 text-xs font-medium rounded ${
                          VALUE_RATING_COLORS[item.value_rating]
                        }`}
                      >
                        {item.value_rating.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">No data available</div>
          )}
        </div>
      )}

      {selectedReport === 'trends' && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            Cost Trends Over Time
          </h3>

          {trendsLoading ? (
            <div className="flex justify-center py-12">
              <RefreshCw className="h-8 w-8 text-status-warning-600 motion-safe:animate-spin" />
            </div>
          ) : trendsData && trendsData.length > 0 ? (
            <div className="space-y-4">
              {trendsData.map((trend, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-4 bg-earth-50 dark:bg-earth-700 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">{trend.category}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{trend.period}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-status-warning-600 dark:text-status-warning-400">
                      Avg: ${parseFloat(trend.avg_acquisition_cost).toFixed(2)}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {trend.format_count} formats
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
              No trend data available. Cost data history will appear here once tracked over time.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
