/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import PresidentSignOffQueue from '../panels/PresidentSignOffQueue'
import PresidentNextMeetingPanel from '../panels/PresidentNextMeeting'
import PresidentComingUp from '../panels/PresidentComingUp'
import StaffMessages from '../panels/StaffMessages'
import MyCourses from '../panels/MyCourses'

export default function BoardPresidentDashboard() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">A few things need you this week. Nothing's on fire.</p>
      <PresidentSignOffQueue />
      <PresidentNextMeetingPanel />
      <PresidentComingUp />
      <StaffMessages />
      <MyCourses />
    </div>
  )
}
