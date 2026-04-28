import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useAuth } from "../contexts/AuthContext"
import { AdminShell } from '../components/shells/AdminShell'
import {
  Loader2,
  RefreshCw,
  Download,
  Calendar,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Users,
  BarChart3,
  XCircle,
} from "lucide-react"
import toast from "react-hot-toast"
import {
  getNoShowReport,
  getPopularTimesReport,
  getRoomUtilizationReport,
  getStaffRooms,
  type NoShowReport,
  type PopularTimesReport,
  type RoomUtilizationReport,
} from "../api/staff-rooms-api"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"
import {
  AccessibleChartWrapper,
} from "../components/charts/AccessibleChartWrapper"
import { useRoomReservationColors } from "../hooks/useChartColors"
import { useTranslation} from '@/i18n'

// Local types that match the actual API response structure
interface RoomUtilizationSummary {
  total_reservations: number
  confirmed_reservations: number
  no_show_reservations: number
  total_hours_booked: number
}

interface RoomUtilizationByRoom {
  room_id: number
  room_name: string
  room_type: string
  total_reservations: number
  confirmed_reservations: number
  hours_booked: number
  utilization_rate: number
  [key: string]: unknown
}

interface RoomUtilizationResponse {
  summary: RoomUtilizationSummary
  by_room: RoomUtilizationByRoom[]
}

interface PopularTimesByHour {
  hour: number
  hour_label: string
  bookings: number
}

interface PopularTimesByDay {
  day_number: number
  day_name: string
  bookings: number
}

interface PopularTimesResponse {
  by_hour: PopularTimesByHour[]
  by_day: PopularTimesByDay[]
}

interface NoShowPatron {
  patron_id: number
  patron_name: string | null
  patron_email: string | null
  no_show_count: number
}

interface NoShowWeeklyTrend {
  week_start: string
  total_reservations: number
  no_show_count: number
  no_show_rate: number
}

interface NoShowSummary {
  total_reservations: number
  no_show_count: number
  checked_in_count: number
  no_show_rate: number
}

interface NoShowTrackingResponse {
  summary: NoShowSummary
  top_no_show_patrons: NoShowPatron[]
  weekly_trend: NoShowWeeklyTrend[]
}

interface RoomReportsResponse {
  utilization: RoomUtilizationResponse
  popularTimes: PopularTimesResponse
  noShows: NoShowTrackingResponse
}

// API function to fetch all room reports
async function fetchAllRoomReports(token: string, params: {
  start_date?: string
  end_date?: string
}): Promise<RoomReportsResponse> {
  if (!params.start_date || !params.end_date) {
    throw new Error("Start and end dates are required")
  }

  const [utilizationData, popularTimesData, noShowsData] = await Promise.all([
    getRoomUtilizationReport(token, params.start_date, params.end_date),
    getPopularTimesReport(token, params.start_date, params.end_date),
    getNoShowReport(token, params.start_date, params.end_date),
  ])

  let roomTypeById = new Map<number, string>()
  try {
    const roomsData = await getStaffRooms(token, { include_inactive: true, per_page: 1000 })
    roomTypeById = new Map(roomsData.items.map((room) => [room.id, room.room_type]))
  } catch {
    // Keep reports usable even if room metadata lookup fails.
    roomTypeById = new Map<number, string>()
  }

  return {
    utilization: normalizeUtilizationResponse(utilizationData, roomTypeById),
    popularTimes: normalizePopularTimesResponse(popularTimesData),
    noShows: normalizeNoShowResponse(noShowsData),
  }
}

function normalizeUtilizationResponse(
  data: Array<RoomUtilizationReport & { room_type?: string }>,
  roomTypeById: Map<number, string>
): RoomUtilizationResponse {
  const totalReservations = data.reduce((sum, room) => sum + room.total_reservations, 0)
  const confirmedReservations = data.reduce((sum, room) => sum + room.completed_reservations, 0)
  const noShowReservations = data.reduce((sum, room) => sum + room.no_show_count, 0)
  const totalHoursBooked = data.reduce((sum, room) => sum + room.total_hours_booked, 0)

  return {
    summary: {
      total_reservations: totalReservations,
      confirmed_reservations: confirmedReservations,
      no_show_reservations: noShowReservations,
      total_hours_booked: totalHoursBooked,
    },
    by_room: data.map((room) => ({
      room_id: room.room_id,
      room_name: room.room_name,
      room_type: room.room_type ?? roomTypeById.get(room.room_id) ?? "Unknown",
      total_reservations: room.total_reservations,
      confirmed_reservations: room.completed_reservations,
      hours_booked: room.total_hours_booked,
      utilization_rate: room.utilization_rate,
    })),
  }
}

