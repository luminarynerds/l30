
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import { ClipboardCheck, BarChart3, CalendarCheck, UserCheck, TrendingUp } from 'lucide-react'
import { useTranslation} from '@/i18n'
import { DashboardTab } from '../components/attendance/DashboardTab'
import { SessionsTab } from '../components/attendance/SessionsTab'
import { CheckInTab } from '../components/attendance/CheckInTab'
import { TrendsTab } from '../components/attendance/TrendsTab'
import { CreateSessionModal } from '../components/attendance/CreateSessionModal'
import { AdminShell } from '../components/shells/AdminShell'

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
      <AdminShell title="Attendance Tracking">
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-earth-700 dark:text-earth-300">Staff-Only Area</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">{t('attendanceTracking.staffOrAdminAccessRequired')}</p>
      </div>
      </AdminShell>
    )
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 size={18} /> },
    { id: 'sessions', label: 'Sessions', icon: <CalendarCheck size={18} /> },
    { id: 'check-in', label: 'Check-In', icon: <UserCheck size={18} /> },
    { id: 'trends', label: 'Trends & ROI', icon: <TrendingUp size={18} /> },
  ]

  return (
    <AdminShell title="Attendance Tracking">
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
    </AdminShell>
  )
}
