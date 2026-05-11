/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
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
    <>
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Monitor aria-hidden="true" className="w-8 h-8 text-lsc-rose" />
        <div>
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Public Computers</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Browse, reserve, and manage computer sessions</p>
        </div>
      </div>

      {/* Tabs */}
      <div
        className="flex border-b border-lsc-border dark:border-earth-700 mb-6"
        role="tablist"
        aria-label="Public computer sections"
      >
        {tabs.map(({ key, label, icon: Icon }) => {
          const isSelected = tab === key
          return (
            <button
              key={key}
              id={`computers-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`computers-panel-${key}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:border-transparent ${
                isSelected
                  ? 'border-lsc-rose text-lsc-rose'
                  : 'border-transparent text-earth-600 dark:text-earth-400 hover:text-earth-700 dark:hover:text-earth-200'
              }`}
            >
              <Icon aria-hidden="true" className="w-4 h-4" />
              {label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      {tab === 'stations' && (
        <div
          id="computers-panel-stations"
          role="tabpanel"
          aria-labelledby="computers-tab-stations"
          className="space-y-4"
        >
          <StationList />
          <div
            className="p-4 bg-earth-50 dark:bg-earth-800 rounded-lg flex items-start gap-3"
            role="note"
            aria-label="How public computer sessions work"
          >
            <AlertCircle aria-hidden="true" className="w-5 h-5 text-earth-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <p className="font-medium mb-1">How it works</p>
              <p>Click "Start Session" on an available computer for immediate use (60 min default). To book ahead, use the "Book a Time" tab.</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'book' && (
        <div
          id="computers-panel-book"
          role="tabpanel"
          aria-labelledby="computers-tab-book"
          className="space-y-4"
        >
          {!selectedComputer && (
            <div
              role="status"
              aria-live="polite"
              className="p-4 bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg text-sm text-status-warning-800 dark:text-status-warning-300"
            >
              Tip: Select a computer from the "Available Computers" tab first, then come back here to pick a time slot.
            </div>
          )}
          <BookingCalendar computerId={selectedComputer ?? undefined} onSlotSelect={handleSlotSelect} />
        </div>
      )}

      {tab === 'session' && (
        <div
          id="computers-panel-session"
          role="tabpanel"
          aria-labelledby="computers-tab-session"
          className="space-y-4"
        >
          <ActiveSession />
          <WaitlistStatus />
          {activeReservations.length > 0 && (
            <section className="space-y-3" aria-labelledby="my-reservations-heading">
              <h2
                id="my-reservations-heading"
                className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream"
              >
                My Reservations
              </h2>
              <ul className="space-y-3 list-none p-0 m-0" aria-label="Active reservations">
                {activeReservations.map(r => (
                  <li key={r.id}>
                    <ReservationCard reservation={r} onCancel={handleCancel} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!currentSession && activeReservations.length === 0 && (
            <div
              className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70"
              role="status"
              aria-live="polite"
            >
              <Monitor aria-hidden="true" className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No active session or reservations</p>
              <button
                type="button"
                onClick={() => setTab('stations')}
                className="mt-3 text-lsc-rose hover:underline focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 rounded-lg"
              >
                Browse available computers
              </button>
            </div>
          )}
        </div>
      )}
    </div>

    </>
    )
}
