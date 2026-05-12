/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import DutyHero from "../panels/DutyHero"
import FrontDeskSearchBar from "../panels/FrontDeskSearchBar"
import FrontDeskPatronPin from "../panels/FrontDeskPatronPin"
import FrontDeskStatePanel from "../panels/FrontDeskState"
import FrontDeskQuickActions from "../panels/FrontDeskQuickActions"
import FrontDeskToday from "../panels/FrontDeskToday"
import FrontDeskHandoff from "../panels/FrontDeskHandoff"
import FrontDeskOfflineChip from "../panels/FrontDeskOfflineChip"
import MyHoursPanel from "../panels/MyHoursPanel"
import StaffMessages from "../panels/StaffMessages"

export default function FrontDeskDashboard() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
      <div className="col-span-full motion-safe:animate-dashboard-enter-0">
        <DutyHero role="front_desk" inline />
      </div>
      <div className="col-span-full motion-safe:animate-dashboard-enter-1">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <FrontDeskSearchBar />
          </div>
          <div className="pt-3 shrink-0">
            <FrontDeskOfflineChip />
          </div>
        </div>
      </div>
      <div className="col-span-full motion-safe:animate-dashboard-enter-1">
        <FrontDeskPatronPin />
      </div>
      <div className="col-span-full motion-safe:animate-dashboard-enter-2">
        <StaffMessages />
      </div>
      <div className="col-span-1 md:col-span-2 lg:col-span-2 motion-safe:animate-dashboard-enter-2">
        <FrontDeskStatePanel />
      </div>
      <div className="col-span-1 motion-safe:animate-dashboard-enter-2">
        <FrontDeskQuickActions />
      </div>
      <div className="col-span-1 md:col-span-2 lg:col-span-2 motion-safe:animate-dashboard-enter-3">
        <FrontDeskToday />
      </div>
      <div className="col-span-1 motion-safe:animate-dashboard-enter-3">
        <FrontDeskHandoff />
      </div>
      <div className="col-span-full motion-safe:animate-dashboard-enter-4">
        <MyHoursPanel compact />
      </div>
    </div>
  )
}
