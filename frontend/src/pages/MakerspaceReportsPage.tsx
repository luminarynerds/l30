/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import React from 'react'
import { useState, useEffect, useCallback } from "react"
import { useAuth } from "../contexts/AuthContext"
import { AdminShell } from '../components/shells/AdminShell'
import {
  Loader2, RefreshCw, Download, Filter, Calendar, Tag, X,
  TrendingUp, DollarSign, AlertTriangle, Wrench,
  BarChart3, PieChart, Clock, Activity
} from "lucide-react"
import toast from "react-hot-toast"
import {
  fetchAllMakerspaceReports,
  ResourceUtilizationItem,
  RevenueReport,
  PopularEquipmentItem,
  IncidentSummaryReport
} from "../api/reports-api"
import {
  BarChart, Bar, PieChart as RePieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts"
import {
  AccessibleChartWrapper,
} from "../components/charts/AccessibleChartWrapper"
import { useMakerspaceColors, useChartColors, useChartTooltipStyle, getColor } from "../hooks/useChartColors"
import { useTranslation} from '@/i18n'

// Resource types for filtering
const RESOURCE_TYPES = [
  { value: "3d_printer", label: "3D Printer" },
  { value: "laser_cutter", label: "Laser Cutter" },
  { value: "cnc_mill", label: "CNC Mill" },
  { value: "sewing_machine", label: "Sewing Machine" },
  { value: "vinyl_cutter", label: "Vinyl Cutter" },
  { value: "soldering_station", label: "Soldering Station" },
  { value: "woodworking", label: "Woodworking" },
  { value: "electronics", label: "Electronics" },
  { value: "other", label: "Other" },
]

interface Filters {
  startDate: string
  endDate: string
  resourceType: string
}

export default function MakerspaceReportsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { token, isLoading: authLoading, isAuthenticated } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const CHART_COLORS = useMakerspaceColors()
  const chartColors = useChartColors()
  const tooltipStyle = useChartTooltipStyle()

  // Report data state
  const [utilizationData, setUtilizationData] = useState<ResourceUtilizationItem[]>([])
  const [revenueData, setRevenueData] = useState<RevenueReport | null>(null)
  const [popularEquipment, setPopularEquipment] = useState<PopularEquipmentItem[]>([])
  const [incidentData, setIncidentData] = useState<IncidentSummaryReport | null>(null)

  // Filter state
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<Filters>(() => ({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!,
    endDate: new Date().toISOString().split('T')[0]!,
    resourceType: "",
  }))
  const [appliedFilters, setAppliedFilters] = useState<Filters>(() => ({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!,
    endDate: new Date().toISOString().split('T')[0]!,
    resourceType: "",
  }))

  const fetchData = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const reports = await fetchAllMakerspaceReports(
        appliedFilters.startDate,
        appliedFilters.endDate,
        appliedFilters.resourceType || undefined
      )

      setUtilizationData(reports.utilization)
      setRevenueData(reports.revenue)
      setPopularEquipment(reports.popular)
      setIncidentData(reports.incidents)
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
      toast.error(t('makerspaceReports.failedToLoadMakerspaceReports'))
    } finally {
      setIsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, appliedFilters])

  useEffect(() => {
    if (isAuthenticated && token) fetchData()
  }, [isAuthenticated, token, fetchData])

  const handleApplyFilters = () => {
    setAppliedFilters({ ...filters })
    toast.success(t('toast.circulationReports.filtersApplied'))
  }

  const handleResetFilters = () => {
    const defaultFilters: Filters = {
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!,
      endDate: new Date().toISOString().split('T')[0]!,
      resourceType: "",
    }
    setFilters(defaultFilters)
    setAppliedFilters(defaultFilters)
    toast.success(t('toast.circulationReports.filtersReset'))
  }

  const removeFilter = (filterKey: keyof Filters) => {
    const newFilters = { ...appliedFilters, [filterKey]: "" }
    setFilters(newFilters)
    setAppliedFilters(newFilters)
  }

  const getActiveFilterCount = () => {
    let count = 0
    if (appliedFilters.resourceType) count++
    return count
  }

  const formatMoney = (amount: number) => `$${amount.toFixed(2)}`
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString()
  const formatPercent = (value: number) => `${value.toFixed(1)}%`

  const exportToCSV = (data: unknown[], filename: string) => {
    if (data.length === 0) return
    const headers = Object.keys(data[0] as object).join(",")
    const rows = data.map(row => Object.values(row as object).join(",")).join("\n")
    const csv = `${headers}\n${rows}`
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
  }

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
      </div>
    )
  }

  if (!isAuthenticated) return <></>

  // Prepare chart data
  const revenueBreakdownData = revenueData ? Object.entries(revenueData.revenue_by_category).map(([name, value]) => ({
    name,
    value
  })) : []

  const incidentSeverityData = incidentData ? Object.entries(incidentData.incidents_by_severity).map(([severity, count]) => ({
    severity,
    count
  })) : []

  return (
    <AdminShell title="Makerspace Reports">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Makerspace Reports
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Analytics and statistics for makerspace operations
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchData}
                className="flex items-center gap-2 px-4 py-2 text-lsc-rose hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <RefreshCw aria-hidden="true" className="w-4 h-4" />
                Refresh
              </button>
            </div>
          </div>

          {/* Filters Panel */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="w-full flex items-center justify-between p-4 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors rounded-xl"
            >
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
                <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                  Filters
                </span>
                {getActiveFilterCount() > 0 && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-lsc-rose text-white rounded-full">
                    {getActiveFilterCount()}
                  </span>
                )}
              </div>
            </button>

            {showFilters && (
              <div className="p-4 border-t border-lsc-border dark:border-earth-700 space-y-4">
                <div className="grid md:grid-cols-3 gap-4">
                  {/* Start Date */}
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      <Calendar className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={filters.startDate}
                      onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                    />
                  </div>

                  {/* End Date */}
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      <Calendar className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
                      End Date
                    </label>
                    <input
                      type="date"
                      value={filters.endDate}
                      onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                    />
                  </div>

                  {/* Resource Type Filter */}
                  <div>
                    <label htmlFor="resource-type-filter" className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      <Tag className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
                      Resource Type
                    </label>
                    <select
                      id="resource-type-filter"
                      value={filters.resourceType}
                      onChange={(e) => setFilters({ ...filters, resourceType: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                    >
                      <option value="">All Types</option>
                      {RESOURCE_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={handleApplyFilters}
                    className="px-4 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors font-medium"
                  >
                    Apply Filters
                  </button>
                  <button
                    onClick={handleResetFilters}
                    className="px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Active Filter Chips */}
          {getActiveFilterCount() > 0 && (
            <div className="flex flex-wrap gap-2">
              {appliedFilters.resourceType && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-lsc-rose/10 dark:bg-lsc-rose-light/20 text-lsc-dark dark:text-lsc-cream rounded-full text-sm">
                  <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Type: {RESOURCE_TYPES.find((t) => t.value === appliedFilters.resourceType)?.label}
                  </span>
                  <button
                    onClick={() => removeFilter("resourceType")}
                    className="hover:bg-lsc-rose/20 dark:hover:bg-lsc-rose/30 rounded-full p-0.5"
                    aria-label={t('makerspaceReports.removeResourceTypeFilter')}
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
                  <DollarSign aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Revenue</p>
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {revenueData ? formatMoney(revenueData.total_revenue) : "$0.00"}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-dark/30 rounded-xl flex items-center justify-center">
                  <Clock aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Hours</p>
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {utilizationData.reduce((sum, item) => sum + item.total_hours, 0).toFixed(1)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-status-danger-100 dark:bg-status-danger-900/30 rounded-xl flex items-center justify-center">
                  <AlertTriangle aria-hidden="true" className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Incidents</p>
                  <p className="text-2xl font-bold text-status-danger-600 dark:text-status-danger-400">
                    {incidentData?.total_incidents || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-800/30 rounded-xl flex items-center justify-center">
                  <Activity aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Avg Utilization</p>
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {utilizationData.length > 0
                      ? formatPercent(utilizationData.reduce((sum, item) => sum + item.utilization_rate, 0) / utilizationData.length)
                      : "0%"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Revenue Breakdown Charts */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Revenue by Source */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <PieChart aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
                  Revenue by Source
                </h2>
              </div>
              <AccessibleChartWrapper
                title="Revenue by Source"
                description="Breakdown of makerspace revenue by reservations, jobs, and consumables"
                data={revenueBreakdownData}
                columns={[
                  { key: "name", label: "Source" },
                  { key: "value", label: "Amount", format: (v) => formatMoney(Number(v)) },
                ]}
                emptyMessage="No revenue data available"
                emptyHeight={300}
              >
                <ResponsiveContainer width="100%" height={300}>
                  <RePieChart>
                    <Pie
                      data={revenueBreakdownData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill={chartColors.primary[0]}
                      dataKey="value"
                    >
                      {revenueBreakdownData.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill={getColor(CHART_COLORS, index)} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatMoney(Number(value))} contentStyle={tooltipStyle} />
                    <Legend />
                  </RePieChart>
                </ResponsiveContainer>
              </AccessibleChartWrapper>
            </div>

            {/* Incident Severity Breakdown */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <AlertTriangle aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
                  Incidents by Severity
                </h2>
              </div>
              <AccessibleChartWrapper
                title="Incidents by Severity"
                description="Distribution of makerspace incidents by severity level"
                data={incidentSeverityData}
                columns={[
                  { key: "severity", label: "Severity" },
                  { key: "count", label: "Count" },
                ]}
                emptyMessage="No incident data available"
                emptyHeight={300}
              >
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={incidentSeverityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                    <XAxis dataKey="severity" stroke={chartColors.axis} fontSize={12} />
                    <YAxis stroke={chartColors.axis} fontSize={12} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="count" name="Incidents" fill={CHART_COLORS[0]} />
                  </BarChart>
                </ResponsiveContainer>
              </AccessibleChartWrapper>
            </div>
          </div>

          {/* Utilization Chart */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <TrendingUp aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
                Resource Utilization
              </h2>
              <button
                onClick={() => exportToCSV(utilizationData as unknown as Record<string, unknown>[], "resource-utilization.csv")}
                className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose flex items-center gap-1"
                aria-label={t('makerspaceReports.exportUtilizationDataToCsv')}
              >
                <Download aria-hidden="true" className="w-4 h-4" />
                Export
              </button>
            </div>
            <AccessibleChartWrapper
              title="Resource Utilization"
              description="Utilization rate and total hours for each makerspace resource"
              data={utilizationData as unknown as Record<string, unknown>[]}
              columns={[
                { key: "resource_name", label: "Resource" },
                { key: "utilization_rate", label: "Utilization %", format: (v) => `${Number(v).toFixed(1)}%` },
                { key: "total_hours", label: "Total Hours", format: (v) => Number(v).toFixed(1) },
              ]}
              emptyMessage="No utilization data available"
              emptyHeight={300}
            >
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={utilizationData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                  <XAxis
                    dataKey="resource_name"
                    stroke={chartColors.axis}
                    fontSize={12}
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis stroke={chartColors.axis} fontSize={12} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Bar dataKey="utilization_rate" name="Utilization %" fill={CHART_COLORS[0]} />
                  <Bar dataKey="total_hours" name="Total Hours" fill={CHART_COLORS[1]} />
                </BarChart>
              </ResponsiveContainer>
            </AccessibleChartWrapper>
          </div>

          {/* Popular Equipment & Incident Trends */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Popular Equipment */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-lsc-rose" />
                  Most Popular Equipment
                </h2>
                <button
                  onClick={() => exportToCSV(popularEquipment, "popular-equipment.csv")}
                  className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose flex items-center gap-1"
                >
                  <Download aria-hidden="true" className="w-4 h-4" />
                  Export
                </button>
              </div>
              {popularEquipment.length > 0 ? (
                <div className="space-y-3">
                  {popularEquipment.slice(0, 5).map((item, idx) => (
                    <div key={item.equipment_id} className="flex items-center gap-3">
                      <span className="w-6 h-6 bg-lsc-cream dark:bg-earth-800/30 rounded-full flex items-center justify-center text-xs font-medium text-lsc-rose dark:text-lsc-cream/70">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={item.equipment_name}>{item.equipment_name}</p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={`${item.checkout_count} checkouts • ${item.total_hours.toFixed(1)} hours`}>
                          {item.checkout_count} checkouts • {item.total_hours.toFixed(1)} hours
                        </p>
                      </div>
                      <span className="text-sm font-medium text-lsc-rose dark:text-lsc-rose-light">
                        Score: {item.popularity_score.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-8">{t('makerspaceReports.noEquipmentDataAvailable')}</p>
              )}
            </div>

            {/* Recent Incidents */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <BarChart3 aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
                  Recent Incidents
                </h2>
              </div>
              {incidentData && incidentData.recent_incidents.length > 0 ? (
                <div className="space-y-3">
                  {incidentData.recent_incidents.slice(0, 5).map((incident) => (
                    <div key={incident.incident_id} className="p-3 bg-lsc-cream dark:bg-earth-900 rounded-lg">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={incident.description}>
                            {incident.description}
                          </p>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                            {formatDate(incident.date)}
                          </p>
                        </div>
                        <span className={`px-2 py-1 text-xs font-medium rounded ${
                          incident.severity === 'high' ? 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900/30 dark:text-status-danger-300' :
                          incident.severity === 'medium' ? 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-300' :
                          'bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-300'
                        }`}>
                          {incident.severity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-lsc-dark/70 dark:text-lsc-cream/70">
                  No recent incidents
                </div>
              )}
            </div>
          </div>

          {/* Monthly Revenue Trend */}
          {revenueData && revenueData.monthly_trend.length > 0 && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <TrendingUp aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
                  Monthly Revenue Trend
                </h2>
                <button
                  onClick={() => exportToCSV(revenueData.monthly_trend as unknown as Record<string, unknown>[], "monthly-revenue.csv")}
                  className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose flex items-center gap-1"
                >
                  <Download aria-hidden="true" className="w-4 h-4" />
                  Export
                </button>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueData.monthly_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                  <XAxis dataKey="month" stroke={chartColors.axis} fontSize={12} />
                  <YAxis stroke={chartColors.axis} fontSize={12} />
                  <Tooltip formatter={(value) => formatMoney(Number(value))} contentStyle={tooltipStyle} />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke={CHART_COLORS[0]} strokeWidth={2} dot={{ fill: CHART_COLORS[0], strokeWidth: 2, r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
    </AdminShell>
  )
}
