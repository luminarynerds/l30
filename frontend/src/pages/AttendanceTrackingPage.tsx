/* eslint-disable jsx-a11y/click-events-have-key-events */
/**
 * Attendance Tracking Page - Digital replacement for paper sign-in sheets.
 *
 * Features:
 * - Dashboard overview with today's stats
 * - Session creation and management
 * - QR code display for self-service check-in
 * - Library card scan check-in
 * - Walk-in quick add
 * - Head count mode for large events
 * - Age range estimation
 * - Repeat attendee recognition
 * - Post-event survey sending
 * - Attendance trends and ROI reporting
 */

import { useState } from 'react'
import FocusTrap from 'focus-trap-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import {
  BarChart3, CalendarCheck, CreditCard, Hash, Mail, Plus,
  QrCode, TrendingUp, UserCheck, UserPlus, Users,
  X, Loader2, DollarSign, ClipboardCheck, CheckCircle2,
  Lock, ArrowRight, RefreshCw,
} from 'lucide-react'
import {
  createAttendanceSession,
  listAttendanceSessions,
  getAttendanceSession,
  closeAttendanceSession,
  checkInLibraryCard,
  checkInWalkIn,
  updateHeadCount,
  getSessionCheckIns,
  sendSurveys,
  getAttendanceDashboard,
  getROIReport,
  type AttendanceSession,
  type AttendanceDashboard,
  type ROIReport,
} from '../api/attendance-api'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'
import { StaffLayout } from '../components/staff/StaffLayout'
import { t } from '@/i18n'

const AGE_RANGES = [
  { value: '0-5', label: 'Child (0-5)' },
  { value: '6-12', label: 'Child (6-12)' },
  { value: '13-17', label: 'Teen (13-17)' },
  { value: '18-34', label: 'Adult (18-34)' },
  { value: '35-54', label: 'Adult (35-54)' },
  { value: '55-64', label: 'Adult (55-64)' },
  { value: '65+', label: 'Senior (65+)' },
  { value: 'unknown', label: 'Unknown' },
]

const METHOD_LABELS: Record<string, string> = {
  qr_code: 'QR Code',
  library_card: 'Library Card',
  walk_in: 'Walk-In',
  head_count: 'Head Count',
  pre_registered: 'Pre-Registered',
}

type Tab = 'dashboard' | 'sessions' | 'check-in' | 'trends'

export default function AttendanceTrackingPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<Tab>('dashboard')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null)

  if (!user || !['admin', 'super_admin', 'staff'].includes(user.role)) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-earth-700 dark:text-earth-300">Staff-Only Area</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">{t('attendanceTracking.staffOrAdminAccessRequired')}</p>
      </div>
    )
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 size={18} /> },
    { id: 'sessions', label: 'Sessions', icon: <CalendarCheck size={18} /> },
    { id: 'check-in', label: 'Check-In', icon: <UserCheck size={18} /> },
    { id: 'trends', label: 'Trends & ROI', icon: <TrendingUp size={18} /> },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ClipboardCheck size={28} />
          Attendance Tracking
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Digital sign-in for events and programs — no more paper sheets.
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 mb-6 border-b border-gray-200 dark:border-gray-700">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light dark:border-earth-400 dark:text-lsc-orange-light'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'dashboard' && <DashboardTab />}
      {activeTab === 'sessions' && (
        <SessionsTab
          onCreateSession={() => setShowCreateModal(true)}
          onSelectSession={(id) => {
            setSelectedSessionId(id)
            setActiveTab('check-in')
          }}
        />
      )}
      {activeTab === 'check-in' && (
        <CheckInTab
          selectedSessionId={selectedSessionId}
          onSelectSession={setSelectedSessionId}
        />
      )}
      {activeTab === 'trends' && <TrendsTab />}

      {/* Create Session Modal */}
      {showCreateModal && (
        <CreateSessionModal
          onClose={() => setShowCreateModal(false)}
          onCreated={(session) => {
            setShowCreateModal(false)
            setSelectedSessionId(session.id)
            setActiveTab('check-in')
            queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] })
            queryClient.invalidateQueries({ queryKey: ['attendance-dashboard'] })
          }}
        />
      )}
    </div>
  )
}

// ============================================================================
// Dashboard Tab
// ============================================================================

