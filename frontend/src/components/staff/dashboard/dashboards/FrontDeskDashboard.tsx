/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import DutyHero from '../panels/DutyHero'
import FrontDeskSearchBar from '../panels/FrontDeskSearchBar'
import FrontDeskStatePanel from '../panels/FrontDeskState'
import DeskSchedulePanel from '../panels/DeskSchedulePanel'
import FrontDeskQuickActions from '../panels/FrontDeskQuickActions'
import FrontDeskSchedule from '../panels/FrontDeskSchedule'
import FrontDeskLessCommon from '../panels/FrontDeskLessCommon'
import MyHoursPanel from '../panels/MyHoursPanel'

export default function FrontDeskDashboard() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
      <div className="col-span-full motion-safe:animate-dashboard-enter-0">
        <DutyHero role="front_desk" />
      </div>
      <div className="col-span-full motion-safe:animate-dashboard-enter-1">
        <FrontDeskSearchBar />
      </div>
      <div className="col-span-1 md:col-span-2 lg:col-span-2 motion-safe:animate-dashboard-enter-2">
        <FrontDeskStatePanel />
      </div>
      <div className="col-span-1 motion-safe:animate-dashboard-enter-2">
        <FrontDeskQuickActions />
      </div>
      <div className="col-span-1 md:col-span-2 lg:col-span-2 motion-safe:animate-dashboard-enter-3">
        <FrontDeskSchedule />
      </div>
      <div className="col-span-1 motion-safe:animate-dashboard-enter-3">
        <DeskSchedulePanel />
      </div>
      <div className="col-span-1 md:col-span-2 lg:col-span-2 motion-safe:animate-dashboard-enter-4">
        <MyHoursPanel />
      </div>
      <div className="col-span-1 motion-safe:animate-dashboard-enter-4">
        <FrontDeskLessCommon />
      </div>
    </div>
  )
}
