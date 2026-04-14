import { useState } from 'react'
import {
  BookOpen, Plus, Loader2, Users, Calendar, Baby, MapPin,
  Clock, AlertTriangle, Music, Scissors, Pencil
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api-client'
import { getAccessToken } from '@/utils/tokenStore'
import { StaffLayout } from '../components/staff/StaffLayout'
import { CreateStorytimeSeriesModal } from '../components/staff/CreateStorytimeSeriesModal'

// Types
interface DashboardSummary {
  total_series: number
  active_series: number
  sessions_this_week: number
  total_attendees: number
  repeat_attendees: number
  books_in_library: number
  crafts_available: number
  low_stock_supplies: number
}

interface StorytimeSeries {
  id: number
  title: string
  description: string | null
  series_type: string
  primary_age_group: string
  location: string
  day_of_week: string | null
  start_time: string | null
  duration_minutes: number
  max_capacity: number | null
  is_active: boolean
}

interface StorytimeSession {
  id: number
  series_id: number
  session_date: string
  start_time: string
  status: string
  is_cancelled: boolean
  actual_attendance: number
  expected_attendance: number
}

function authOpts() {
  const token = getAccessToken()
  return token ? { token } : {}
}

const AGE_LABELS: Record<string, string> = {
  babies: 'Babies',
  toddlers: 'Toddlers',
  twos: 'Twos',
  threes: 'Threes',
  fours: 'Fours',
  fives_and_up: '5+',
  preschool: 'Preschool',
  school_age: 'School Age',
  families: 'Families',
}

const TYPE_LABELS: Record<string, string> = {
  weekly: 'Weekly',
  biweekly: 'Biweekly',
  monthly: 'Monthly',
  drop_in: 'Drop-in',
  special_event: 'Special Event',
  workshop: 'Workshop',
}

const STATUS_COLORS: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  in_progress: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  cancelled_weather: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  cancelled_other: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
}

