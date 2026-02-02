import React from 'react'
import { useState, useEffect, useCallback } from "react"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  Loader2, RefreshCw, Download, Filter, Calendar, Tag, X,
  TrendingUp, DollarSign, AlertTriangle, Wrench, Users,
  BarChart3, PieChart, Clock, Activity
} from "lucide-react"
import toast from "react-hot-toast"
import {
  fetchAllMakerspaceReports,
  ResourceUtilizationItem,
  RevenueReport,
  PopularEquipmentItem,
  IncidentSummaryReport
} from "../services/reports-api"
import {
  BarChart, Bar, PieChart as RePieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts"
import {
  AccessibleChartWrapper,
  formatCurrency,
  formatPercent,
  formatDateValue,
} from "../components/charts/AccessibleChartWrapper"
import { useMakerspaceColors, useChartColors, useChartTooltipStyle, getColor } from "../hooks/useChartColors"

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
  const [filters, setFilters] = useState<Filters>({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    resourceType: "",
  })
  const [appliedFilters, setAppliedFilters] = useState<Filters>({ ...filters })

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
      console.error(_err)
      toast.error("Failed to load makerspace reports")
    } finally {
      setIsLoading(false)
    }
  }, [token, appliedFilters])

  useEffect(() => {
    if (isAuthenticated && token) fetchData()
  }, [isAuthenticated, token, fetchData])

  const handleApplyFilters = () => {
    setAppliedFilters({ ...filters })
    toast.success("Filters applied")
  }

  const handleResetFilters = () => {
    const defaultFilters = {
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      resourceType: "",
    }
    setFilters(defaultFilters)
    setAppliedFilters(defaultFilters)
    toast.success("Filters reset")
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
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!isAuthenticated) return <></>

  // Prepare chart data
  const revenueBreakdownData = revenueData ? [
    { name: "Reservations", value: revenueData.breakdown.reservations },
    { name: "Jobs", value: revenueData.breakdown.jobs },
    { name: "Consumables", value: revenueData.breakdown.consumables },
  ] : []

  const incidentSeverityData = incidentData?.by_severity || []

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="makerspace-reports" />
        <section className="flex-1 min-w-0 space-y-6">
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
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-2xl transition-colors"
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
                <Filter className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
                <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                  Filters
                </span>
                {getActiveFilterCount() > 0 && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-lsc-orange text-white rounded-full">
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
                      <Calendar className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={filters.startDate}
                      onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    />
                  </div>

                  {/* End Date */}
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      <Calendar className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                      End Date
                    </label>
                    <input
                      type="date"
                      value={filters.endDate}
                      onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    />
                  </div>

                  {/* Resource Type Filter */}
                  <div>
                    <label htmlFor="resource-type-filter" className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      <Tag className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                      Resource Type
                    </label>
                    <select
                      id="resource-type-filter"
                      value={filters.resourceType}
                      onChange={(e) => setFilters({ ...filters, resourceType: e.target.value })}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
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
                    className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors font-medium"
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
                <div className="flex items-center gap-2 px-3 py-1.5 bg-lsc-orange/10 dark:bg-lsc-orange-light/20 text-lsc-dark dark:text-lsc-cream rounded-full text-sm">
                  <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Type: {RESOURCE_TYPES.find((t) => t.value === appliedFilters.resourceType)?.label}
                  </span>
                  <button
                    onClick={() => removeFilter("resourceType")}
                    className="hover:bg-lsc-orange/20 dark:hover:bg-lsc-orange/30 rounded-full p-0.5"
                    aria-label="Remove resource type filter"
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
                <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-2xl flex items-center justify-center">
                  <DollarSign aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Net Revenue</p>
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {revenueData ? formatMoney(revenueData.net_revenue) : "$0.00"}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-dark/30 rounded-2xl flex items-center justify-center">
                  <Clock aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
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
                <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-2xl flex items-center justify-center">
                  <AlertTriangle aria-hidden="true" className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Incidents</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {incidentData?.total_incidents || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-800/30 rounded-2xl flex items-center justify-center">
                  <Activity aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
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
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <PieChart aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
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
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill={chartColors.primary[0]}
                      dataKey="value"
                    >
                      {revenueBreakdownData.map((entry, index) => (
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
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <AlertTriangle aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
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
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <TrendingUp aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                Resource Utilization
              </h2>
              <button
                onClick={() => exportToCSV(utilizationData, "resource-utilization.csv")}
                className="text-sm text-lsc-dark/70 hover:text-lsc-orange flex items-center gap-1"
                aria-label="Export utilization data to CSV"
              >
                <Download aria-hidden="true" className="w-4 h-4" />
                Export
              </button>
            </div>
            <AccessibleChartWrapper
              title="Resource Utilization"
              description="Utilization rate and total hours for each makerspace resource"
              data={utilizationData}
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
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-lsc-orange" />
                  Most Popular Equipment
                </h2>
                <button
                  onClick={() => exportToCSV(popularEquipment, "popular-equipment.csv")}
                  className="text-sm text-lsc-dark/70 hover:text-lsc-orange flex items-center gap-1"
                >
                  <Download aria-hidden="true" className="w-4 h-4" />
                  Export
                </button>
              </div>
              {popularEquipment.length > 0 ? (
                <div className="space-y-3">
                  {popularEquipment.slice(0, 5).map((item, idx) => (
                    <div key={item.resource_id} className="flex items-center gap-3">
                      <span className="w-6 h-6 bg-lsc-cream dark:bg-earth-800/30 rounded-full flex items-center justify-center text-xs font-medium text-lsc-orange dark:text-lsc-cream/50">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{item.resource_name}</p>
                        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 truncate">
                          {item.reservation_count} reservations • {item.total_hours.toFixed(1)} hours
                        </p>
                      </div>
                      <span className="text-sm font-medium text-lsc-orange dark:text-lsc-orange-light">
                        <Users className="w-4 h-4 inline mr-1" aria-hidden="true" />
                        {item.unique_users}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-lsc-dark/70 text-center py-8">No equipment data available</p>
              )}
            </div>

            {/* Incident Trend */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <BarChart3 aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                  Incident Trend
                </h2>
              </div>
              {incidentData && incidentData.trend_data.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={incidentData.trend_data}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      stroke={chartColors.axis}
                      fontSize={12}
                    />
                    <YAxis stroke={chartColors.axis} fontSize={12} />
                    <Tooltip labelFormatter={formatDate} contentStyle={tooltipStyle} />
                    <Line type="monotone" dataKey="count" stroke={CHART_COLORS[2]} strokeWidth={2} dot={{ fill: CHART_COLORS[2], strokeWidth: 2, r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-lsc-dark/70 dark:text-lsc-cream/70">
                  No trend data available
                </div>
              )}
            </div>
          </div>

          {/* Revenue Details Table */}
          {revenueData && revenueData.by_resource.length > 0 && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="p-6 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Revenue by Resource</h2>
                <button
                  onClick={() => exportToCSV(revenueData.by_resource, "revenue-by-resource.csv")}
                  className="text-sm text-lsc-dark/70 hover:text-lsc-orange flex items-center gap-1"
                >
                  <Download aria-hidden="true" className="w-4 h-4" />
                  Export
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-lsc-cream dark:bg-lsc-brown">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark dark:text-lsc-cream">Resource</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark dark:text-lsc-cream">Type</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark dark:text-lsc-cream">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                    {revenueData.by_resource.map((item) => (
                      <tr key={item.resource_id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown/50">
                        <td className="px-4 py-3 text-sm text-lsc-dark dark:text-lsc-cream">{item.resource_name}</td>
                        <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{item.resource_type}</td>
                        <td className="px-4 py-3 text-sm text-right font-medium text-lsc-orange dark:text-lsc-orange-light">
                          {formatMoney(item.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
