/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { AccountBalance } from '../account/AccountBalance'
import { PrintQueue } from '../printing/PrintQueue'
import { ActiveSession } from '../computers/ActiveSession'
import { MyBookings } from '../rooms/MyBookings'
import { MyLoans } from '../equipment/MyLoans'
import { QuickActions } from './QuickActions'
import { NotificationPanel } from './NotificationPanel'

export function PatronDashboard() {
  return (
    <div className="max-w-6xl mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-serif font-bold">My Library Dashboard</h1>

      <NotificationPanel />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <AccountBalance />
        </div>
        <div className="lg:col-span-2">
          <QuickActions />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <ActiveSession />
        <PrintQueue />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <MyBookings />
        <MyLoans />
      </div>
    </div>
  )
}
