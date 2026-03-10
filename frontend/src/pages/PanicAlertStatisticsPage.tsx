import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { API_BASE } from '@/api/types';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

interface PanicAlertStats {
  total_alerts: number
  active_alerts: number
  acknowledged_alerts: number
  resolved_alerts: number
  cancelled_alerts: number
  average_response_time_minutes: number | null
  false_alert_rate: number | null
  most_common_situations: Array<{ keyword: string; count: number }>
  alerts_by_branch: Array<{ branch_id: number | string; count: number }>
  alerts_by_time_of_day: Array<{ hour: number; count: number }>
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6']

export const PanicAlertStatisticsPage: React.FC = () => {
  const [dateRange, setDateRange] = useState('30') // days
  const [selectedBranch, setSelectedBranch] = useState<string>('all')

  // Calculate date range
  const getDateRange = () => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - parseInt(dateRange))
    return {
      start: start.toISOString(),
      end: end.toISOString(),
    }
  }

  // Fetch statistics
  const { data: stats, isLoading } = useQuery({
    queryKey: ['panic-alert-stats', dateRange, selectedBranch],
    queryFn: async () => {
      const { start, end } = getDateRange()
      const params = new URLSearchParams({
        start_date: start,
        end_date: end,
      })
      if (selectedBranch !== 'all') {
        params.append('branch_id', selectedBranch)
      }
      const response = await axios.get(`${API_BASE}/panic-alerts/stats/overview?${params}`)
      return response.data as PanicAlertStats
    },
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-earth-600 dark:text-earth-300">Loading statistics...</div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-earth-600 dark:text-earth-300">No statistics available</div>
      </div>
    )
  }

  // Prepare data for status pie chart
  const statusData = [
    { name: 'Active', value: stats.active_alerts },
    { name: 'Acknowledged', value: stats.acknowledged_alerts },
    { name: 'Resolved', value: stats.resolved_alerts },
    { name: 'Cancelled', value: stats.cancelled_alerts },
  ].filter((item) => item.value > 0)

  return (
    <div className="max-w-7xl mx-auto py-8 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50">Panic Alert Statistics</h1>
        <p className="mt-2 text-earth-600 dark:text-earth-300">
          Analytics and insights for panic alert system performance
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-4 mb-6 flex gap-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">
            Date Range
          </label>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="border border-earth-300 dark:border-earth-500 rounded-md px-3 py-2 focus:ring-2 focus:ring-lsc-orange"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">
            Branch
          </label>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="border border-earth-300 dark:border-earth-500 rounded-md px-3 py-2 focus:ring-2 focus:ring-lsc-orange"
          >
            <option value="all">All Branches</option>
            {/* Add branch options dynamically if needed */}
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-6">
          <div className="text-sm font-medium text-earth-600 dark:text-earth-300 mb-1">Total Alerts</div>
          <div className="text-3xl font-bold text-earth-900 dark:text-earth-50">{stats.total_alerts}</div>
        </div>

        <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-6">
          <div className="text-sm font-medium text-earth-600 dark:text-earth-300 mb-1">Active Alerts</div>
          <div className="text-3xl font-bold text-red-600">{stats.active_alerts}</div>
        </div>

        <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-6">
          <div className="text-sm font-medium text-earth-600 dark:text-earth-300 mb-1">Avg Response Time</div>
          <div className="text-3xl font-bold text-earth-900 dark:text-earth-50">
            {stats.average_response_time_minutes
              ? `${stats.average_response_time_minutes.toFixed(1)} min`
              : 'N/A'}
          </div>
        </div>

        <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-6">
          <div className="text-sm font-medium text-earth-600 dark:text-earth-300 mb-1">False Alert Rate</div>
          <div className="text-3xl font-bold text-earth-900 dark:text-earth-50">
            {stats.false_alert_rate ? `${stats.false_alert_rate.toFixed(1)}%` : 'N/A'}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Alert Status Distribution */}
        <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-4">
            Alert Status Distribution
          </h3>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center text-earth-600 dark:text-earth-300 py-12">No data available</div>
          )}
        </div>

        {/* Alerts by Branch */}
        <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-4">Alerts by Branch</h3>
          {stats.alerts_by_branch.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.alerts_by_branch}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="branch_id" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center text-earth-600 dark:text-earth-300 py-12">No data available</div>
          )}
        </div>
      </div>

      {/* Alerts by Time of Day */}
      <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-4">Alerts by Time of Day</h3>
        {stats.alerts_by_time_of_day.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={stats.alerts_by_time_of_day}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="hour"
                label={{ value: 'Hour of Day', position: 'insideBottom', offset: -5 }}
              />
              <YAxis label={{ value: 'Number of Alerts', angle: -90, position: 'insideLeft' }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#3B82F6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center text-earth-600 dark:text-earth-300 py-12">No data available</div>
        )}
      </div>

      {/* Most Common Situations */}
      <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-4">Most Common Situations</h3>
        {stats.most_common_situations.length > 0 ? (
          <div className="space-y-2">
            {stats.most_common_situations.map((situation, index) => (
              <div key={index} className="flex justify-between items-center">
                <span className="text-earth-700 dark:text-earth-200">{situation.keyword}</span>
                <span className="bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light px-3 py-1 rounded-full text-sm font-medium">
                  {situation.count}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-earth-600 dark:text-earth-300 py-12">No data available</div>
        )}
      </div>
    </div>
  )
}

export default PanicAlertStatisticsPage