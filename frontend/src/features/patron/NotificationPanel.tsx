/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState, useCallback } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { usePatronAccount } from '../account/usePatronAccount'
import { useComputerSessions } from '../computers/useComputerSessions'
import { useRoomBookings } from '../rooms/useRoomBookings'
import { useEquipmentLoans } from '../equipment/useEquipmentLoans'

type AlertSeverity = 'error' | 'warning' | 'info'

interface DashboardAlert {
  id: string
  severity: AlertSeverity
  title: string
  message: string
  actionLabel?: string
  actionHref?: string
}

const SEVERITY_STYLES: Record<AlertSeverity, string> = {
  error: 'bg-status-danger-50 border-status-danger-200 text-status-danger-800',
  warning: 'bg-status-warning-50 border-status-warning-200 text-status-warning-800',
  info: 'bg-earth-50 border-lsc-border text-earth-800',
}

const SEVERITY_ICON: Record<AlertSeverity, string> = {
  error: '!',
  warning: '!',
  info: 'i',
}

const SEVERITY_ICON_STYLES: Record<AlertSeverity, string> = {
  error: 'bg-status-danger-200 text-status-danger-700',
  warning: 'bg-status-warning-200 text-status-warning-700',
  info: 'bg-earth-200 text-lsc-rose',
}

export function NotificationPanel() {
  const { account, fetchBalance } = usePatronAccount()
  const { currentSession, fetchCurrentSession } = useComputerSessions()
  const { bookings, fetchBookings } = useRoomBookings()
  const { loans, fetchLoans } = useEquipmentLoans()
  const [alerts, setAlerts] = useState<DashboardAlert[]>([])
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchBalance()
    fetchCurrentSession()
    fetchBookings()
    fetchLoans()
  }, [fetchBalance, fetchCurrentSession, fetchBookings, fetchLoans])

  const buildAlerts = useCallback(() => {
    const next: DashboardAlert[] = []

    if (account && account.balance <= account.low_balance_threshold) {
      next.push({
        id: 'low-balance',
        severity: account.balance <= 0 ? 'error' : 'warning',
        title: 'Low Account Balance',
        message: account.balance <= 0
          ? 'Your balance is $0.00. Add funds to use printing and other paid services.'
          : `Your balance is $${account.balance.toFixed(2)}, below the $${account.low_balance_threshold.toFixed(2)} threshold.`,
        actionLabel: 'Add Funds',
        actionHref: '/account',
      })
    }

    if (currentSession) {
      const end = new Date(currentSession.extended_until || currentSession.reserved_end_time)
      const minutesLeft = (end.getTime() - Date.now()) / 60000
      if (minutesLeft <= 0) {
        next.push({ id: 'session-expired', severity: 'error', title: 'Session Expired', message: 'Your computer session has ended. Please save your work.' })
      } else if (minutesLeft <= 5) {
        next.push({
          id: 'session-expiring', severity: 'warning', title: 'Session Ending Soon',
          message: `Your computer session expires in ${Math.ceil(minutesLeft)} minute${Math.ceil(minutesLeft) !== 1 ? 's' : ''}. Extend or save your work.`,
          actionLabel: 'Extend Session', actionHref: '/computers',
        })
      }
    }

    if (bookings.length > 0) {
      const now = Date.now()
      const oneHourMs = 60 * 60 * 1000
      for (const b of bookings) {
        if (b.status !== 'confirmed' && b.status !== 'pending') continue
        const startMs = new Date(b.start_time).getTime()
        if (startMs > now && startMs - now <= oneHourMs) {
          const mins = Math.round((startMs - now) / 60000)
          next.push({
            id: `booking-${b.id}`, severity: 'info', title: 'Upcoming Room Booking',
            message: `Room #${b.room_id} in ${mins} minute${mins !== 1 ? 's' : ''}${b.purpose ? ` - ${b.purpose}` : ''}.`,
            actionLabel: 'View Bookings', actionHref: '/rooms',
          })
        }
      }
    }

    if (loans.length > 0) {
      for (const loan of loans) {
        if (loan.status !== 'active') continue
        const dueMs = new Date(loan.due_date).getTime()
        const daysLeft = Math.ceil((dueMs - Date.now()) / (1000 * 60 * 60 * 24))
        if (daysLeft < 0 || loan.is_overdue) {
          next.push({
            id: `overdue-${loan.id}`, severity: 'error', title: 'Equipment Overdue',
            message: `"${loan.equipment_name}" was due ${new Date(loan.due_date).toLocaleDateString()}. Please return it to avoid fees.`,
            actionLabel: 'View Loans', actionHref: '/equipment',
          })
        } else if (daysLeft <= 2) {
          next.push({
            id: `due-${loan.id}`, severity: 'warning', title: 'Equipment Due Soon',
            message: `"${loan.equipment_name}" is due in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}.`,
            actionLabel: 'View Loans', actionHref: '/equipment',
          })
        }
      }
    }

    setAlerts(next)
  }, [account, currentSession, bookings, loans])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- alerts refresh on a 30s interval for time-based thresholds
    buildAlerts()
    const interval = setInterval(buildAlerts, 30000)
    return () => clearInterval(interval)
  }, [buildAlerts])

  const handleDismiss = (alertId: string) => {
    setDismissed((prev) => new Set(prev).add(alertId))
  }

  const visibleAlerts = alerts.filter((a) => !dismissed.has(a.id))
  if (visibleAlerts.length === 0) return null

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span>Notifications</span>
          <span className="inline-flex items-center justify-center rounded-full bg-status-danger-100 px-2 py-0.5 text-xs font-semibold text-status-danger-700">
            {visibleAlerts.length}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {visibleAlerts.map((alert) => (
            <div key={alert.id} className={`flex items-start gap-3 rounded-lg border p-3 ${SEVERITY_STYLES[alert.severity]}`} role="alert">
              <span className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${SEVERITY_ICON_STYLES[alert.severity]}`} aria-hidden="true">
                {SEVERITY_ICON[alert.severity]}
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm">{alert.title}</div>
                <div className="text-sm mt-0.5 opacity-90">{alert.message}</div>
                {alert.actionLabel && alert.actionHref && (
                  <a href={alert.actionHref} className="mt-1.5 inline-block text-xs font-medium underline underline-offset-2 hover:no-underline">
                    {alert.actionLabel}
                  </a>
                )}
              </div>
              <button onClick={() => handleDismiss(alert.id)} className="flex-shrink-0 rounded p-1 opacity-60 hover:opacity-100 transition-opacity" aria-label={`Dismiss ${alert.title}`}>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