function normalizePopularTimesResponse(data: PopularTimesReport): PopularTimesResponse {
  const byHour = Object.entries(data.hourly_distribution)
    .map(([hour, bookings]) => {
      const numericHour = Number(hour)
      return {
        hour: numericHour,
        hour_label: `${numericHour.toString().padStart(2, "0")}:00`,
        bookings,
      }
    })
    .sort((a, b) => a.hour - b.hour)

  const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
  const byDay = dayOrder.map((dayName, index) => ({
    day_number: index + 1,
    day_name: dayName,
    bookings: data.day_of_week[dayName] ?? 0,
  }))

  return {
    by_hour: byHour,
    by_day: byDay,
  }
}

function normalizeNoShowResponse(data: NoShowReport): NoShowTrackingResponse {
  return {
    summary: {
      total_reservations: data.total_reservations,
      no_show_count: data.no_show_count,
      checked_in_count: data.total_reservations - data.no_show_count,
      no_show_rate: data.no_show_rate,
    },
    top_no_show_patrons: data.repeat_no_show_patrons.map((patron) => ({
      patron_id: patron.patron_id,
      patron_name: patron.name,
      patron_email: patron.email,
      no_show_count: patron.no_show_count,
    })),
    weekly_trend: Object.entries(data.by_day_of_week ?? {}).map(([day_name, no_show_count]) => ({
      week_start: day_name,
      total_reservations: 0,
      no_show_count,
      no_show_rate: 0,
    })),
  }
}