function StatCard({ icon: Icon, label, value, alert }: {
  icon: typeof BookOpen
  label: string
  value: number
  alert?: boolean
}) {
  return (
    <div className={`bg-white dark:bg-earth-800 rounded-xl border p-4 ${
      alert ? 'border-amber-300 dark:border-amber-700' : 'border-earth-200 dark:border-earth-700'
    }`}>
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${alert ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-earth-50 dark:bg-earth-900'}`}>
          <Icon className={`w-5 h-5 ${alert ? 'text-amber-600' : 'text-lsc-gold'}`} aria-hidden="true" />
        </div>
        <div>
          <div className="text-2xl font-bold text-earth-900 dark:text-earth-50">{value}</div>
          <div className="text-xs text-earth-500 dark:text-earth-400">{label}</div>
        </div>
      </div>
    </div>
  )
}

export default function StaffStorytimePage(): React.ReactElement {
  const queryClient = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [editingSeries, setEditingSeries] = useState<StorytimeSeries | null>(null)

  const { data: dashboard, isLoading: dashLoading } = useQuery({
    queryKey: ['storytime-dashboard'],
    queryFn: () => fetchApi<DashboardSummary>('/storytime/dashboard/summary', authOpts()),
  })

  const { data: seriesList, isLoading: seriesLoading } = useQuery({
    queryKey: ['storytime-series'],
    queryFn: () => fetchApi<StorytimeSeries[]>('/storytime/series', authOpts()),
  })

  const { data: sessions } = useQuery({
    queryKey: ['storytime-sessions'],
    queryFn: () => fetchApi<StorytimeSession[]>('/storytime/sessions?limit=10', authOpts()),
  })

  const isLoading = dashLoading || seriesLoading

  return (
    <StaffLayout title="Storytime">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-50 flex items-center gap-2">
              <Baby className="w-6 h-6" aria-hidden="true" />
              Storytime Program
            </h1>
            <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">
              Manage storytime series, sessions, and attendance.
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-gold text-white rounded-lg text-sm font-medium hover:bg-lsc-gold/90 focus:outline-none focus:ring-2 focus:ring-lsc-gold focus:ring-offset-2"
            aria-label="Create new storytime series"
          >
            <Plus className="w-4 h-4" />
            New Series
          </button>
        </div>

        {/* Dashboard Stats */}
        {dashboard && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <StatCard icon={BookOpen} label="Active Series" value={dashboard.active_series} />
            <StatCard icon={Calendar} label="Upcoming Sessions" value={dashboard.sessions_this_week} />
            <StatCard icon={Users} label="Total Attendees" value={dashboard.total_attendees} />
            <StatCard icon={AlertTriangle} label="Low Stock Supplies" value={dashboard.low_stock_supplies} alert={dashboard.low_stock_supplies > 0} />
          </div>
        )}

        {/* Secondary Stats */}
        {dashboard && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            <StatCard icon={Users} label="Repeat Attendees" value={dashboard.repeat_attendees} />
            <StatCard icon={BookOpen} label="Books in Library" value={dashboard.books_in_library} />
            <StatCard icon={Scissors} label="Crafts Available" value={dashboard.crafts_available} />
            <StatCard icon={Music} label="Total Series" value={dashboard.total_series} />
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-16" role="status" aria-label="Loading storytime data">
            <Loader2 className="w-8 h-8 animate-spin text-lsc-gold" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Series Table */}
            <div>
              <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-3">Series</h2>
              {(seriesList?.length ?? 0) === 0 ? (
                <div className="text-center py-12 text-earth-600 dark:text-earth-400 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
                  <Baby className="w-12 h-12 mx-auto mb-3 opacity-40" aria-hidden="true" />
                  <p>No storytime series yet. Create one to get started.</p>
                </div>
              ) : (
                <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-earth-50 dark:bg-earth-900">
                      <tr>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Series</th>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Type</th>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Age Group</th>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Schedule</th>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Location</th>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Status</th>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {seriesList?.map((series) => (
                        <tr key={series.id} className="border-b border-earth-100 dark:border-earth-700">
                          <td className="px-4 py-3">
                            <div className="font-medium text-earth-900 dark:text-earth-50">{series.title}</div>
                            {series.description && (
                              <div className="text-sm text-earth-600 dark:text-earth-400 line-clamp-1">{series.description}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm text-earth-600 dark:text-earth-400">
                            {TYPE_LABELS[series.series_type] ?? series.series_type}
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-xs font-medium px-2 py-1 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
                              {AGE_LABELS[series.primary_age_group] ?? series.primary_age_group}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-earth-600 dark:text-earth-400">
                            <div className="flex items-center gap-1">
                              {series.day_of_week && <span>{series.day_of_week}</span>}
                              {series.start_time && <span>{series.start_time}</span>}
                              {!series.day_of_week && !series.start_time && '--'}
                            </div>
                            <div className="text-xs text-earth-500">{series.duration_minutes} min</div>
                          </td>
                          <td className="px-4 py-3 text-sm text-earth-600 dark:text-earth-400">
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                              {series.location}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                              series.is_active
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                : 'bg-earth-100 text-earth-600 dark:bg-earth-800 dark:text-earth-400'
                            }`}>
                              {series.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => setEditingSeries(series)}
                              className="p-1.5 text-earth-600 hover:bg-earth-50 dark:text-earth-400 dark:hover:bg-earth-800 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-gold"
                              title="Edit"
                              aria-label="Edit series"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Upcoming Sessions */}
            {sessions && sessions.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-3">Upcoming Sessions</h2>
                <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-earth-50 dark:bg-earth-900">
                      <tr>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Date</th>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Time</th>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Status</th>
                        <th className="px-4 py-3 text-xs font-medium text-earth-600 dark:text-earth-400 uppercase">Attendance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sessions.map((session) => (
                        <tr key={session.id} className="border-b border-earth-100 dark:border-earth-700">
                          <td className="px-4 py-3 text-sm text-earth-900 dark:text-earth-50">
                            {new Date(session.session_date).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-sm text-earth-600 dark:text-earth-400">
                            {new Date(session.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLORS[session.status] ?? 'bg-earth-100 text-earth-600'}`}>
                              {session.is_cancelled ? 'Cancelled' : session.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-earth-600 dark:text-earth-400">
                            {session.actual_attendance > 0
                              ? `${session.actual_attendance} attended`
                              : session.expected_attendance > 0
                                ? `${session.expected_attendance} expected`
                                : '--'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {(showCreate || editingSeries) && (
          <CreateStorytimeSeriesModal
            onClose={() => { setShowCreate(false); setEditingSeries(null) }}
            onCreated={() => {
              queryClient.invalidateQueries({ queryKey: ['storytime-series'] })
              queryClient.invalidateQueries({ queryKey: ['storytime-dashboard'] })
            }}
            editing={editingSeries}
          />
        )}
      </div>
    </StaffLayout>
  )
}
