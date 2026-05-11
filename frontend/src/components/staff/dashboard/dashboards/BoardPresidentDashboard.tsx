/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import PresidentSignOffQueue from '../panels/PresidentSignOffQueue'
import PresidentNextMeetingPanel from '../panels/PresidentNextMeeting'
import PresidentComingUp from '../panels/PresidentComingUp'

export default function BoardPresidentDashboard() {
  return (
    <div className="space-y-6">
      <div className="motion-safe:animate-dashboard-enter-0">
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">A few things need you this week. Nothing&#x2019;s on fire.</p>
      </div>
      <div className="motion-safe:animate-dashboard-enter-1">
        <PresidentSignOffQueue />
      </div>
      <div className="motion-safe:animate-dashboard-enter-2">
        <PresidentNextMeetingPanel />
      </div>
      <div className="motion-safe:animate-dashboard-enter-3">
        <PresidentComingUp />
      </div>
    </div>
  )
}