export default function RoomReservationReportsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { token, isLoading: authLoading, isAuthenticated } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const COLORS = useRoomReservationColors()
  const [utilization, setUtilization] = useState<RoomUtilizationResponse | null>(null)
  const [popularTimes, setPopularTimes] = useState<PopularTimesResponse | null>(null)
  const [noShows, setNoShows] = useState<NoShowTrackingResponse | null>(null)

  // Filter state
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [appliedStartDate, setAppliedStartDate] = useState("")
  const [appliedEndDate, setAppliedEndDate] = useState("")

  const fetchData = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const params = {
        ...(appliedStartDate && { start_date: appliedStartDate }),
        ...(appliedEndDate && { end_date: appliedEndDate }),
      }
      const reports = await fetchAllRoomReports(token, params)
      setUtilization(reports.utilization)
      setPopularTimes(reports.popularTimes)
      setNoShows(reports.noShows)
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
      toast.error(t('roomReservationReports.failedToLoadRoomReports'))
    } finally {
      setIsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, appliedStartDate, appliedEndDate])

  useEffect(() => {
    // Set default date range to last 30 days
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - 30)

    const formatDate = (date: Date): string => date.toISOString().split("T")[0] || ""
    setStartDate(formatDate(start))
    setEndDate(formatDate(end))
    setAppliedStartDate(formatDate(start))
    setAppliedEndDate(formatDate(end))
  }, [])

  useEffect(() => {
    if (isAuthenticated && token && appliedStartDate && appliedEndDate) {
      fetchData()
    }
  }, [isAuthenticated, token, fetchData, appliedStartDate, appliedEndDate])

  const handleApplyFilters = () => {
    if (!startDate || !endDate) {
      toast.error(t('roomReservationReports.pleaseSelectBothStartAnd'))
      return
    }
    if (new Date(startDate) > new Date(endDate)) {
      toast.error(t('roomReservationReports.startDateMustBeBefore'))
      return
    }
    setAppliedStartDate(startDate)
    setAppliedEndDate(endDate)
    toast.success(t('toast.circulationReports.filtersApplied'))
  }

  const exportToCSV = (data: Record<string, unknown>[], filename: string) => {
    if (data.length === 0) {
      toast.error(t('roomReservationReports.noDataToExport'))
      return
    }
    const firstRow = data[0]
    if (!firstRow) return
    const headers = Object.keys(firstRow).join(",")
    const rows = data.map((row) => Object.values(row).join(",")).join("\n")
    const csv = `${headers}\n${rows}`
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    toast.success(t('toast.roomReservationReports.reportExported'))
  }

  const exportUtilizationReport = () => {
    if (!utilization) return
    const data = utilization.by_room.map((room) => ({
      room_name: room.room_name,
      room_type: room.room_type,
      total_reservations: room.total_reservations,
      confirmed_reservations: room.confirmed_reservations,
      hours_booked: room.hours_booked,
      utilization_rate: room.utilization_rate,
    }))
    exportToCSV(data, `room-utilization-${appliedStartDate}-to-${appliedEndDate}.csv`)
  }

  const exportPopularTimesReport = () => {
    if (!popularTimes) return
    const hourlyData = popularTimes.by_hour.map((item) => ({
      hour: item.hour_label,
      bookings: item.bookings,
    }))
    exportToCSV(hourlyData, `popular-booking-times-${appliedStartDate}-to-${appliedEndDate}.csv`)
  }

  const exportNoShowReport = () => {
    if (!noShows) return
    const data = noShows.top_no_show_patrons.map((patron) => ({
      patron_name: patron.patron_name || "Unknown",
      patron_email: patron.patron_email || "Unknown",
      no_show_count: patron.no_show_count,
    }))
    exportToCSV(data, `no-show-report-${appliedStartDate}-to-${appliedEndDate}.csv`)
  }

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!isAuthenticated) return <></>

  return (
    <AdminShell title="Room Reservation Reports">
      <div>
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Room Reservation Reports
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Analytics and statistics for room reservations
              </p>
            </div>
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2 text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              aria-label={t('aria.roomReservationReports.refreshReports')}
            >
              <RefreshCw aria-hidden="true" className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* Date Range Filters */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Date Range Filter</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="start-date" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Start Date
                </label>
                <input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="end-date" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  End Date
                </label>
                <input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={handleApplyFilters}
                  className="w-full px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors font-medium"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>

          {/* Summary Stats Cards */}
          {utilization && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
                    <Calendar aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Reservations</p>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {utilization.summary.total_reservations}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                    <CheckCircle aria-hidden="true" className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Confirmed</p>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {utilization.summary.confirmed_reservations}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
                    <XCircle aria-hidden="true" className="w-5 h-5 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No-Shows</p>
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                      {utilization.summary.no_show_reservations}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-earth-100 dark:bg-earth-800/30 rounded-xl flex items-center justify-center">
                    <Clock aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Hours Booked</p>
                    <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">
                      {utilization.summary.total_hours_booked.toFixed(1)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Utilization by Room */}
          {utilization && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
                  Room Utilization
                </h2>
                <button
                  onClick={exportUtilizationReport}
                  className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange flex items-center gap-1"
                  aria-label={t('aria.roomReservationReports.exportUtilizationReport')}
                >
                  <Download aria-hidden="true" className="w-4 h-4" />
                  Export
                </button>
              </div>
              <AccessibleChartWrapper
                title="Room Utilization"
                description="Utilization rate by room showing percentage of available time booked"
                data={utilization.by_room}
                columns={[
                  { key: "room_name", label: "Room" },
                  { key: "room_type", label: "Type" },
                  { key: "total_reservations", label: "Total Reservations" },
                  { key: "utilization_rate", label: "Utilization Rate", format: (v) => `${Number(v).toFixed(1)}%` },
                ]}
                emptyMessage="No room utilization data available"
                emptyHeight={400}
              >
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={utilization.by_room}>
                      <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} />
                      <XAxis
                        dataKey="room_name"
                        stroke={COLORS.axis}
                        fontSize={12}
                        angle={-45}
                        textAnchor="end"
                        height={100}
                      />
                      <YAxis stroke={COLORS.axis} fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: COLORS.tooltipBg,
                          border: `1px solid ${COLORS.tooltipBorder}`,
                          borderRadius: "8px",
                        }}
                      />
                      <Legend />
                      <Bar dataKey="utilization_rate" name="Utilization Rate (%)" fill={COLORS.primary} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </AccessibleChartWrapper>
            </div>
          )}

          {/* Popular Booking Times */}
          {popularTimes && (
            <div className="grid md:grid-cols-2 gap-6">
              {/* By Hour */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                    <Clock className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
                    Popular Hours
                  </h2>
                  <button
                    onClick={exportPopularTimesReport}
                    className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange flex items-center gap-1"
                    aria-label={t('roomReservationReports.exportPopularTimesReport')}
                  >
                    <Download aria-hidden="true" className="w-4 h-4" />
                    Export
                  </button>
                </div>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={popularTimes.by_hour}>
                      <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} />
                      <XAxis dataKey="hour_label" stroke={COLORS.axis} fontSize={10} />
                      <YAxis stroke={COLORS.axis} fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: COLORS.tooltipBg,
                          border: `1px solid ${COLORS.tooltipBorder}`,
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="bookings" name="Bookings" fill={COLORS.secondary} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* By Day of Week */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
                  Popular Days
                </h2>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={popularTimes.by_day}>
                      <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} />
                      <XAxis dataKey="day_name" stroke={COLORS.axis} fontSize={12} />
                      <YAxis stroke={COLORS.axis} fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: COLORS.tooltipBg,
                          border: `1px solid ${COLORS.tooltipBorder}`,
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="bookings" name="Bookings" fill={COLORS.info} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* No-Show Analytics */}
          {noShows && (
            <div className="grid md:grid-cols-2 gap-6">
              {/* No-Show Summary */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2 mb-4">
                  <AlertCircle className="w-5 h-5 text-red-500" aria-hidden="true" />
                  No-Show Statistics
                </h2>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                    <span className="text-lsc-dark/70 dark:text-lsc-cream/70">No-Show Rate</span>
                    <span className="text-2xl font-bold text-red-600 dark:text-red-400">
                      {noShows.summary.no_show_rate.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                    <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Total No-Shows</span>
                    <span className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                      {noShows.summary.no_show_count}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                    <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Checked In</span>
                    <span className="text-xl font-semibold text-green-600 dark:text-green-400">
                      {noShows.summary.checked_in_count}
                    </span>
                  </div>
                </div>
              </div>

              {/* Top No-Show Patrons */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                    <Users className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
                    Top No-Show Patrons
                  </h2>
                  <button
                    onClick={exportNoShowReport}
                    className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange flex items-center gap-1"
                    aria-label={t('aria.roomReservationReports.exportNoshowReport')}
                  >
                    <Download aria-hidden="true" className="w-4 h-4" />
                    Export
                  </button>
                </div>
                <div className="space-y-3">
                  {noShows.top_no_show_patrons.slice(0, 5).map((patron, idx) => (
                    <div
                      key={patron.patron_id}
                      className="flex items-center gap-3 p-3 bg-lsc-cream/30 dark:bg-earth-700/30 rounded-lg"
                    >
                      <span className="w-6 h-6 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center text-xs font-medium">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={patron.patron_name || "Unknown"}>
                          {patron.patron_name || "Unknown"}
                        </p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 truncate" title={patron.patron_email || "No email"}>
                          {patron.patron_email || "No email"}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                        {patron.no_show_count} no-shows
                      </span>
                    </div>
                  ))}
                  {noShows.top_no_show_patrons.length === 0 && (
                    <p className="text-center text-lsc-dark/70 dark:text-lsc-cream/70 py-8">
                      No no-show data available
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* No-Show Weekly Trend */}
          {noShows && noShows.weekly_trend.length > 0 && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
                No-Show Trend by Week
              </h2>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={noShows.weekly_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} />
                    <XAxis
                      dataKey="week_start"
                      stroke={COLORS.axis}
                      fontSize={12}
                      tickFormatter={(value) => String(value)}
                    />
                    <YAxis stroke={COLORS.axis} fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: COLORS.tooltipBg,
                        border: `1px solid ${COLORS.tooltipBorder}`,
                        borderRadius: "8px",
                      }}
                      labelFormatter={(value) =>
                        `Week of ${new Date(value).toLocaleDateString()}`
                      }
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="no_show_rate"
                      name="No-Show Rate (%)"
                      stroke={COLORS.danger}
                      strokeWidth={2}
                      dot={{ fill: COLORS.danger, strokeWidth: 2, r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="total_reservations"
                      name="Total Reservations"
                      stroke={COLORS.info}
                      strokeWidth={2}
                      dot={{ fill: COLORS.info, strokeWidth: 2, r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Room Performance Table */}
          {utilization && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="p-6 border-b border-lsc-border dark:border-earth-700">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                  Detailed Room Performance
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-lsc-cream dark:bg-lsc-brown">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark dark:text-lsc-cream">
                        Room Name
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark dark:text-lsc-cream">
                        Type
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark dark:text-lsc-cream">
                        Total Reservations
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark dark:text-lsc-cream">
                        Confirmed
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark dark:text-lsc-cream">
                        Hours Booked
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark dark:text-lsc-cream">
                        Utilization
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                    {utilization.by_room.map((room) => (
                      <tr key={room.room_id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown/50">
                        <td className="px-4 py-3 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                          {room.room_name}
                        </td>
                        <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          {room.room_type}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-lsc-dark dark:text-lsc-cream">
                          {room.total_reservations}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-lsc-dark dark:text-lsc-cream">
                          {room.confirmed_reservations}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-lsc-dark dark:text-lsc-cream">
                          {room.hours_booked.toFixed(1)}
                        </td>
                        <td className="px-4 py-3 text-sm text-right">
                          <span
                            className={`font-semibold ${
                              room.utilization_rate >= 75
                                ? "text-green-600 dark:text-green-400"
                                : room.utilization_rate >= 50
                                ? "text-lsc-orange"
                                : "text-red-600 dark:text-red-400"
                            }`}
                          >
                            {room.utilization_rate.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
      </div>
          )}
      </div>
    </AdminShell>
  )
}
