/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'
import { Monitor, Calendar, Clock, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { useComputerSessions } from '../features/computers/useComputerSessions'
import { StationList } from '../features/computers/StationList'
import { BookingCalendar } from '../features/computers/BookingCalendar'
import { ActiveSession } from '../features/computers/ActiveSession'
import { WaitlistStatus } from '../features/computers/WaitlistStatus'
import { ReservationCard } from '../features/computers/ReservationCard'
import { t } from '@/i18n'
import { AdminShell } from '../components/shells'

type Tab = 'stations' | 'book' | 'session'

export default function ComputersPage() {
  const [tab, setTab] = useState<Tab>('stations')
  const {
    reservations, currentSession,
    fetchReservations, fetchCurrentSession,
    createReservation, cancelReservation,
  } = useComputerSessions()
  const [selectedComputer, _setSelectedComputer] = useState<number | null>(null)

  useEffect(() => {
    fetchReservations()
    fetchCurrentSession()
  }, [fetchReservations, fetchCurrentSession])

  // Auto-switch to session tab if active session
  useEffect(() => {
    if (currentSession) setTab('session')
  }, [currentSession])

  const handleSlotSelect = async (startTime: string) => {
    if (!selectedComputer) {
      toast.error(t('toast.computers.selectAComputerFirstFrom'))
      return
    }
    try {
      await createReservation(selectedComputer, startTime, 60)
      toast.success(t('toast.computers.reservationCreated'))
      await fetchReservations()
      setTab('session')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.computers.failedToCreateReservation'))
    }
  }

  const handleCancel = async (id: number) => {
    try {
      await cancelReservation(id)
      toast.success(t('toast.computers.reservationCancelled'))
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.computers.failedToCancelReservation'))
    }
  }

  const tabs: { key: Tab; label: string; icon: typeof Monitor }[] = [
    { key: 'stations', label: 'Available Computers', icon: Monitor },
    { key: 'book', label: 'Book a Time', icon: Calendar },
    { key: 'session', label: 'My Session', icon: Clock },
  ]

  const activeReservations = reservations.filter(r =>
    ['confirmed', 'pending', 'in_session'].includes(r.status)
  )

  return (
      <AdminShell title="Computer Management">
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Monitor className="w-8 h-8 text-lsc-orange" />
        <div>
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Public Computers</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Browse, reserve, and manage computer sessions</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-lsc-border dark:border-earth-700 mb-6">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === key
                ? 'border-lsc-orange text-lsc-orange'
                : 'border-transparent text-earth-600 dark:text-earth-400 hover:text-earth-700 dark:hover:text-earth-200'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'stations' && (
        <div className="space-y-4">
          <StationList />
          <div className="p-4 bg-earth-50 dark:bg-earth-800 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-earth-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <p className="font-medium mb-1">How it works</p>
              <p>Click "Start Session" on an available computer for immediate use (60 min default). To book ahead, use the "Book a Time" tab.</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'book' && (
        <div className="space-y-4">
          {!selectedComputer && (
            <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-sm text-amber-800 dark:text-amber-300">
              Tip: Select a computer from the "Available Computers" tab first, then come back here to pick a time slot.
            </div>
          )}
          <BookingCalendar computerId={selectedComputer ?? undefined} onSlotSelect={handleSlotSelect} />
        </div>
      )}

      {tab === 'session' && (
        <div className="space-y-4">
          <ActiveSession />
          <WaitlistStatus />
          {activeReservations.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">My Reservations</h3>
              {activeReservations.map(r => (
                <ReservationCard key={r.id} reservation={r} onCancel={handleCancel} />
              ))}
            </div>
          )}
          {!currentSession && activeReservations.length === 0 && (
            <div className="text-center py-12 text-earth-600 dark:text-earth-400">
              <Monitor className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No active session or reservations</p>
              <button onClick={() => setTab('stations')} className="mt-3 text-lsc-orange hover:underline">
                Browse available computers
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  
      </AdminShell>
    )
}