function DashboardTab() {
  const { t } = useTranslation();
  const { data: dashboard, isLoading } = useQuery<AttendanceDashboard>({
    queryKey: ['attendance-dashboard'],
    queryFn: getAttendanceDashboard,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-lsc-orange dark:text-lsc-orange-light" size={32} />
      </div>
    )
  }

  if (!dashboard) {
    return <p className="text-earth-600 dark:text-earth-300 py-8 text-center">{t('attendanceTracking.noDataAvailableYet')}</p>
  }

  const stats = [
    { label: "Today's Sessions", value: dashboard.today_sessions, icon: <CalendarCheck size={20} /> },
    { label: "Today's Attendance", value: dashboard.today_total_attendance, icon: <Users size={20} /> },
    { label: 'This Week', value: dashboard.week_total_attendance, icon: <TrendingUp size={20} /> },
    { label: 'This Month', value: dashboard.month_total_attendance, icon: <BarChart3 size={20} /> },
    { label: 'Avg per Event', value: dashboard.avg_attendance_per_event, icon: <Hash size={20} /> },
    { label: 'Repeat Rate', value: `${dashboard.repeat_attendee_rate}%`, icon: <RefreshCw size={20} /> },
  ]

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-xs mb-1">
              {stat.icon}
              {stat.label}
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Method & Age Distribution */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Check-In Methods (30 days)</h3>
          {Object.entries(dashboard.method_distribution).length > 0 ? (
            <div className="space-y-2">
              {Object.entries(dashboard.method_distribution)
                .sort(([, a], [, b]) => (b as number) - (a as number))
                .map(([method, count]) => {
                  const total = Object.values(dashboard.method_distribution).reduce(
                    (a, b) => (a as number) + (b as number), 0
                  ) as number
                  const pct = total > 0 ? Math.round(((count as number) / total) * 100) : 0
                  return (
                    <div key={method}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600 dark:text-gray-400">
                          {METHOD_LABELS[method] || method}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {count as number} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-earth-500 h-2 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
            </div>
          ) : (
            <p className="text-sm text-earth-600 dark:text-earth-300">{t('attendanceTracking.noCheckInDataYet')}</p>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Age Distribution (30 days)</h3>
          {Object.entries(dashboard.age_distribution).length > 0 ? (
            <div className="space-y-2">
              {AGE_RANGES.filter(({ value }) => dashboard.age_distribution[value])
                .map(({ value, label }) => {
                  const count = dashboard.age_distribution[value] || 0
                  const total = Object.values(dashboard.age_distribution).reduce(
                    (a, b) => (a as number) + (b as number), 0
                  ) as number
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0
                  return (
                    <div key={value}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600 dark:text-gray-400">{label}</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
            </div>
          ) : (
            <p className="text-sm text-earth-600 dark:text-earth-300">{t('attendanceTracking.noAttendanceDataYet')}</p>
          )}
        </div>
      </div>

      {/* Recent Sessions */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Recent Sessions</h3>
        {dashboard.recent_sessions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 dark:text-gray-400 border-b dark:border-gray-700">
                  <th className="py-2 pr-4">Session</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4 text-right">Attendance</th>
                  <th className="py-2 text-right">Cost/Person</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.recent_sessions.map((s) => (
                  <tr key={s.id as number} className="border-b dark:border-gray-700 last:border-0">
                    <td className="py-2 pr-4 font-medium text-gray-900 dark:text-white">
                      {s.session_name as string}
                    </td>
                    <td className="py-2 pr-4 text-gray-600 dark:text-gray-400">{s.session_date as string}</td>
                    <td className="py-2 pr-4">
                      <StatusBadge status={s.status as string} />
                    </td>
                    <td className="py-2 pr-4 text-right font-medium text-gray-900 dark:text-white">
                      {s.effective_total as number}
                    </td>
                    <td className="py-2 text-right text-gray-600 dark:text-gray-400">
                      {(s.cost_per_attendee as number | null) != null ? `$${s.cost_per_attendee}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-earth-600 dark:text-earth-300">{t('attendanceTracking.noSessionsYetCreateYour')}</p>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Sessions Tab
// ============================================================================

function SessionsTab({
  onCreateSession,
  onSelectSession,
}: {
  onCreateSession: () => void
  onSelectSession: (id: number) => void
}) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string>('')

  const { data, isLoading } = useQuery({
    queryKey: ['attendance-sessions', page, statusFilter],
    queryFn: () => listAttendanceSessions(clean({ page, per_page: 20, status: statusFilter || undefined })),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
            <option value="finalized">Finalized</option>
          </select>
        </div>
        <button
          onClick={onCreateSession}
          className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 text-sm font-medium"
        >
          <Plus size={16} /> New Session
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="animate-spin text-lsc-orange dark:text-lsc-orange-light" size={24} />
        </div>
      ) : data?.data && data.data.length > 0 ? (
        <>
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900 border-b dark:border-gray-700">
                  <th className="py-3 px-4">Session</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Attendance</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((session) => (
                  <tr
                    key={session.id}
                    className="border-b dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-750"
                  >
                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                      {session.session_name}
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{session.session_date}</td>
                    <td className="py-3 px-4"><StatusBadge status={session.status} /></td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                      {session.head_count_mode ? 'Head Count' : 'Individual'}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-gray-900 dark:text-white">
                      {session.effective_total}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onSelectSession(session.id)}
                        className="text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:text-lsc-orange-light text-sm font-medium"
                      >
                        {session.status === 'open' ? 'Check In' : 'View'}
                        <ArrowRight size={14} className="inline ml-1" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.pagination.total_pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={!data.pagination.has_previous}
                className="px-3 py-1 text-sm border rounded disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Page {data.pagination.page} of {data.pagination.total_pages}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={!data.pagination.has_next}
                className="px-3 py-1 text-sm border rounded disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <CalendarCheck size={40} className="mx-auto text-earth-600 dark:text-earth-500 mb-3" />
          <p className="text-gray-500 dark:text-gray-400">{t('attendanceTracking.noAttendanceSessionsYet')}</p>
          <button
            onClick={onCreateSession}
            className="mt-3 text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange text-sm font-medium"
          >
            Create your first session
          </button>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Check-In Tab
// ============================================================================

function CheckInTab({
  selectedSessionId,
  onSelectSession: _onSelectSession,
}: {
  selectedSessionId: number | null
  onSelectSession: (id: number | null) => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [checkInMode, setCheckInMode] = useState<'card' | 'walkin' | 'headcount'>('card')
  const [cardNumber, setCardNumber] = useState('')
  const [walkInName, setWalkInName] = useState('')
  const [walkInEmail, setWalkInEmail] = useState('')
  const [walkInAge, setWalkInAge] = useState('unknown')
  const [headCount, setHeadCount] = useState(0)

  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ['attendance-session', selectedSessionId],
    queryFn: () => getAttendanceSession(selectedSessionId!),
    enabled: !!selectedSessionId,
  })

  const { data: checkIns, isLoading: checkInsLoading } = useQuery({
    queryKey: ['attendance-checkins', selectedSessionId],
    queryFn: () => getSessionCheckIns(selectedSessionId!),
    enabled: !!selectedSessionId,
  })

  const cardMutation = useMutation({
    mutationFn: (data: { session_id: number; library_card_number: string }) =>
      checkInLibraryCard(data),
    onSuccess: (result) => {
      toast.success(
        result.patron_name
          ? `${result.patron_name} checked in!${result.is_repeat_attendee ? ' (Repeat visitor!)' : ''}`
          : 'Card scanned successfully!'
      )
      setCardNumber('')
      queryClient.invalidateQueries({ queryKey: ['attendance-checkins', selectedSessionId] })
      queryClient.invalidateQueries({ queryKey: ['attendance-session', selectedSessionId] })
    },
    onError: (err: Error) => toast.error(err.message || t('toast.attendanceTracking.checkinFailed')),
  })

  const walkInMutation = useMutation({
    mutationFn: (data: { session_id: number; guest_name?: string; guest_email?: string; age_range: string }) =>
      checkInWalkIn(data),
    onSuccess: (result) => {
      toast.success(t('toast.attendanceTracking.walkinAddedisrepeatattendeerepeatvisitor', { isrepeatattendeeRepeatvisitor: result.is_repeat_attendee ? ' (Repeat visitor!)' : '' }))
      setWalkInName('')
      setWalkInEmail('')
      setWalkInAge('unknown')
      queryClient.invalidateQueries({ queryKey: ['attendance-checkins', selectedSessionId] })
      queryClient.invalidateQueries({ queryKey: ['attendance-session', selectedSessionId] })
    },
    onError: (err: Error) => toast.error(err.message || t('toast.attendanceTracking.failedToAddWalkin')),
  })

  const headCountMutation = useMutation({
    mutationFn: (data: { session_id: number; total: number }) => updateHeadCount(data),
    onSuccess: () => {
      toast.success(t('toast.attendanceTracking.headCountUpdated'))
      queryClient.invalidateQueries({ queryKey: ['attendance-session', selectedSessionId] })
    },
    onError: (err: Error) => toast.error(err.message || t('toast.attendanceTracking.failedToUpdateHeadCount')),
  })

  const closeMutation = useMutation({
    mutationFn: (id: number) => closeAttendanceSession(id),
    onSuccess: () => {
      toast.success(t('toast.attendanceTracking.sessionClosed'))
      queryClient.invalidateQueries({ queryKey: ['attendance-session', selectedSessionId] })
      queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] })
    },
    onError: (err: Error) => toast.error(err.message || t('toast.attendanceTracking.failedToCloseSession')),
  })

  const surveyMutation = useMutation({
    mutationFn: (id: number) => sendSurveys(id),
    onSuccess: (result) => {
      toast.success(t('toast.attendanceTracking.surveysSentToTotalsentAttendees', { totalsent: result.total_sent }))
    },
    onError: (err: Error) => toast.error(err.message || t('toast.attendanceTracking.failedToSendSurveys')),
  })

  if (!selectedSessionId) {
    return (
      <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <UserCheck size={40} className="mx-auto text-earth-600 dark:text-earth-500 mb-3" />
        <p className="text-earth-600 dark:text-earth-300">{t('attendanceTracking.selectASessionFromThe')}</p>
      </div>
    )
  }

  if (sessionLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-lsc-orange dark:text-lsc-orange-light" size={24} />
      </div>
    )
  }

  if (!session) {
    return <p className="text-red-500 text-center py-8">Session not found.</p>
  }

  const isOpen = session.status === 'open'

  return (
    <div className="space-y-6">
      {/* Session Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{session.session_name}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {session.session_date} &middot; <StatusBadge status={session.status} />
            </p>
          </div>
          <div className="flex items-center gap-2">
            {session.survey_enabled && session.status !== 'open' && !session.survey_sent_at && (
              <button
                onClick={() => surveyMutation.mutate(session.id)}
                disabled={surveyMutation.isPending}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                <Mail size={14} />
                Send Surveys
              </button>
            )}
            {isOpen && (
              <button
                onClick={() => closeMutation.mutate(session.id)}
                disabled={closeMutation.isPending}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                <Lock size={14} />
                Close Session
              </button>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-4">
          <StatCard label="Total" value={session.effective_total} />
          <StatCard label="Card Scans" value={session.total_card_scans} />
          <StatCard label="Walk-Ins" value={session.total_walk_ins} />
          <StatCard label="QR Scans" value={session.total_qr_scans} />
          <StatCard label="Head Count" value={session.head_count_total} />
        </div>

        {/* QR Code Token Display */}
        {isOpen && (
          <div className="mt-4 p-3 bg-earth-50 dark:bg-earth-800/20 rounded-lg border border-earth-200 dark:border-earth-700">
            <div className="flex items-center gap-2 text-lsc-orange dark:text-lsc-orange-light text-sm">
              <QrCode size={16} />
              <span className="font-medium">Self-Service QR Token:</span>
              <code className="bg-earth-100 dark:bg-earth-800 px-2 py-0.5 rounded text-xs font-mono">
                {session.qr_code_token}
              </code>
            </div>
            <p className="text-xs text-lsc-orange dark:text-lsc-orange-light mt-1">
              Display this token as a QR code at your event for attendees to self-check-in via the patron app.
            </p>
          </div>
        )}
      </div>

      {/* Check-In Form (only when session is open) */}
      {isOpen && (
        <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
          <div className="flex gap-2 mb-4">
            {[
              { id: 'card' as const, label: 'Library Card', icon: <CreditCard size={16} /> },
              { id: 'walkin' as const, label: 'Walk-In', icon: <UserPlus size={16} /> },
              { id: 'headcount' as const, label: 'Head Count', icon: <Hash size={16} /> },
            ].map((mode) => (
              <button
                key={mode.id}
                onClick={() => setCheckInMode(mode.id)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border ${
                  checkInMode === mode.id
                    ? 'bg-earth-50 border-earth-300 text-lsc-orange dark:bg-earth-800/30 dark:border-earth-600 dark:text-lsc-orange-light'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-400'
                }`}
              >
                {mode.icon}
                {mode.label}
              </button>
            ))}
          </div>

          {/* Library Card Scan */}
          {checkInMode === 'card' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (cardNumber.trim()) {
                  cardMutation.mutate({ session_id: session.id, library_card_number: cardNumber.trim() })
                }
              }}
              className="flex gap-3"
            >
              <div className="flex-1">
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder={t('attendanceTracking.scanOrTypeLibraryCard')}
                  autoFocus
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={!cardNumber.trim() || cardMutation.isPending}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium disabled:opacity-50 flex items-center gap-1"
              >
                {cardMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />}
                Scan In
              </button>
            </form>
          )}

          {/* Walk-In Quick Add */}
          {checkInMode === 'walkin' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                walkInMutation.mutate(clean({
                  session_id: session.id,
                  guest_name: walkInName || undefined,
                  guest_email: walkInEmail || undefined,
                  age_range: walkInAge,
                }))
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder={t('placeholder.attendanceTracking.nameOptional')}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                />
                <input
                  type="email"
                  value={walkInEmail}
                  onChange={(e) => setWalkInEmail(e.target.value)}
                  placeholder={t('attendanceTracking.emailForSurveyOptional')}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                />
                <select
                  value={walkInAge}
                  onChange={(e) => setWalkInAge(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                >
                  {AGE_RANGES.map((ar) => (
                    <option key={ar.value} value={ar.value}>{ar.label}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={walkInMutation.isPending}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium disabled:opacity-50 flex items-center gap-1"
              >
                {walkInMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                Add Walk-In
              </button>
            </form>
          )}

          {/* Head Count Mode */}
          {checkInMode === 'headcount' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                headCountMutation.mutate({ session_id: session.id, total: headCount })
              }}
              className="flex gap-3 items-end"
            >
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Total Count</label>
                <input
                  type="number"
                  value={headCount}
                  onChange={(e) => setHeadCount(parseInt(e.target.value) || 0)}
                  min={0}
                  className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={headCountMutation.isPending}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium disabled:opacity-50 flex items-center gap-1"
              >
                {headCountMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Hash size={14} />}
                Update Count
              </button>
            </form>
          )}
        </div>
      )}

      {/* Check-In List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
          Check-Ins ({checkIns?.length || 0})
        </h3>
        {checkInsLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="animate-spin text-earth-600 dark:text-earth-500" size={20} />
          </div>
        ) : checkIns && checkIns.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 dark:text-gray-400 border-b dark:border-gray-700">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Method</th>
                  <th className="py-2 pr-4">Age Range</th>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2">Repeat?</th>
                </tr>
              </thead>
              <tbody>
                {checkIns.map((ci) => (
                  <tr key={ci.id} className="border-b dark:border-gray-700 last:border-0">
                    <td className="py-2 pr-4 font-medium text-gray-900 dark:text-white">
                      {ci.patron_name || ci.guest_name || ci.library_card_number || 'Anonymous'}
                    </td>
                    <td className="py-2 pr-4">
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                        {METHOD_LABELS[ci.check_in_method] || ci.check_in_method}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-gray-600 dark:text-gray-400">{ci.age_range}</td>
                    <td className="py-2 pr-4 text-gray-600 dark:text-gray-400">
                      {new Date(ci.checked_in_at).toLocaleTimeString()}
                    </td>
                    <td className="py-2">
                      {ci.is_repeat_attendee ? (
                        <span className="inline-flex items-center gap-1 text-xs text-green-700 dark:text-green-400">
                          <CheckCircle2 size={12} />
                          {ci.previous_visit_count} visits
                        </span>
                      ) : (
                        <span className="text-xs text-earth-600 dark:text-earth-400">New</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-earth-600 dark:text-earth-300 text-center py-4">No check-ins yet.</p>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Trends & ROI Tab
// ============================================================================

function TrendsTab() {
  const { t } = useTranslation();
  const { data: roi, isLoading } = useQuery<ROIReport>({
    queryKey: ['attendance-roi'],
    queryFn: () => getROIReport(),
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-lsc-orange dark:text-lsc-orange-light" size={24} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ROI Summary */}
      {roi && (
        <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
            <DollarSign size={16} />
            ROI Report — {roi.period_label}
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <StatCard label="Total Events" value={roi.total_events} />
            <StatCard label="Total Attendance" value={roi.total_attendance} />
            <StatCard label="Total Cost" value={`$${roi.total_cost.toLocaleString()}`} />
            <StatCard label="Cost/Attendee" value={`$${roi.cost_per_attendee}`} />
            <StatCard label="Repeat Rate" value={`${roi.repeat_rate}%`} />
          </div>

          {/* Top Programs */}
          {roi.top_programs.length > 0 && (
            <div className="mt-5">
              <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                Top Programs by Attendance
              </h4>
              <div className="space-y-2">
                {roi.top_programs.slice(0, 5).map((prog, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700 dark:text-gray-300">{prog.name}</span>
                    <span className="font-medium text-gray-900 dark:text-white">{prog.attendance}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!roi && (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <TrendingUp size={40} className="mx-auto text-earth-600 dark:text-earth-500 mb-3" />
          <p className="text-earth-600 dark:text-earth-300">{t('attendanceTracking.noTrendDataAvailableYet')}</p>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Create Session Modal
// ============================================================================

function CreateSessionModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (session: AttendanceSession) => void
}) {
  const [name, setName] = useState('')
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0] ?? '')
  const [headCountMode, setHeadCountMode] = useState(false)
  const [eventCost, setEventCost] = useState('')
  const [surveyEnabled, setSurveyEnabled] = useState(true)
  const [surveyLink, setSurveyLink] = useState('')

  const createMutation = useMutation({
    mutationFn: createAttendanceSession,
    onSuccess: (session) => {
      toast.success(t('toast.attendanceTracking.sessionCreated'))
      onCreated(session)
    },
    onError: (err: Error) => toast.error(err.message || t('toast.attendanceTracking.failedToCreateSession')),
  })

  return (
     
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <FocusTrap active={true} focusTrapOptions={{ escapeDeactivates: true }}>
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
      <div
        role="dialog" aria-modal="true" aria-labelledby="attendance-session-title" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg w-full max-w-lg mx-4 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id="attendance-session-title" className="text-lg font-bold text-gray-900 dark:text-white">New Attendance Session</h2>
          <button onClick={onClose} className="text-earth-600 dark:text-earth-500 hover:text-earth-600 dark:hover:text-earth-300">
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            createMutation.mutate({
              session_name: name,
              session_date: sessionDate,
              head_count_mode: headCountMode,
              event_cost: eventCost ? parseFloat(eventCost) : null,
              survey_enabled: surveyEnabled,
              survey_link: surveyLink || null,
            })
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Session Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('placeholder.attendanceTracking.egSummerReadingKickoff')}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Event Cost (for ROI tracking)
            </label>
            <input
              type="number"
              value={eventCost}
              onChange={(e) => setEventCost(e.target.value)}
              placeholder={t('placeholder.staff.000')}
              min="0"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={headCountMode}
                onChange={(e) => setHeadCountMode(e.target.checked)}
                className="rounded"
              />
              Head count mode (large events)
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={surveyEnabled}
                onChange={(e) => setSurveyEnabled(e.target.checked)}
                className="rounded"
              />
              Enable post-event survey
            </label>
          </div>

          {surveyEnabled && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Survey Link</label>
              <input
                type="url"
                value={surveyLink}
                onChange={(e) => setSurveyLink(e.target.value)}
                placeholder={t('placeholder.attendanceTracking.httpsformsexamplecomsurvey')}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              />
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || createMutation.isPending}
              className="flex-1 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {createMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Create Session
            </button>
          </div>
        </form>
      </div>
      </FocusTrap>
    </div>
  )
}

// ============================================================================
// Shared Components
// ============================================================================

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    open: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    closed: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    finalized: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  }
  return (
    <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${styles[status] || styles.finalized}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (

    <StaffLayout title="Attendance Tracking">    <div className="text-center">
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className="text-xl font-bold text-gray-900 dark:text-white">{value}</p>
    </div>
  </StaffLayout>
  )
}
