/**
 * RoomStatsPanel Component - Displays quick statistics and detailed reports
 */

import React from 'react'
import {
  DoorOpen, Check, Clock, Calendar, TrendingUp, AlertTriangle, Activity, Loader2,
} from 'lucide-react'
import { RoomStats, RoomUtilizationReport, PopularTimesReport, NoShowReport } from '../types'

interface RoomStatsPanelProps {
  stats: RoomStats
  utilizationReport?: RoomUtilizationReport[]
  popularTimesReport?: PopularTimesReport | null
  noShowReport?: NoShowReport | null
  isLoadingUtilization?: boolean
  isLoadingPopularTimes?: boolean
  isLoadingNoShow?: boolean
  reportStartDate: string
  reportEndDate: string
  onReportStartDateChange: (value: string) => void
  onReportEndDateChange: (value: string) => void
}

export function RoomStatsPanel({
  stats,
  utilizationReport = [],
  popularTimesReport = null,
  noShowReport = null,
  isLoadingUtilization = false,
  isLoadingPopularTimes = false,
  isLoadingNoShow = false,
  reportStartDate,
  reportEndDate,
  onReportStartDateChange,
  onReportEndDateChange,
}: RoomStatsPanelProps): React.ReactElement {
  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            <DoorOpen className="w-4 h-4" />
            <span className="text-sm">Total Rooms</span>
          </div>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.totalRooms}</p>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            <Check className="w-4 h-4" />
            <span className="text-sm">Active Rooms</span>
          </div>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.activeRooms}</p>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            <Clock className="w-4 h-4" />
            <span className="text-sm">Pending Approvals</span>
          </div>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
            {stats.pendingApprovals}
          </p>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            <Calendar className="w-4 h-4" />
            <span className="text-sm">Today's Bookings</span>
          </div>
          <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">
            {stats.todayReservations}
          </p>
        </div>
      </div>

      {/* Reports */}
      <div className="space-y-6">
        {/* Date Range Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-lsc-dark dark:text-lsc-cream">Report Period:</span>
          <input
            type="date"
            value={reportStartDate}
            onChange={(e) => onReportStartDateChange(e.target.value)}
            className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
          />
          <span className="text-lsc-dark/70 dark:text-lsc-cream/70">to</span>
          <input
            type="date"
            value={reportEndDate}
            onChange={(e) => onReportEndDateChange(e.target.value)}
            className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
          />
        </div>

        {/* Utilization Report */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-lsc-orange" />
            Room Utilization
          </h3>

          {isLoadingUtilization ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
            </div>
          ) : utilizationReport && utilizationReport.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/70 border-b border-lsc-border dark:border-earth-700">
                    <th className="py-2 font-medium">Room</th>
                    <th className="py-2 font-medium text-right">Reservations</th>
                    <th className="py-2 font-medium text-right">Hours Used</th>
                    <th className="py-2 font-medium text-right">Utilization</th>
                    <th className="py-2 font-medium text-right">No-Show Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                  {utilizationReport.map((report) => (
                    <tr key={report.room_id}>
                      <td className="py-3 text-lsc-dark dark:text-lsc-cream">{report.room_name}</td>
                      <td className="py-3 text-right text-lsc-dark dark:text-lsc-cream">
                        {report.total_reservations}
                      </td>
                      <td className="py-3 text-right text-lsc-dark dark:text-lsc-cream">
                        {report.total_hours_booked.toFixed(1)}h
                      </td>
                      <td className="py-3 text-right">
                        <span
                          className={`font-medium ${
                            report.utilization_rate > 70
                              ? 'text-green-600'
                              : report.utilization_rate > 40
                                ? 'text-yellow-600'
                                : 'text-red-600'
                          }`}
                        >
                          {report.utilization_rate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                        {report.no_show_rate.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center text-lsc-dark/70 dark:text-lsc-cream/70 py-8">
              No utilization data available for the selected period
            </p>
          )}
        </div>

        {/* Popular Times */}
        {popularTimesReport && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-lsc-orange" />
              Popular Booking Times
            </h3>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Peak Info */}
              <div className="space-y-3">
                <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Peak Hour</p>
                  <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {popularTimesReport.peak_hour ? `${popularTimesReport.peak_hour}:00` : 'N/A'}
                  </p>
                </div>
                <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Busiest Day</p>
                  <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {popularTimesReport.peak_day || 'N/A'}
                  </p>
                </div>
              </div>

              {/* Day Distribution */}
              <div>
                <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                  Bookings by Day
                </p>
                <div className="space-y-2">
                  {Object.entries(popularTimesReport.day_of_week || {}).map(([day, count]) => (
                    <div key={day} className="flex items-center gap-2">
                      <span className="w-24 text-sm text-lsc-dark dark:text-lsc-cream">{day}</span>
                      <div className="flex-1 h-4 bg-lsc-cream dark:bg-earth-700 rounded overflow-hidden">
                        <div
                          className="h-full bg-lsc-orange"
                          style={{
                            width: `${Math.min(
                              100,
                              (count / Math.max(...Object.values(popularTimesReport.day_of_week || {}))) *
                                100
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="w-8 text-right text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* No-Show Report */}
        {noShowReport && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              No-Show Analysis
            </h3>

            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4 text-center">
                <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {noShowReport.total_reservations}
                </p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Reservations</p>
              </div>
              <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4 text-center">
                <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">
                  {noShowReport.no_show_count}
                </p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No-Shows</p>
              </div>
              <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4 text-center">
                <p className="text-3xl font-bold text-red-600 dark:text-red-400">
                  {noShowReport.no_show_rate.toFixed(1)}%
                </p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No-Show Rate</p>
              </div>
            </div>

            {/* Repeat Offenders */}
            {noShowReport.repeat_no_show_patrons && noShowReport.repeat_no_show_patrons.length > 0 && (
              <div>
                <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Repeat No-Show Patrons
                </h4>
                <div className="space-y-2">
                  {noShowReport.repeat_no_show_patrons.slice(0, 5).map((patron, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 bg-red-50 dark:bg-red-900/20 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream">{patron.name}</p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{patron.email}</p>
                      </div>
                      <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 rounded text-sm font-medium">
                        {patron.no_show_count} no-shows
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
