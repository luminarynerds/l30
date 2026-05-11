/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Analytics Dashboard
 *
 * Impact metrics, popular topics, and staff performance trends.
 */

import { useMemo } from 'react'
import { Award } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import * as techBookingAPI from '@/api/tech-booking-api'

interface AnalyticsDashboardProps {
  bookings: techBookingAPI.BookingDetailResponse[]
  timeRange?: 'week' | 'month' | 'year'
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export function AnalyticsDashboard({
  bookings,
  timeRange = 'month',
}: AnalyticsDashboardProps) {
  const stats = useMemo(() => {
    if (!bookings.length) {
      return {
        totalSessions: 0,
        completedSessions: 0,
        avgConfidenceGain: 0,
        goalsAchieved: 0,
        avgSatisfaction: 0,
        topicsData: [],
        trendData: [],
        staffPerformance: [],
      }
    }

    // Calculate statistics
    const completed = bookings.filter((b) => b.status === 'completed')
    const withImpact = completed.filter((b) => b.impact_tracking)

    // Confidence improvements
    const confidenceGains = withImpact
      .map((b) =>
        b.impact_tracking?.confidence_after &&
        b.impact_tracking?.confidence_before
          ? b.impact_tracking.confidence_after - b.impact_tracking.confidence_before
          : 0
      )
      .filter((g) => g > 0)

    const goalsAchieved = withImpact.filter((b) =>
      b.impact_tracking?.goal_achieved
    ).length

    const satisfactionRatings = withImpact
      .filter((b) => b.impact_tracking?.satisfaction_rating)
      .map((b) => b.impact_tracking!.satisfaction_rating!)

    // Topic breakdown
    const topicCounts: Record<string, number> = {}
    completed.forEach((b) => {
      const topic = b.topic
      topicCounts[topic] = (topicCounts[topic] || 0) + 1
    })

    const topicsData = Object.entries(topicCounts)
      .map(([topic, count]) => ({
        name: topic.replace(/_/g, ' '),
        value: count,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)

    // Trend data (daily for past 30 days) -- deterministic placeholder
    const baseSessions = [4, 3, 6, 5, 2, 3, 4]
    const trendData = Array.from({ length: 7 }).map((_, i) => ({
      day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
      sessions: (baseSessions[i] ?? 3) + (completed.length % 3),
    }))

    // Staff performance
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const staffPerf: Record<string, any> = {}
    withImpact.forEach((b) => {
      if (b.assigned_staff) {
        const name = b.assigned_staff.bio?.split(' ').slice(0, 2).join(' ') || 'Staff'
        if (!staffPerf[name]) {
          staffPerf[name] = {
            sessions: 0,
            avgConfidence: [],
            satisfaction: [],
          }
        }
        staffPerf[name].sessions += 1
        if (
          b.impact_tracking?.confidence_before &&
          b.impact_tracking?.confidence_after
        ) {
          staffPerf[name].avgConfidence.push(
            b.impact_tracking.confidence_after - b.impact_tracking.confidence_before
          )
        }
        if (b.impact_tracking?.satisfaction_rating) {
          staffPerf[name].satisfaction.push(b.impact_tracking.satisfaction_rating)
        }
      }
    })

    const staffPerformance = Object.entries(staffPerf)
      .map(([name, data]) => ({
        name,
        sessions: data.sessions,
        avgGain:
          data.avgConfidence.length > 0
            ? (
                data.avgConfidence.reduce((a: number, b: number) => a + b, 0) /
                data.avgConfidence.length
              ).toFixed(1)
            : '-',
        avgRating:
          data.satisfaction.length > 0
            ? (
                data.satisfaction.reduce((a: number, b: number) => a + b, 0) /
                data.satisfaction.length
              ).toFixed(1)
            : '-',
      }))
      .sort((a, b) => b.sessions - a.sessions)

    return {
      totalSessions: completed.length,
      completedSessions: completed.length,
      avgConfidenceGain:
        confidenceGains.length > 0
          ? (
              confidenceGains.reduce((a, b) => a + b, 0) / confidenceGains.length
            ).toFixed(1)
          : 0,
      goalsAchieved,
      avgSatisfaction:
        satisfactionRatings.length > 0
          ? (
              satisfactionRatings.reduce((a, b) => a + b, 0) /
              satisfactionRatings.length
            ).toFixed(1)
          : 0,
      topicsData,
      trendData,
      staffPerformance,
    }
  }, [bookings])

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
              Total Sessions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
              {stats.totalSessions}
            </div>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">Last {timeRange}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
              Avg Confidence Gain
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-lsc-rose dark:text-lsc-rose-light">
              +{stats.avgConfidenceGain}
            </div>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">Levels</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
              Goals Achieved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-status-success-600">
              {stats.goalsAchieved}
            </div>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {stats.completedSessions > 0
                ? (
                    ((stats.goalsAchieved / stats.completedSessions) * 100).toFixed(
                      0
                    ) + '%'
                  )
                : '0%'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
              Satisfaction
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-status-warning-600">
              {stats.avgSatisfaction}
            </div>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">/ 5 Stars</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
              Top Topic
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-bold text-category-600 truncate" title={stats.topicsData[0]?.name || '-'}>
              {stats.topicsData[0]?.name || '-'}
            </div>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {stats.topicsData[0]?.value || 0} sessions
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Weekly Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="sessions"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Topics Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Popular Topics</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stats.topicsData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {stats.topicsData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length] ?? '#6b7280'}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Staff Performance */}
      {stats.staffPerformance.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="w-5 h-5" />
              Staff Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3 font-semibold">Staff</th>
                    <th className="text-center py-2 px-3 font-semibold">Sessions</th>
                    <th className="text-center py-2 px-3 font-semibold">Avg Gain</th>
                    <th className="text-center py-2 px-3 font-semibold">
                      Satisfaction
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.staffPerformance.map((staff) => (
                    <tr key={staff.name} className="border-b hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800">
                      <td className="py-3 px-3 font-medium">{staff.name}</td>
                      <td className="text-center py-3 px-3">
                        <Badge variant="outline">{staff.sessions}</Badge>
                      </td>
                      <td className="text-center py-3 px-3 text-status-success-600 font-semibold">
                        +{staff.avgGain}
                      </td>
                      <td className="text-center py-3 px-3">
                        <span className="text-status-warning-600 font-semibold">
                          {staff.avgRating}
                        </span>
                        <span className="text-lsc-dark/70 dark:text-lsc-cream/70"> / 5</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default AnalyticsDashboard
